/**
 * SMS templates (v2) — learn a per-sender, per-format parsing rule from an
 * approved message, then reuse it to auto-confirm future messages of the same
 * shape.
 *
 * A template is a regex with named groups, derived from one sample: the static
 * bank wording is kept literal, while the variable parts (amount, account,
 * merchant, date) become capture groups and any *other* numbers (balances, ref
 * numbers) are wildcarded. This survives value changes within the same format.
 *
 * Privacy: the stored pattern contains only the bank's boilerplate text — never
 * the user's amounts, merchants, or account numbers.
 */
import { createHash } from "crypto";
import { classifyType, type TxType } from "@/lib/classify-type";
import { dayAtCurrentTime } from "@/lib/transaction-date";
import { cleanMerchant, detectCurrency } from "@/lib/sms-parse";

type Group = "amount" | "account" | "merchant" | "date";
type Span = { start: number; len: number; group: Group };

const GROUP_PATTERN: Record<Group, string> = {
  amount: "(?<amount>[\\d.,]+)",
  account: "(?<account>\\d{0,8}[*xX×•·]{2,}\\d{2,6}|\\d{3,6})",
  merchant: "(?<merchant>.+?)",
  date: "(?<date>\\d{1,4}[\\d/.\\-]{2,8})",
};

// Sub-unit amounts may drop the leading zero (".800" = 0.800).
const NUMBER = /\d{1,3}(?:,\d{3})*(?:\.\d{1,3})?|\d+(?:\.\d{1,3})?|\.\d{1,3}/g;

function num(s: string): number {
  return Number(s.replace(/,/g, ""));
}

/**
 * Escape a literal chunk into a tolerant regex, token by token. Tokens that
 * vary between messages of the same format — anything carrying a digit
 * (amounts, dates, balances, Txn/terminal ids, phone refs) and short ALL-CAPS
 * codes (country/currency: OM, FR, OMR — banks even swap "OMR 1.2" and
 * "1.2 OMR") — become non-space wildcards. The remaining words are the stable
 * boilerplate that identifies the format.
 */
function escapeLiteral(text: string): string {
  return text
    .split(/(\s+)/)
    .map((tok) => {
      if (tok === "") return "";
      if (/^\s+$/.test(tok)) return "\\s+";
      if (/\d/.test(tok)) return "\\S+";
      if (/^[A-Z]{1,3}[.,\u060C]?$/.test(tok)) return "\\S+";
      return tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
}

/** Find the substring whose numeric value equals `amount`. */
function findAmountSpan(msg: string, amount: number): Span | null {
  NUMBER.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = NUMBER.exec(msg))) {
    if (num(m[0]) === amount) return { start: m.index, len: m[0].length, group: "amount" };
  }
  return null;
}

function findAccountSpan(msg: string, account: string): Span | null {
  // Prefer locating the full masked token (e.g. 200XXXXXXXX0033) so the
  // template captures the whole account as the bank formats it.
  if (/[*x×•·]/i.test(account)) {
    const idx = msg.toUpperCase().indexOf(account.toUpperCase());
    if (idx !== -1) return { start: idx, len: account.length, group: "account" };
  }
  // Fallback: anchor on the trailing digit run (bare/labelled accounts).
  const digits = account.replace(/\D/g, "");
  if (digits.length >= 3) {
    const idx = msg.indexOf(digits);
    if (idx !== -1) return { start: idx, len: digits.length, group: "account" };
  }
  return null;
}

function findTextSpan(msg: string, value: string, group: Group): Span | null {
  const idx = msg.toLowerCase().indexOf(value.toLowerCase());
  if (idx === -1) return null;
  // Extend left to the token boundary: a cleaned merchant may drop a glued
  // terminal code ("062233-OMAN OIL"), and a capture group that starts
  // mid-token would truncate the next message's merchant.
  let start = idx;
  while (start > 0 && !/\s/.test(msg[start - 1])) start--;
  return { start, len: value.length + (idx - start), group };
}

function findDateSpan(msg: string): Span | null {
  const m = msg.match(
    /(\d{4}-\d{2}-\d{2})|(?<!\d)(20\d{2}[/\-.]\d{1,2}[/\-.]\d{1,2})(?!\d)|(?<!\d)(\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})|(?<!\d)(20\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]))(?!\d)/,
  );
  if (!m || m.index == null) return null;
  return { start: m.index, len: m[0].length, group: "date" };
}

