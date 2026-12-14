/**
 * Local-model SMS extraction — fallback for messages that saved templates
 * (`sms-template.ts`) didn't match and the regex parser (`sms-parse.ts`)
 * couldn't fully resolve. Runs a small quantized instruct model entirely
 * in-process via `@huggingface/transformers` (ONNX Runtime): no API key,
 * no subscription, no per-call cost.
 *
 * Model weights are fetched from the Hugging Face Hub on first use and cached
 * under /tmp (the only writable path on Vercel), so the first request on a
 * cold instance pays a real download+load cost. The caller (SMS webhook) is
 * fire-and-forget from the iPhone Shortcut's side, so a generous timeout is
 * fine — but `extractWithLocalModel` still returns null (never throws) on any
 * failure or timeout, and the regex result remains the floor.
 *
 * Config:
 *   SMS_AI_MODEL  — override the model id (default Qwen2.5-0.5B-Instruct ONNX).
 *   SMS_AI_PROMPT — extra guidance appended to the base system prompt, e.g.
 *                   bank-specific quirks. The JSON output contract is fixed in
 *                   code and cannot be overridden, so parsing never breaks.
 */
import type { TextGenerationPipeline } from "@huggingface/transformers";
import { classifyType, type TxType } from "@/lib/classify-type";

const MODEL_ID = process.env.SMS_AI_MODEL ?? "onnx-community/Qwen2.5-0.5B-Instruct";

let generatorPromise: Promise<TextGenerationPipeline> | null = null;
function getGenerator(): Promise<TextGenerationPipeline> {
  if (!generatorPromise) {
    // Dynamic import: the package binds native ONNX libraries at load time,
    // and a broken/missing binary must degrade to "no AI" — it must never
    // crash the route that imports this module.
    generatorPromise = (async () => {
      const { env, pipeline } = await import("@huggingface/transformers");
      env.cacheDir = "/tmp/.transformers-cache";
      return (await pipeline("text-generation", MODEL_ID, {
        dtype: "q4",
      })) as TextGenerationPipeline;
    })();
    // A failed load (network down, bad model id) must not poison every
    // subsequent request on this instance.
    generatorPromise.catch(() => {
      generatorPromise = null;
    });
  }
  return generatorPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

// Field values are requested as verbatim copies from the message (no
// normalization by the model) because a small model reliably copies but
// unreliably converts — e.g. it reads Gulf-format "4.500" (= 4.5) as 4500.
// Parsing/normalization happens in code. No concrete example values in the
// prompt: the model parrots them into its answer when a field is missing.
const BASE_PROMPT = `You extract structured data from bank SMS notifications (English or Arabic). Reply with ONLY a JSON object, no other text, matching this exact shape:
{"amount": string|null, "merchant": string|null, "account": string|null, "type": "debit"|"credit"|null, "date": string|null}
- amount: the transaction amount copied EXACTLY as it appears in the message, digits and separators unchanged, without the currency. null if not present.
- merchant: the shop/payee/payer name copied exactly as written in the message. null if not present.
- account: the account/card number copied EXACTLY as it appears, including any masking characters like * or X. null if not present.
- type: "debit" for money out (purchase, withdrawal, payment, transfer sent), "credit" for money in (deposit, salary, refund, transfer received).
- date: the transaction date from the message in YYYY-MM-DD form. null if no date is present.
Copy values from the message only. Never invent, convert, or reformat a value. Reply with the JSON object only.`;

function systemPrompt(): string {
  const extra = process.env.SMS_AI_PROMPT?.trim();
  return extra ? `${BASE_PROMPT}\n\nAdditional guidance:\n${extra}` : BASE_PROMPT;
}

export type AiExtracted = {
  amount: number | null;
  merchant: string | null;
  account: string | null;
  type: TxType | null;
  transactionDate: string | null; // ISO string
};

function toIsoDate(token: string): string | null {
  const m = token.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  return isNaN(d.getTime()) ? null : d.toISOString();
}

type ModelFields = AiExtracted & { amountRaw: string | null };

/** Pull the first {...} object out of the model's reply and validate its fields. */
function parseModelJson(text: string): ModelFields | null {
  const match = text.match(/\{[\s\S]*?\}/);
  if (!match) return null;

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(match[0]);
  } catch {
    return null;
  }

  // Amount arrives as a verbatim string ("4.500", "1,234.56") — or a number if
  // the model ignored instructions. Same convention as sms-parse.ts: commas are
  // thousands separators, the dot is the decimal point. The raw form is kept
  // so verification can re-anchor it to the message text.
  let amount: number | null = null;
  let amountRaw: string | null = null;
  if (typeof raw.amount === "string") {
    const n = Number(raw.amount.replace(/[^\d.,-]/g, "").replace(/,/g, ""));
    if (isFinite(n) && n > 0) {
      amount = n;
      amountRaw = raw.amount;
    }
  } else if (typeof raw.amount === "number" && isFinite(raw.amount) && raw.amount > 0) {
    amount = raw.amount;
    amountRaw = String(raw.amount);
  }
  const merchant =
    typeof raw.merchant === "string" && raw.merchant.trim().length >= 2
      ? raw.merchant.trim().slice(0, 60)
      : null;
  const account =
    typeof raw.account === "string" && raw.account.trim().replace(/\D/g, "").length >= 2
      ? raw.account.trim().toUpperCase()
      : null;
  const type: TxType | null = raw.type === "debit" || raw.type === "credit" ? raw.type : null;
  const transactionDate = typeof raw.date === "string" ? toIsoDate(raw.date) : null;

  if (amount == null && !merchant && !account && !type && !transactionDate) return null;
  return { amount, amountRaw, merchant, account, type, transactionDate };
}

