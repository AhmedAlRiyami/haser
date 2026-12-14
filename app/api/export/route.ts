import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { toCSV, generatePDF } from "@/lib/export";
import type { Transaction } from "@/lib/db";

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "csv";
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const defaultFrom = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const defaultTo = new Date().toISOString().slice(0, 10);
  const rawFrom = searchParams.get("from") ?? "";
  const rawTo = searchParams.get("to") ?? "";
  const from = dateRe.test(rawFrom) ? rawFrom : defaultFrom;
  const to = dateRe.test(rawTo) ? rawTo : defaultTo;

  const [{ data: transactions, error }, { data: userData }] = await Promise.all([
    dbAdmin
      .from("transactions")
      .select("*, category:categories(*)")
      .eq("user_id", user.id)
      .gte("transaction_date", from)
      .lte("transaction_date", `${to}T23:59:59`)
      .order("transaction_date", { ascending: false }),
    dbAdmin.from("users").select("currency").eq("id", user.id).single(),
  ]);
  const currency = userData?.currency ?? "OMR";

  if (error || !transactions) {
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }

  const filename = `haser-${from}-to-${to}`;

  if (format === "csv") {
    const csv = toCSV(transactions as unknown as Transaction[]);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.csv"`,
      },
    });
  }

  if (format === "pdf") {
    try {
      const pdfBytes = await generatePDF(
        transactions as unknown as Transaction[],
        from,
        to,
        currency,
      );
      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}.pdf"`,
        },
      });
    } catch (err) {
      console.error("PDF generation error:", err);
      return NextResponse.json({ error: "PDF generation failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Invalid format. Use csv or pdf." }, { status: 400 });
}
