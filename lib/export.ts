import Papa from "papaparse";
import type { Transaction } from "@/lib/db";

export function toCSV(transactions: Transaction[]): string {
  const rows = transactions.map((tx) => ({
    Date: tx.transaction_date.slice(0, 10),
    Merchant: tx.merchant,
    Category: (tx.category as { name?: string } | null)?.name ?? "Uncategorized",
    Type: tx.type,
    Amount: Number(tx.amount).toFixed(2),
    Currency: tx.currency,
    Account: tx.account,
    Source: tx.source,
    Note: tx.note ?? "",
  }));
  return Papa.unparse(rows);
}

export function toPDF(transactions: Transaction[], from: string, to: string): Uint8Array {
  // Dynamic import handled by caller — this file is server-only
  throw new Error("Call generatePDF directly");
}

export async function generatePDF(
  transactions: Transaction[],
  from: string,
  to: string,
  currency = "OMR",
): Promise<ArrayBuffer> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const MARGIN = 14;
  const PAGE_W = 210;
  let y = MARGIN;

  // Header
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 30);
  doc.text("Haser — Transaction Export", MARGIN, y);
  y += 8;

  doc.setFontSize(10);
  doc.setTextColor(120, 120, 120);
  doc.text(`Period: ${from} to ${to}`, MARGIN, y);
  y += 5;
  doc.text(
    `Generated: ${new Date().toISOString().slice(0, 10)}  ·  ${transactions.length} transactions`,
    MARGIN,
    y,
  );
  y += 8;

  // Line
  doc.setDrawColor(220, 220, 220);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 6;

  // Column headers
  const cols = { date: 14, merchant: 38, category: 98, type: 136, amount: 158 };
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text("Date", cols.date, y);
  doc.text("Merchant", cols.merchant, y);
  doc.text("Category", cols.category, y);
  doc.text("Type", cols.type, y);
  doc.text(`Amount (${currency})`, cols.amount, y);
  y += 4;
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 5;

  // Rows
  doc.setFontSize(9);
  let totalDebit = 0;
  let totalCredit = 0;

  for (const tx of transactions) {
    if (y > 270) {
      doc.addPage();
      y = MARGIN;
    }

    const isCredit = tx.type === "credit";
    isCredit ? (totalCredit += Number(tx.amount)) : (totalDebit += Number(tx.amount));

    doc.setTextColor(40, 40, 40);
    doc.text(tx.transaction_date.slice(0, 10), cols.date, y);
    doc.text(tx.merchant.slice(0, 30), cols.merchant, y);
    doc.text(
      ((tx.category as { name?: string } | null)?.name ?? "—").slice(0, 20),
      cols.category,
      y,
    );
    doc.text(tx.type, cols.type, y);

    if (isCredit) doc.setTextColor(16, 185, 129);
    else doc.setTextColor(40, 40, 40);
    doc.text(`${isCredit ? "+" : "-"}${Number(tx.amount).toFixed(2)}`, cols.amount, y);

    y += 7;

    // Light separator every row
    doc.setDrawColor(240, 240, 240);
    doc.line(MARGIN, y - 2, PAGE_W - MARGIN, y - 2);
  }

  // Totals
  y += 4;
  doc.setDrawColor(180, 180, 180);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 6;
  doc.setFontSize(10);
  doc.setTextColor(40, 40, 40);
  doc.text(`Total spent: ${totalDebit.toFixed(3)} ${currency}`, MARGIN, y);
  doc.text(`Total income: ${totalCredit.toFixed(3)} ${currency}`, 110, y);

  return doc.output("arraybuffer") as ArrayBuffer;
}
