/**
 * Classify a bank SMS as a debit (money out) or credit (money in).
 *
 * `type` is never a labelled field you can point at in an SMS — it is inferred
 * from keywords. Same keyword-matching shape as `categorize.ts`. Bilingual
 * (English + Arabic) to cover Gulf bank messages.
 */

export const DEBIT_KEYWORDS = [
  "purchase",
  "pos",
  "withdrawal",
  "withdrawn",
  "debited",
  "debit",
  "payment",
  "paid",
  "spent",
  "deducted",
  "charge",
  "charged",
  "used for",
  "used at",
  "used on",
  "card used",
  "used",
  "sent",
  "transferred",
  "transfer to",
  "شراء",
  "سحب",
  "خصم",
  "دفعة",
  "دفع",
  "مشتريات",
  "تم خصم",
  "استخدمت",
  "استخدام",
];

export const CREDIT_KEYWORDS = [
  "credited",
  "credit",
  "deposit",
  "deposited",
  "salary",
  "refund",
  "received",
  "transfer in",
  "added",
  "reversal",
  "إيداع",
  "راتب",
  "أضيف",
  "تم إضافة",
  "استرداد",
  "حوالة واردة",
  "اضافة",
];

export type TxType = "debit" | "credit";

function earliestMatch(lower: string, keywords: string[]): number {
  let min = Infinity;
  for (const kw of keywords) {
    const i = lower.indexOf(kw.toLowerCase());
    if (i !== -1 && i < min) min = i;
  }
  return min;
}

/**
 * Returns the inferred type, or `null` when no keyword matches (the caller
 * decides the fallback — for the review queue we leave it for the user to set).
 *
 * When both lists match, the keyword appearing earliest wins: the action verb
 * leads in bank SMS ("You have received ... using Mobile Payment services"),
 * while later hits are usually channel/boilerplate ("Payment services").
 * Exact ties fall back to debit — most ambiguous bank SMS are spends.
 */
export function classifyType(message: string): TxType | null {
  const lower = message.toLowerCase();
  const debitAt = earliestMatch(lower, DEBIT_KEYWORDS);
  const creditAt = earliestMatch(lower, CREDIT_KEYWORDS);

  if (debitAt === Infinity && creditAt === Infinity) return null;
  return creditAt < debitAt ? "credit" : "debit";
}
