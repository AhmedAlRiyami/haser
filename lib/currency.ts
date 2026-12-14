export const CURRENCIES = [
  { code: "OMR", name: "Omani Rial" },
  { code: "SAR", name: "Saudi Riyal" },
  { code: "AED", name: "UAE Dirham" },
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "KWD", name: "Kuwaiti Dinar" },
  { code: "BHD", name: "Bahraini Dinar" },
  { code: "QAR", name: "Qatari Riyal" },
  { code: "JOD", name: "Jordanian Dinar" },
];

/**
 * Minor-unit digits per currency. The Gulf dinar/rial family uses three
 * ("OMR 7.921"), most of the world uses two ("USD 89.00"), and a few use none.
 * Printing a USD amount with three decimals ("USD 89.000") reads as a parsing
 * bug, so the currency — not the call site — decides by default.
 */
const THREE_DECIMAL = new Set(["OMR", "KWD", "BHD", "JOD", "TND", "IQD", "LYD"]);
const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "ISK"]);

export function decimalsFor(currency: string): number {
  const code = currency.toUpperCase();
  if (THREE_DECIMAL.has(code)) return 3;
  if (ZERO_DECIMAL.has(code)) return 0;
  return 2;
}

export function formatCurrency(
  amount: number,
  currency: string,
  opts?: { decimals?: number },
): string {
  // An explicit `decimals` still wins (compact dashboard figures ask for 2),
  // but it is clamped to what the currency can actually show: forcing three
  // decimals onto USD is never right.
  const natural = decimalsFor(currency);
  const decimals = Math.min(opts?.decimals ?? natural, natural);
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  });
}
