export const CURRENCIES = [
  { code: "OMR", name: "Omani Rial", locale: "ar-OM" },
  { code: "SAR", name: "Saudi Riyal", locale: "ar-SA" },
  { code: "AED", name: "UAE Dirham", locale: "ar-AE" },
  { code: "USD", name: "US Dollar", locale: "en-US" },
  { code: "EUR", name: "Euro", locale: "en-IE" },
  { code: "GBP", name: "British Pound", locale: "en-GB" },
  { code: "KWD", name: "Kuwaiti Dinar", locale: "ar-KW" },
  { code: "BHD", name: "Bahraini Dinar", locale: "ar-BH" },
  { code: "QAR", name: "Qatari Riyal", locale: "ar-QA" },
  { code: "JOD", name: "Jordanian Dinar", locale: "ar-JO" },
];

export function formatCurrency(
  amount: number,
  currency: string,
  opts?: { decimals?: number }
): string {
  const entry = CURRENCIES.find((c) => c.code === currency);
  const locale = entry?.locale ?? "en-US";
  return amount.toLocaleString(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: opts?.decimals ?? 3,
    minimumFractionDigits: opts?.decimals ?? 0,
  });
}
