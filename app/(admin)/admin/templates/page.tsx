"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Zap, TestTube } from "lucide-react";
import { toast } from "sonner";
import { applyTemplate } from "@/lib/sms-template";
import { DEBIT_KEYWORDS, CREDIT_KEYWORDS } from "@/lib/classify-type";

type Template = {
  id: string;
  sender: string;
  pattern: string;
  default_type: "debit" | "credit" | null;
  use_count: number;
  created_at: string;
};

function TestPanel({ pattern, defaultType }: { pattern: string; defaultType: "debit" | "credit" }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ReturnType<typeof applyTemplate> | null>(null);

  function test() {
    try {
      setResult(applyTemplate(input, pattern, defaultType));
    } catch {
      setResult(null);
    }
  }

  return (
    <div className="space-y-3 pt-2 border-t border-border mt-3">
      <p className="text-sm font-medium text-foreground">Test this pattern</p>
      <textarea
        className="w-full rounded-lg border border-border bg-background text-sm p-2 font-mono resize-none h-20 focus:outline-none focus:ring-1 focus:ring-amber-500"
        placeholder="Paste a sample SMS message…"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <Button size="sm" variant="outline" onClick={test} className="border-border">
        <TestTube className="h-3.5 w-3.5 mr-1" /> Test
      </Button>
      {result !== null && (
        <pre
          className={`text-xs rounded-lg p-3 font-mono overflow-auto ${result ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
        >
          {result ? JSON.stringify(result, null, 2) : "No match"}
        </pre>
      )}
    </div>
  );
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Derive form
  const [rawMessage, setRawMessage] = useState("");
  const [sender, setSender] = useState("");
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [account, setAccount] = useState("");
  const [txType, setTxType] = useState<"debit" | "credit">("debit");

  // Manual form
  const [manualSender, setManualSender] = useState("");
  const [manualPattern, setManualPattern] = useState("");
  const [manualType, setManualType] = useState<"debit" | "credit">("debit");
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setRawMessage("");
    setSender("");
    setAmount("");
    setMerchant("");
    setAccount("");
    setTxType("debit");
    setManualSender("");
    setManualPattern("");
    setManualType("debit");
  }

  function openAdd() {
    resetForm();
    setShowAdd(true);
  }

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/templates");
    const data = await res.json();
    setTemplates(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDerive() {
    const amtNum = parseFloat(amount);
    if (!rawMessage.trim() || !amtNum || !merchant.trim() || !account.trim()) {
      return toast.error("Fill in all fields");
    }
    setSaving(true);
    const res = await fetch("/api/admin/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "derive",
        raw_message: rawMessage,
        sender,
        amount: amtNum,
        merchant,
        account,
        type: txType,
      }),
    });
    setSaving(false);
    const json = await res.json();
    if (res.ok) {
      toast.success("Template derived and saved");
      setShowAdd(false);
      resetForm();
      load();
    } else toast.error(json.error ?? "Failed");
  }

  async function handleManual() {
    if (!manualPattern.trim()) return toast.error("Pattern is required");
    setSaving(true);
    const res = await fetch("/api/admin/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "manual",
        sender: manualSender,
        pattern: manualPattern,
        type: manualType,
      }),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Template saved");
      setShowAdd(false);
      resetForm();
      load();
    } else toast.error("Failed to save");
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this global template?")) return;
    setDeleting(id);
    await fetch(`/api/admin/templates/${id}`, { method: "DELETE" });
    setDeleting(null);
    toast.success("Deleted");
    load();
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-foreground">SMS Templates</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Global patterns used to auto-confirm SMS for all users
          </p>
        </div>
        <Button className="bg-amber-500 hover:bg-amber-600 text-amber-950" onClick={openAdd}>
          <Plus className="h-4 w-4 mr-1" /> New template
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl bg-muted" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-muted-foreground">
          <Zap className="h-8 w-8 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No global templates yet.</p>
          <p className="text-xs mt-1">Add one to start auto-confirming SMS for all users.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <div key={t.id} className="rounded-2xl border border-border bg-card overflow-hidden">
              <div
                className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-secondary/40 transition-colors"
                onClick={() => setExpanded(expanded === t.id ? null : t.id)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono bg-secondary px-2 py-0.5 rounded text-muted-foreground shrink-0">
                    {t.sender || "any sender"}
                  </span>
                  <code className="text-xs text-foreground truncate">
                    {t.pattern.slice(0, 60)}…
                  </code>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-3">
                  <span className="text-xs text-muted-foreground hidden sm:block">
                    <Zap className="h-3 w-3 inline mr-1 text-amber-500" />
                    {t.use_count} hits
                  </span>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${t.default_type === "credit" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
                  >
                    {t.default_type}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(t.id);
                    }}
                    disabled={deleting === t.id}
                    className="h-6 w-6 flex items-center justify-center rounded text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {expanded === t.id && (
                <div className="px-4 pb-4 border-t border-border">
                  <pre className="text-xs font-mono bg-muted rounded-lg p-3 mt-3 overflow-auto text-foreground whitespace-pre-wrap break-all">
                    {t.pattern}
                  </pre>
                  <TestPanel pattern={t.pattern} defaultType={t.default_type ?? "debit"} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Classification keywords (read-only) ── */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <p className="text-sm font-medium text-foreground">Type classification keywords</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            These keywords are scanned in every incoming SMS to determine if it&apos;s a debit or
            credit.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
          <div className="p-4 space-y-2">
            <p className="text-sm font-semibold text-destructive mb-3">Debit keywords</p>
            <div className="flex flex-wrap gap-1.5">
              {DEBIT_KEYWORDS.map((kw) => (
                <span
                  key={kw}
                  className="inline-block text-xs font-mono px-2 py-0.5 rounded-full bg-destructive/10 text-destructive"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
          <div className="p-4 space-y-2">
            <p className="text-sm font-semibold text-success mb-3">Credit keywords</p>
            <div className="flex flex-wrap gap-1.5">
              {CREDIT_KEYWORDS.map((kw) => (
                <span
                  key={kw}
                  className="inline-block text-xs font-mono px-2 py-0.5 rounded-full bg-success/10 text-success"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={showAdd} onOpenChange={(o) => !o && setShowAdd(false)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New global SMS template</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="derive">
            <TabsList className="w-full">
              <TabsTrigger value="derive" className="flex-1">
                Derive from SMS
              </TabsTrigger>
              <TabsTrigger value="manual" className="flex-1">
                Manual pattern
              </TabsTrigger>
            </TabsList>

            <TabsContent value="derive" className="space-y-3 pt-3">
              <p className="text-xs text-muted-foreground">
                Paste a real bank SMS and fill in the values. The pattern is derived automatically.
              </p>
              <div className="space-y-1.5">
                <Label>Raw SMS message</Label>
                <textarea
                  className="w-full rounded-lg border border-border bg-background text-sm p-2 font-mono resize-none h-24 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  placeholder="Paste the bank SMS here…"
                  value={rawMessage}
                  onChange={(e) => setRawMessage(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Sender (optional)</Label>
                  <Input
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="e.g. ALJAZIRA"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select
                    value={txType}
                    onValueChange={(v) => v && setTxType(v as "debit" | "credit")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="debit">Debit</SelectItem>
                      <SelectItem value="credit">Credit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Amount (as it appears)</Label>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="123.45"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Account (as it appears)</Label>
                  <Input
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    placeholder="****1234"
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>Merchant (as it appears)</Label>
                  <Input
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    placeholder="Starbucks"
                  />
                </div>
              </div>
              <Button
                className="w-full bg-amber-500 hover:bg-amber-600 text-amber-950"
                onClick={handleDerive}
                disabled={saving}
              >
                {saving ? "Deriving…" : "Derive & save"}
              </Button>
            </TabsContent>

            <TabsContent value="manual" className="space-y-3 pt-3">
              <p className="text-xs text-muted-foreground">
                Write the regex pattern manually with named capture groups:{" "}
                <code className="bg-muted px-1 rounded">(?&lt;amount&gt;…)</code>,{" "}
                <code className="bg-muted px-1 rounded">(?&lt;merchant&gt;…)</code>,{" "}
                <code className="bg-muted px-1 rounded">(?&lt;account&gt;…)</code>,{" "}
                <code className="bg-muted px-1 rounded">(?&lt;date&gt;…)</code>.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Sender (optional)</Label>
                  <Input
                    value={manualSender}
                    onChange={(e) => setManualSender(e.target.value)}
                    placeholder="ALNMA"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Default type</Label>
                  <Select
                    value={manualType}
                    onValueChange={(v) => v && setManualType(v as "debit" | "credit")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="debit">Debit</SelectItem>
                      <SelectItem value="credit">Credit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Pattern (regex)</Label>
                <textarea
                  className="w-full rounded-lg border border-border bg-background text-sm p-2 font-mono resize-none h-28 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  placeholder="Your card (?<account>…) was debited OMR (?<amount>…) at (?<merchant>…)"
                  value={manualPattern}
                  onChange={(e) => setManualPattern(e.target.value)}
                />
              </div>
              <Button
                className="w-full bg-amber-500 hover:bg-amber-600 text-amber-950"
                onClick={handleManual}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save template"}
              </Button>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
