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

export function formatCurrency(
  amount: number,
  currency: string,
  opts?: { decimals?: number }
): string {
  const decimals = opts?.decimals ?? 3;
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  });
}
