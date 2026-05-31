"use client";

import { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/currency";

export function useCurrency() {
  const [currency, setCurrency] = useState("OMR");

  useEffect(() => {
    fetch("/api/settings/currency")
      .then((r) => r.json())
      .then((d) => { if (d.currency) setCurrency(d.currency); })
      .catch(() => {});
  }, []);

  const fmt = (amount: number, opts?: { decimals?: number }) =>
    formatCurrency(amount, currency, opts);

  return { currency, fmt };
}