const NUMBER_G = /\d{1,3}(?:,\d{3})*(?:\.\d{1,3})?|\d+(?:\.\d{1,3})?/g;

function toNumber(token: string): number {
  return Number(token.replace(/,/g, ""));
}

/**
 * Guard against hallucination: only trust values that actually appear in the
 * raw message. Amounts must match a number in the text; merchant/account must
 * be substrings (case-insensitive).
 */
function verifyAgainstMessage(extracted: ModelFields, message: string): AiExtracted {
  const { amountRaw, ...out } = extracted;

  if (out.amount != null) {
    const tokens = message.match(NUMBER_G) ?? [];
    if (!tokens.some((t) => toNumber(t) === out.amount)) {
      // The model often reformats separators ("4.500" → "4500"). Recover by
      // matching digit signatures: find the text token with the same digits,
      // then parse THAT token — the model locates the amount, the code reads it.
      const sig = (amountRaw ?? "").replace(/\D/g, "");
      const anchor = sig ? tokens.find((t) => t.replace(/\D/g, "") === sig) : undefined;
      out.amount = anchor ? toNumber(anchor) : null;
    }
  }

  if (out.merchant && !message.toLowerCase().includes(out.merchant.toLowerCase())) {
    out.merchant = null;
  }

  if (out.account) {
    const digits = out.account.replace(/\D/g, "");
    if (digits.length < 2 || !message.replace(/\s/g, "").includes(digits.slice(-4))) {
      out.account = null;
    }
  }

  return out;
}

/**
 * Extract fields from a raw SMS with the local model. Returns null (never
 * throws) if the model can't be loaded in time, generates unparsable output,
 * or the timeout elapses — callers fall back to the regex-only result.
 *
 * Default timeouts are generous because the sender does not wait for the
 * response: up to 60s for a cold model load (first download), 30s to generate.
 */
export async function extractWithLocalModel(
  message: string,
  opts: { loadTimeoutMs?: number; generateTimeoutMs?: number } = {},
): Promise<AiExtracted | null> {
  const { loadTimeoutMs = 60_000, generateTimeoutMs = 30_000 } = opts;
  try {
    const generator = await withTimeout(getGenerator(), loadTimeoutMs, "model load");
    const output = await withTimeout(
      generator(
        [
          { role: "system", content: systemPrompt() },
          { role: "user", content: message },
        ],
        { max_new_tokens: 128, do_sample: false },
      ),
      generateTimeoutMs,
      "generation",
    );

    // Chat input → output[0].generated_text is the message list; the last
    // entry is the assistant reply.
    const first = (Array.isArray(output) ? output[0] : output) as {
      generated_text?: unknown;
    };
    const gen = first.generated_text;
    const reply = Array.isArray(gen)
      ? String((gen[gen.length - 1] as { content?: unknown })?.content ?? "")
      : String(gen ?? "");

    const extracted = parseModelJson(reply);
    if (!extracted) return null;

    const verified = verifyAgainstMessage(extracted, message);

    // The keyword classifier is deterministic and tuned for these formats —
    // when it fires it beats the model (which mislabels e.g. Arabic credits).
    verified.type = classifyType(message) ?? verified.type;

    return verified;
  } catch (err) {
    console.error("Local SMS AI extraction failed:", err);
    return null;
  }
}
