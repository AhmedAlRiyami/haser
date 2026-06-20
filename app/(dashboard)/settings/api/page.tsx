"use client";

import { useState, useEffect } from "react";
import { ApiKeyDisplay } from "@/components/ui/api-key-display";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase";
import { toast } from "sonner";
import { RefreshCw, Terminal } from "lucide-react";
import { CURRENCIES } from "@/lib/currency";

export default function ApiKeyPage() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("OMR");
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("users").select("currency").eq("id", user.id).single();
      if (data?.currency) setCurrency(data.currency);
      setLoading(false);
    });
  }, []);

  async function saveCurrency(value: string) {
    setSavingCurrency(true);
    const res = await fetch("/api/settings/currency", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency: value }),
    });
    if (res.ok) {
      setCurrency(value);
      toast.success("Currency updated.");
    } else {
      toast.error("Failed to update currency.");
    }
    setSavingCurrency(false);
  }

  async function regenerate() {
    setRegenerating(true);
    const res = await fetch("/api/settings/regenerate-key", { method: "POST" });
    if (res.ok) {
      const { api_key } = await res.json();
      setApiKey(api_key);
      toast.success("New API key generated. Update your iPhone Shortcut.");
    } else {
      toast.error("Failed to regenerate key. Try again.");
    }
    setRegenerating(false);
    setDialogOpen(false);
  }

  return (
    <div className="p-4 md:p-8 max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">API Key</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Used by your iPhone Shortcut to post transactions automatically
        </p>
      </div>

      {/* Currency */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Currency</CardTitle>
          <CardDescription>Used for all amounts across the dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-10 rounded-lg bg-muted" />
          ) : (
            <Select value={currency} onValueChange={(v) => { if (v) saveCurrency(v); }} disabled={savingCurrency}>
              <SelectTrigger className="w-64 bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Your API key</CardTitle>
          <CardDescription>Keep this secret — anyone with this key can post transactions to your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <Skeleton className="h-10 rounded-lg bg-muted" />
          ) : apiKey ? (
            <ApiKeyDisplay apiKey={apiKey} />
          ) : (
            <div className="rounded-lg border border-border bg-background px-3 py-2.5">
              <p className="text-sm font-mono text-muted-foreground tracking-wide">
                hsr_{"•".repeat(48)}
              </p>
              <p className="text-xs text-muted-foreground mt-1.5">
                Key hidden for security — regenerate below to reveal a new key.
              </p>
            </div>
          )}

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger>
              <Button variant="outline" size="sm" className="border-border text-muted-foreground hover:text-foreground">
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Regenerate key
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle>Regenerate API key?</DialogTitle>
                <DialogDescription>
                  Your current key will be <strong>immediately invalidated</strong>. Your iPhone Shortcut will stop working until you update it with the new key.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button variant="destructive" onClick={regenerate} disabled={regenerating}>
                  {regenerating ? "Regenerating…" : "Yes, regenerate"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* iPhone Shortcut setup instructions */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Terminal className="h-4 w-4 text-primary" /> iPhone Shortcut setup
          </CardTitle>
          <CardDescription>Configure your Shortcut to send transactions to Haser</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <ol className="space-y-2 list-decimal list-inside">
            <li>Open the <strong className="text-foreground">Shortcuts</strong> app on your iPhone</li>
            <li>Create a new automation triggered by <strong className="text-foreground">App Notification</strong> from your bank app</li>
            <li>Add a <strong className="text-foreground">Get Contents of URL</strong> action with:
              <div className="mt-2 rounded-md bg-background border border-border p-3 font-mono text-xs space-y-1">
                <p><span className="text-muted-foreground">URL:</span> {process.env.NEXT_PUBLIC_APP_URL ?? "https://your-domain.com"}/api/transactions</p>
                <p><span className="text-muted-foreground">Method:</span> POST</p>
                <p><span className="text-muted-foreground">Header:</span> Authorization: Bearer YOUR_KEY</p>
                <p><span className="text-muted-foreground">Body:</span> JSON with account, amount, date, merchant, type</p>
              </div>
            </li>
            <li>Replace <code className="text-foreground bg-background border border-border px-1 rounded text-xs">YOUR_KEY</code> with the key above</li>
          </ol>
          <p className="text-xs pt-1">
            The Shortcut should parse your bank notification and send the structured JSON. Haser handles the rest.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
