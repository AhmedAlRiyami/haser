"use client";

import { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/currency";

export function useCurrency() {
  const [currency, setCurrency] = useState("OMR");

  useEffect(() => {
    fetch("/api/settings/currency")
      .then((r) => r.json())
      .then((d) => {
        if (d.currency) setCurrency(d.currency);
      })
      .catch(() => {});
  }, []);

  /** Format in the user's own currency — for totals, budgets and limits. */
  const fmt = (amount: number, opts?: { decimals?: number }) =>
    formatCurrency(amount, currency, opts);

  /**
   * Format one transaction's amount in the currency it was actually charged
   * in. A card used abroad is billed in the merchant's currency, and the SMS
   * says so; printing that figure under the account's own symbol states a
   * number the bank never charged. Falls back to the user's currency for rows
   * recorded before the parser read the token.
   *
   * No conversion happens here: USD 89.00 is shown as USD 89.00, not as its
   * rial equivalent. Nothing in the app holds an exchange rate.
   */
  const fmtTx = (amount: number, txCurrency?: string | null, opts?: { decimals?: number }) =>
    formatCurrency(amount, txCurrency || currency, opts);

  /** True when a row is in a currency other than the user's own. */
  const isForeign = (txCurrency?: string | null) =>
    !!txCurrency && txCurrency.toUpperCase() !== currency.toUpperCase();

  return { currency, fmt, fmtTx, isForeign };
}
