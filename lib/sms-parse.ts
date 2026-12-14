/**
 * Generic heuristic SMS parser (v1).
 *
 * No per-bank templates yet — this makes a best-effort guess at the four fields
 * from any bank SMS, and whatever it can't find confidently is left for the
 * user to fill in the review queue. Deliberately conservative: better to leave a
 * field null (→ review) than to guess wrong.
 */
import { classifyType, type TxType } from "@/lib/classify-type";
import { dayAtCurrentTime } from "@/lib/transaction-date";

export type ParsedSms = {
  account: string | null;
  amount: number | null;
  /** ISO code of the currency the amount was quoted in, null when unstated. */
  currency: string | null;
  merchant: string | null;
  type: TxType | null;
  transactionDate: string | null; // ISO string
  missingFields: string[];
  confidence: "high" | "low";
};

/**
 * Currency tokens that commonly sit next to the amount in Gulf bank SMS,
 * mapped to the ISO code they stand for. A card can be charged in a foreign
 * currency ("used for USD 89.00 at ANTHROPIC"), so the token next to the
 * amount is the only thing that says what the figure means — reading it as
 * the account's own currency turns $89 into OMR 89.
 *
 * Bare Arabic unit words are deliberately mapped to null: "ريال" alone could
 * be Omani, Saudi or Qatari, and guessing wrong is worse than falling back to
 * the user's own currency. Only the unambiguous abbreviations resolve.
 */
const CURRENCY_TOKENS: ReadonlyArray<readonly [token: string, code: string | null]> = [
  ["omr", "OMR"], ["sar", "SAR"], ["aed", "AED"], ["kwd", "KWD"],
  ["bhd", "BHD"], ["qar", "QAR"], ["usd", "USD"], ["eur", "EUR"],
  ["gbp", "GBP"], ["jod", "JOD"],
  ["ر.ع", "OMR"], ["ر.س", "SAR"], ["د.إ", "AED"], ["د.ك", "KWD"],
  ["د.ب", "BHD"], ["ر.ق", "QAR"], ["$", "USD"], ["€", "EUR"], ["£", "GBP"],
  ["ريال", null], ["درهم", null], ["دينار", null], ["دولار", "USD"],
];

// A money number: 1,234.567 / 1234.56 / 50 / .800 (sub-unit amounts may drop
// the leading zero: "مبلغ .800 OMR" means 0.800).
const NUMBER = "\\d{1,3}(?:,\\d{3})*(?:\\.\\d{1,3})?|\\d+(?:\\.\\d{1,3})?|\\.\\d{1,3}";

function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

/**
 * Account / card as the bank shows it. Preserve the masked token verbatim
 * (e.g. `200XXXXXXXX0033`, `402211******1234`, `****0033`) rather than reducing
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

export type ParsedMoney = { amount: number | null; currency: string | null };

/**
 * Pick the amount, and the currency it was quoted in. Prefer a number adjacent
 * to a currency token — that pairing is what tells OMR 7.921 apart from
 * USD 89.00 on the same card. The amount still resolves without a token; the
 * currency is then null and the caller falls back to the user's own.
 */
