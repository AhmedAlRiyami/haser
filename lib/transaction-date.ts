/**
 * Transaction dates carry two facts in one column: the calendar day the bank
 * reports, and the wall-clock time the transaction reached us. Bank SMS bodies
 * state only a day, so the time-of-day is stamped at intake — this keeps
 * `ORDER BY transaction_date DESC` grouping by day with newest-added first
 * inside each day.
 */

/** ISO timestamp: the given calendar day + the current wall-clock time (UTC). */
export function dayAtCurrentTime(year: number, month: number, day: number): string | null {
  const now = new Date();
  const d = new Date(Date.UTC(year, month - 1, day, now.getUTCHours(), now.getUTCMinutes()));
  return isNaN(d.getTime()) ? null : d.toISOString();
}

/** Parse a submitted date; a date-only value (YYYY-MM-DD) gets the current time. */
export function resolveIntakeDate(date: string): Date {
  const dateOnly = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const iso = dayAtCurrentTime(Number(dateOnly[1]), Number(dateOnly[2]), Number(dateOnly[3]));
    if (iso) return new Date(iso);
  }
  return new Date(date);
}