function parseDateToken(token: string): string | null {
  // The token only states a day; the time-of-day is stamped at intake so
  // same-day transactions sort by arrival (see lib/transaction-date.ts).
  const iso = token.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = dayAtCurrentTime(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    if (d) return d;
  }
  const ymd = token.match(/(?<!\d)(20\d{2})[/\-.](\d{1,2})[/\-.](\d{1,2})(?!\d)/);
  if (ymd) {
    const d = dayAtCurrentTime(Number(ymd[1]), Number(ymd[2]), Number(ymd[3]));
    if (d) return d;
  }
  const dmy = token.match(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (dmy) {
    const year = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    const d = dayAtCurrentTime(year, Number(dmy[2]), Number(dmy[1]));
    if (d) return d;
  }
  const compact = token.match(/(?<!\d)(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/);
  if (compact) {
    const d = dayAtCurrentTime(Number(compact[1]), Number(compact[2]), Number(compact[3]));
    if (d) return d;
  }
  return null;
}

export type DerivedTemplate = { pattern: string; signature: string; default_type: TxType };

/**
 * Build a template from an approved message + its (corrected) fields. Returns
 * null when amount/merchant/account can't all be located in the raw text — in
 * that case we don't save a template and the next message of this shape is
 * simply reviewed again.
 */
export function deriveTemplate(
  msg: string,
  fields: { amount: number; merchant: string; account: string; type: TxType },
): DerivedTemplate | null {
  const spans = [
    findAmountSpan(msg, fields.amount),
    findTextSpan(msg, fields.merchant, "merchant"),
    findAccountSpan(msg, fields.account),
    findDateSpan(msg),
  ].filter((s): s is Span => s !== null);

  const hasAll = ["amount", "merchant", "account"].every((g) => spans.some((s) => s.group === g));
  if (!hasAll) return null;

  // Sort by position and drop any overlaps (keep the earlier span).
  spans.sort((a, b) => a.start - b.start);
  const clean: Span[] = [];
  let lastEnd = -1;
  for (const s of spans) {
    if (s.start >= lastEnd) {
      clean.push(s);
      lastEnd = s.start + s.len;
    }
  }

  let pattern = "";
  let cursor = 0;
  for (const s of clean) {
    pattern += escapeLiteral(msg.slice(cursor, s.start));
    pattern += GROUP_PATTERN[s.group];
    cursor = s.start + s.len;
  }
  pattern += escapeLiteral(msg.slice(cursor));

  if (pattern.length > 2000) return null; // guard against pathological patterns

  const signature = createHash("sha256").update(pattern).digest("hex").slice(0, 32);
  return { pattern, signature, default_type: fields.type };
}

export type AppliedTemplate = {
  amount: number;
  currency: string | null;
  merchant: string;
  account: string;
  type: TxType;
  date: string;
} | null;

/** Apply a saved template to a new message. Returns null if it doesn't match. */
export function applyTemplate(
  msg: string,
  pattern: string,
  defaultType: TxType,
  receivedAt?: string | null,
): AppliedTemplate {
  let groups: Record<string, string> | undefined;
  try {
    groups = msg.match(new RegExp(pattern))?.groups;
  } catch {
    return null;
  }
  if (!groups) return null;

  const amountMatch = (groups.amount ?? "").match(
    /\d{1,3}(?:,\d{3})*(?:\.\d{1,3})?|\d+(?:\.\d{1,3})?|\.\d{1,3}/,
  );
  if (!amountMatch) return null;
  const amount = num(amountMatch[0]);
  if (!amount || amount <= 0) return null;

  // The very cleanup the heuristic parser applies, not a weaker copy of it: a
  // capture group ends wherever the next literal begins, so it keeps the ref
  // numbers and phone-ref remnants ("TESTSHOP 1234567890 +") that cleanMerchant
  // knows to drop. Returning null here is the safe outcome — the message goes
  // to review instead of being auto-confirmed under a one-off name.
  const merchant = cleanMerchant(groups.merchant ?? "");
  if (!merchant || merchant.length < 2) return null;

  const accountRaw = (groups.account ?? "").trim();
  if (accountRaw.replace(/\D/g, "").length < 3) return null;
  // Preserve the masked token; only synthesize a mask for bare digits.
  const account = /[*x×•·]/i.test(accountRaw)
    ? accountRaw.toUpperCase()
    : "****" + accountRaw.replace(/\D/g, "");

  const type = classifyType(msg) ?? defaultType;

  let date = groups.date ? parseDateToken(groups.date) : null;
  if (!date) {
    date =
      receivedAt && !isNaN(new Date(receivedAt).getTime())
        ? new Date(receivedAt).toISOString()
        : new Date().toISOString();
  }

  // The pattern itself can't carry the currency: `escapeLiteral` wildcards the
  // short ALL-CAPS token, so one template matches "used for OMR 7.921" and
  // "used for USD 89.00" alike. Read it from the message instead.
  const currency = detectCurrency(msg);

  return { amount, currency, merchant: merchant.slice(0, 60), account, type, date };
}