function parseMoney(msg: string): ParsedMoney {
  const lower = msg.toLowerCase();

  // 1. number immediately before/after a currency token. Take the EARLIEST
  //    such pair in the message: the transaction amount leads, the closing
  //    balance trails ("خصم 1.000 OMR ... رصيدك الحالي هو OMR 210.450").
  //    The balance is always quoted in the account's own currency, so reading
  //    the earliest pair also keeps the foreign amount from being relabelled.
  let best: { index: number; value: number; currency: string | null } | null = null;
  for (const [tok, code] of CURRENCY_TOKENS) {
    const t = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const re of [
      new RegExp(`${t}\\s*(${NUMBER})`),
      new RegExp(`(${NUMBER})\\s*${t}`),
    ]) {
      const m = lower.match(re);
      if (m && m.index != null && (!best || m.index < best.index)) {
        best = { index: m.index, value: toNumber(m[1]), currency: code };
      }
    }
  }
  if (best) return { amount: best.value, currency: best.currency };

  // 2. an explicit "amount"/"بمبلغ" label
  const labelled = msg.match(new RegExp(`(?:amount|بمبلغ|مبلغ)\\D{0,4}(${NUMBER})`, "i"));
  if (labelled) return { amount: toNumber(labelled[1]), currency: null };

  // 3. fall back to the first decimal number that isn't a masked account
  const stripped = msg.replace(/(?:\*{2,}|x{2,}|×{2,})\s?\d{3,4}/gi, " ");
  const decimal = stripped.match(new RegExp(`(?<![\\d/.-])(\\d{1,3}(?:,\\d{3})*\\.\\d{1,3}|\\.\\d{1,3})(?![\\d/-])`));
  if (decimal) return { amount: toNumber(decimal[1]), currency: null };

  return { amount: null, currency: null };
}

function parseAmount(msg: string): number | null {
  return parseMoney(msg).amount;
}

/**
 * The currency the message's transaction amount is quoted in, or null when the
 * message doesn't say unambiguously. Exported for the template path: a learned
 * template wildcards the currency token (see `escapeLiteral` in
 * `sms-template.ts`), so it matches a USD message as readily as an OMR one and
 * cannot report which it read.
 */
export function detectCurrency(msg: string): string | null {
  return parseMoney(msg).currency;
}

/**
 * Trim a raw capture down to a plausible merchant/payee, or null.
 *
 * Shared with the template path (`applyTemplate`) so a learned format and a
 * first-time message name the same shop the same way.
 */
export function cleanMerchant(raw: string): string | null {
  let m = raw.trim().replace(/\s{2,}/g, " ");
  m = m.split(/[.\n;،]/)[0];                           // sentence boundary
  // Stop at the next clause (incl. "from your a/c ..." in transfers and
  // "in your a/c ..." in incoming credits).
  m = m.split(/\s+(?:on|from|in\s+your|card|a\/c|acct|avl|bal|balance|ref|txn|using|dated|account)\b/i)[0];
  m = m.split(/(?:من|بطاقة|بتاريخ|رصيد|حساب)/)[0];
  m = m.split(/\s*\*{2,}/)[0];                          // masked card number
  // Trailing reference junk: a terminal or phone ref with any location codes
  // after it ("24241438 OM", "+14152360599 CA USA"), or a bare ref or date.
  // Only a run of 4+ digits goes — a shorter tail belongs to the name the bank
  // truncated ("PRESS PO BOX 73 PC 100", "SPAR PO BOX 19, PC 100").
  const dropRef = (tail: string) => (tail.replace(/\D/g, "").length >= 4 ? "" : tail);
  m = m.replace(/\s+\+?\d[\d\s-]*(?:\s+[A-Z]{2,3}\b)*\s*$/, dropRef);
  // A lone "+" is what's left when the template wildcarded the phone ref that
  // followed it ("ANTHROPIC* CLAUDE SUB +14152360599" → "… SUB +"). Strip it
  // before the trailing-number rule, which the "+" would otherwise shield
  // ("TESTSHOP 1234567890 +").
  m = m.replace(/\s+\+$/, "");
  m = m.replace(/\s+\d[\d/.\-]*$/, dropRef);            // bare ref / date
  m = m.replace(/[.،,;:<>«»\s]+$/, "").trim();          // incl. RTL-artifact angle brackets
  // POS merchants may lead with a terminal/site code ("062233-OMAN OIL-...");
  // drop the numeric prefix when real words follow.
  m = m.replace(/^[\d\s-]+(?=[A-Za-z؀-ۿ])/, "");
  // Reject non-merchants: leading digit, account/balance text, lone stopwords.
  if (m.length < 2) return null;
  if (/^\d/.test(m)) return null;
  if (/\ba\/c\b|account|balance|رصيد/i.test(m)) return null;
  if (/^(your|the|a|an)$/i.test(m)) return null;
  return m;
}

