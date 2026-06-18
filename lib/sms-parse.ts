/**
 * Generic heuristic SMS parser (v1).
 *
 * No per-bank templates yet — this makes a best-effort guess at the four fields
 * from any bank SMS, and whatever it can't find confidently is left for the
 * user to fill in the review queue. Deliberately conservative: better to leave a
 * field null (→ review) than to guess wrong.
 */
import { classifyType, type TxType } from "@/lib/classify-type";

export type ParsedSms = {
  account: string | null;
  amount: number | null;
  merchant: string | null;
  type: TxType | null;
  transactionDate: string | null; // ISO string
  missingFields: string[];
  confidence: "high" | "low";
};

// Currency tokens that commonly sit next to the amount in Gulf bank SMS.
const CURRENCY_TOKENS = [
  "omr", "sar", "aed", "kwd", "bhd", "qar", "usd", "eur",
  "ر.ع", "ر.س", "د.إ", "ريال", "درهم", "دينار",
];

// A money number: 1,234.567 / 1234.56 / 50 ...
const NUMBER = "\\d{1,3}(?:,\\d{3})*(?:\\.\\d{1,3})?|\\d+(?:\\.\\d{1,3})?";

function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

/**
 * Account / card as the bank shows it. Preserve the masked token verbatim
 * (e.g. `304XXXXXXXX0018`, `402211******1234`, `****0018`) rather than reducing
 * it to the last four digits. Falls back to a generic mask only when the SMS
 * gives bare labelled digits with no mask of its own.
 */
function parseAccount(msg: string): string | null {
  // 1. A masked account/card token: optional leading digits, a run of mask
  //    characters (* x × • ·), then trailing digits.
  const masked = msg.match(/\d{0,8}[*x×•·]{2,}\d{2,6}/i);
  if (masked) return masked[0].toUpperCase();

  // 2. Labelled bare digits (no mask in the text) → generic mask + the digits.
  const labelled = msg.match(/(?:ending|acct\.?|account|card)\D{0,4}(\d{3,6})/i);
  if (labelled) return "****" + labelled[1];
  const arabic = msg.match(/(?:حساب|بطاقة)\D{0,6}(\d{3,6})/);
  if (arabic) return "****" + arabic[1];

  return null;
}

/** Pick the amount: prefer a number adjacent to a currency token. */
function parseAmount(msg: string): number | null {
  const lower = msg.toLowerCase();

  // 1. number immediately before/after a currency token
  for (const tok of CURRENCY_TOKENS) {
    const t = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const after = lower.match(new RegExp(`${t}\\s*(${NUMBER})`));
    if (after) return toNumber(after[1]);
    const before = lower.match(new RegExp(`(${NUMBER})\\s*${t}`));
    if (before) return toNumber(before[1]);
  }

  // 2. an explicit "amount"/"بمبلغ" label
  const labelled = msg.match(new RegExp(`(?:amount|بمبلغ|مبلغ)\\D{0,4}(${NUMBER})`, "i"));
  if (labelled) return toNumber(labelled[1]);

  // 3. fall back to the first decimal number that isn't a masked account
  const stripped = msg.replace(/(?:\*{2,}|x{2,}|×{2,})\s?\d{3,4}/gi, " ");
  const decimal = stripped.match(new RegExp(`(?<![\\d/.-])(\\d{1,3}(?:,\\d{3})*\\.\\d{1,3})(?![\\d/-])`));
  if (decimal) return toNumber(decimal[1]);

  return null;
}

/** Merchant is whatever follows a location preposition, up to a delimiter. */
function parseMerchant(msg: string): string | null {
  // "at"/"from"/لدى/في mark a merchant. "to" is excluded on purpose — "to
  // account ..." in a credit SMS is the user's own account, not a merchant.
  const patterns = [
    /(?:\bat\b|\bfrom\b)\s+(.{2,40})/i,
    /(?:لدى|في)\s+(.{2,40})/,
  ];
  for (const re of patterns) {
    const m = msg.match(re);
    if (!m) continue;
    let merchant = m[1].trim().replace(/\s{2,}/g, " ");
    // Trim trailing clauses the greedy capture swept up.
    merchant = merchant.split(/[.\n;،]/)[0];            // sentence boundary
    merchant = merchant.split(/\s+(?:on|card|avl|bal|balance|ref|txn|using|dated|account)\b/i)[0];
    merchant = merchant.split(/(?:من|بطاقة|بتاريخ|رصيد|حساب)/)[0];
    merchant = merchant.split(/\s*\*{2,}/)[0];          // masked card number
    merchant = merchant.replace(/\s+\d[\d/.\-]*$/, ""); // trailing number / date
    merchant = merchant.replace(/[.،,;:\s]+$/, "").trim();
    // Reject matches that are clearly not a merchant (dates, balances, etc.)
    if (merchant.length >= 2 && !/^\d/.test(merchant) && !/balance|رصيد/i.test(merchant)) {
      return merchant;
    }
  }
  return null;
}

/** Date from the body (Gulf dd/mm/yyyy convention) or ISO; else null. */
function parseDate(msg: string): string | null {
  // Build at 12:00 UTC so the calendar date never rolls back when displayed
  // in a timezone behind/ahead of UTC.
  const iso = msg.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 12));
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const dmy = msg.match(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3].length === 2 ? "20" + dmy[3] : dmy[3]);
    const d = new Date(Date.UTC(year, month - 1, day, 12));
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  return null;
}

export function parseSms(message: string, receivedAt?: string | null): ParsedSms {
  const account = parseAccount(message);
  const amount = parseAmount(message);
  const merchant = parseMerchant(message);
  const type = classifyType(message);

  // Date: body wins, then the SMS receipt time, then now.
  const bodyDate = parseDate(message);
  const fallback = receivedAt && !isNaN(new Date(receivedAt).getTime())
    ? new Date(receivedAt).toISOString()
    : new Date().toISOString();
  const transactionDate = bodyDate ?? fallback;

  // Required for a clean transaction; anything missing → goes to review.
  const missingFields: string[] = [];
  if (amount == null) missingFields.push("amount");
  if (!merchant) missingFields.push("merchant");
  if (!account) missingFields.push("account");
  if (!type) missingFields.push("type");

  return {
    account,
    amount,
    merchant,
    type,
    transactionDate,
    missingFields,
    confidence: missingFields.length === 0 ? "high" : "low",
  };
}
