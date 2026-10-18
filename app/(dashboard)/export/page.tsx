"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

export default function ExportPage() {
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);

  const [from, setFrom] = useState(firstOfMonth);
  const [to, setTo] = useState(today);
  const [loading, setLoading] = useState<"csv" | "pdf" | null>(null);

  async function handleExport(format: "csv" | "pdf") {
    setLoading(format);
    try {
      const res = await fetch(`/api/export?format=${format}&from=${from}&to=${to}`);
      if (!res.ok) {
        toast.error("Export failed. Please try again.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `haser-${from}-to-${to}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} downloaded.`);
    } catch {
      toast.error("Export failed. Check your connection.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground">Export</h1>
        <p className="text-sm text-muted-foreground mt-1">Download your transaction history</p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Date range</CardTitle>
          <CardDescription>Select the period you want to export</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="from">From</Label>
              <Input
                id="from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="bg-background border-border"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to">To</Label>
              <Input
                id="to"
                type="date"
                value={to}
                max={today}
                onChange={(e) => setTo(e.target.value)}
                className="bg-background border-border"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => handleExport("csv")}
          disabled={loading !== null}
          className="rounded-2xl border border-border bg-card shadow-soft p-5 text-left space-y-3 hover:border-primary/50 hover:bg-card/80 transition-all disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <FileSpreadsheet className="h-8 w-8 text-success" />
          <div>
            <p className="font-medium text-foreground text-sm">CSV</p>
            <p className="text-xs text-muted-foreground mt-0.5">Spreadsheet-compatible, all fields</p>
          </div>
          <Button
            size="sm"
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={loading !== null}
          >
            {loading === "csv" ? "Generating…" : (
              <><Download className="h-3.5 w-3.5 mr-1" /> Download CSV</>
            )}
          </Button>
        </button>

        <button
          onClick={() => handleExport("pdf")}
          disabled={loading !== null}
          className="rounded-2xl border border-border bg-card shadow-soft p-5 text-left space-y-3 hover:border-primary/50 hover:bg-card/80 transition-all disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <FileText className="h-8 w-8 text-accent-strong" />
          <div>
            <p className="font-medium text-foreground text-sm">PDF</p>
            <p className="text-xs text-muted-foreground mt-0.5">Formatted report, print-ready</p>
          </div>
          <Button
            size="sm"
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={loading !== null}
          >
            {loading === "pdf" ? "Generating…" : (
              <><Download className="h-3.5 w-3.5 mr-1" /> Download PDF</>
            )}
          </Button>
        </button>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Exports include all transactions in the selected date range sorted by date.
      </p>
    </div>
  );
}