/**
 * Merchant / payee. Purchases say "at MERCHANT"; outgoing transfers say
 * "sent ... to PAYEE from your a/c ..."; credits say "from PAYER". Tried in
 * that order — "to" is safe now because cleanMerchant rejects "to account ...".
 */
function parseMerchant(msg: string): string | null {
  const patterns = [
    /\bat\s+(.{2,80})/i,
    /\bto\s+(.{2,80})/i,
    /\bfrom\s+(.{2,80})/i,
    /(?:لدى|في|إلى)\s+(.{2,80})/,
  ];
  for (const re of patterns) {
    const m = msg.match(re);
    if (!m) continue;
    const merchant = cleanMerchant(m[1]);
    if (merchant) return merchant;
  }
  return null;
}

/** Date from the body (Gulf dd/mm/yyyy convention) or ISO; else null. */
function parseDate(msg: string): string | null {
  // The body only states a day; the time-of-day is stamped at intake so
  // same-day transactions sort by arrival (see lib/transaction-date.ts).
  const iso = msg.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = dayAtCurrentTime(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    if (d) return d;
  }
  // Year-first "2026/07/21" must be tried before day-first, which would
  // otherwise misread it from its second digit as 26/07/(20)21.
  const ymd = msg.match(/(?<!\d)(20\d{2})[/\-.](\d{1,2})[/\-.](\d{1,2})(?!\d)/);
  if (ymd) {
    const d = dayAtCurrentTime(Number(ymd[1]), Number(ymd[2]), Number(ymd[3]));
    if (d) return d;
  }
  const dmy = msg.match(/(?<!\d)(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3].length === 2 ? "20" + dmy[3] : dmy[3]);
    const d = dayAtCurrentTime(year, month, day);
    if (d) return d;
  }
  // Compact YYYYMMDD ("بتاريخ 20260722") — require a plausible month/day so
  // reference numbers aren't misread as dates.
  const compact = msg.match(/(?<!\d)(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/);
  if (compact) {
    const d = dayAtCurrentTime(Number(compact[1]), Number(compact[2]), Number(compact[3]));
    if (d) return d;
  }
  return null;
}

export type ParsedTransfer = {
  amount: number;
  currency: string | null;
  fromAccount: string;
  toAccount: string;
  transactionDate: string; // ISO string
};

/**
 * Transfer between the user's own accounts: "OMR 155.000 is debited from your
 * A/C 0200XXXXXXXX0022 and credited to your A/C 0200XXXXXXXX0033 on
 * 01/08/2026 18:47:34." Both sides are the user's, so this is neither spending
 * nor income — the caller records a linked debit + credit pair instead.
 */
export function parseSelfTransfer(message: string, receivedAt?: string | null): ParsedTransfer | null {
  const m = message.match(
    /debited\s+from\s+your\s+a\/c\s+(\S+)\s+and\s+credited\s+to\s+your\s+a\/c\s+(\S+)/i,
  );
  if (!m) return null;

  const { amount, currency } = parseMoney(message);
  if (amount == null || amount <= 0) return null;

  const fromAccount = m[1].replace(/[.,;:]+$/, "").toUpperCase();
  const toAccount = m[2].replace(/[.,;:]+$/, "").toUpperCase();
  if (!fromAccount || !toAccount || fromAccount === toAccount) return null;

  // Same date policy as parseSms: body day (+ intake time), else receipt time.
  const fallback = receivedAt && !isNaN(new Date(receivedAt).getTime())
    ? new Date(receivedAt).toISOString()
    : new Date().toISOString();
  const transactionDate = parseDate(message) ?? fallback;

  return { amount, currency, fromAccount, toAccount, transactionDate };
}

export function parseSms(message: string, receivedAt?: string | null): ParsedSms {
  const account = parseAccount(message);
  const { amount, currency } = parseMoney(message);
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
    currency,
    merchant,
    type,
    transactionDate,
    missingFields,
    confidence: missingFields.length === 0 ? "high" : "low",
  };
}
