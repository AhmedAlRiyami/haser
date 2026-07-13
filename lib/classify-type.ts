/**
 * Classify a bank SMS as a debit (money out) or credit (money in).
 *
 * `type` is never a labelled field you can point at in an SMS — it is inferred
 * from keywords. Same keyword-matching shape as `categorize.ts`. Bilingual
 * (English + Arabic) to cover Gulf bank messages.
 */

export const DEBIT_KEYWORDS = [
  "purchase", "pos", "withdrawal", "withdrawn", "debited", "debit",
  "payment", "paid", "spent", "deducted", "charge", "charged",
  "used for", "used at", "used on", "card used", "used",
  "sent", "transferred", "transfer to",
  "شراء", "سحب", "خصم", "دفعة", "دفع", "مشتريات", "تم خصم", "استخدمت", "استخدام",
];

export const CREDIT_KEYWORDS = [
  "credited", "credit", "deposit", "deposited", "salary", "refund",
  "received", "transfer in", "added", "reversal",
  "إيداع", "راتب", "أضيف", "تم إضافة", "استرداد", "حوالة واردة", "اضافة",
];

export type TxType = "debit" | "credit";

/**
 * Returns the inferred type, or `null` when no keyword matches (the caller
 * decides the fallback — for the review queue we leave it for the user to set).
 */
export function classifyType(message: string): TxType | null {
  const lower = message.toLowerCase();
  const debitHit = DEBIT_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
  const creditHit = CREDIT_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));

  // If both appear (rare), prefer debit — most ambiguous bank SMS are spends.
  if (debitHit) return "debit";
  if (creditHit) return "credit";
  return null;
}
