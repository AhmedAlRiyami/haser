// Phase 6 (Resend) will replace these stubs with real delivery.
// All callers are already wired up — only the transport is missing.

export interface BudgetAlertEmailParams {
  to: string;
  category: string;
  pct: number;
  spent: number;
  limit: number;
  currency: string;
}

export interface WeeklySummaryEmailParams {
  to: string;
  totalSpent: number;
  topCategories: { name: string; amount: number }[];
  currency: string;
}

export async function sendBudgetAlertEmail(params: BudgetAlertEmailParams): Promise<void> {
  console.log("[email] budget-alert (Phase 6 pending):", params);
}

export async function sendWeeklySummaryEmail(params: WeeklySummaryEmailParams): Promise<void> {
  console.log("[email] weekly-summary (Phase 6 pending):", params);
}
