"use client";

import { useState, useEffect, useRef } from "react";
import { ApiKeyDisplay } from "@/components/ui/api-key-display";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase";
import { toast } from "sonner";
import Image from "next/image";
import { Download, RefreshCw, Smartphone } from "lucide-react";
import { CURRENCIES } from "@/lib/currency";

export default function ApiKeyPage() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("OMR");
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Auto-play the setup video (muted) when it scrolls into view; pause when
  // it scrolls back out.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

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
            <Smartphone className="h-4 w-4 text-primary" /> iPhone Shortcut setup
          </CardTitle>
          <CardDescription>
            Two steps: install the shortcut with your API key, then add an automation so bank messages are sent to Haser automatically
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 text-sm text-muted-foreground">
          {/* Step 1: install the shortcut */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">1. Install the shortcut</h3>
            <ol className="space-y-2 list-decimal list-inside">
              <li>Copy your <strong className="text-foreground">API key</strong> above</li>
              <li>
                Download the shortcut, then tap <strong className="text-foreground">Add Shortcut</strong>
                <div className="mt-2">
                  <a
                    href="https://www.icloud.com/shortcuts/fc71ab6de0a94696a67201d5a2c1170c"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-2 text-xs font-medium"
                  >
                    <Download className="h-3.5 w-3.5" /> Get the Haser Transaction shortcut
                  </a>
                </div>
              </li>
              <li>
                Open the <strong className="text-foreground">Shortcuts</strong> app — you&apos;ll find{" "}
                <strong className="text-foreground">Haser Transaction</strong> in your library. Open it.
              </li>
              <li>
                Find the <strong className="text-foreground">Text</strong> box that says{" "}
                <code className="text-foreground bg-background border border-border px-1 rounded text-xs">API_key</code>{" "}
                — delete it and paste your key there
              </li>
            </ol>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <figure className="space-y-1.5">
                <Image
                  src="/shortcut-setup/shortcut-library.jpeg"
                  alt="The Haser Transaction shortcut in the Shortcuts app library"
                  width={1206}
                  height={2622}
                  className="rounded-xl border border-border w-full h-auto"
                />
                <figcaption className="text-xs text-center">The shortcut in your library</figcaption>
              </figure>
              <figure className="space-y-1.5">
                <Image
                  src="/shortcut-setup/shortcut-api-key.png"
                  alt="The Text action inside the shortcut where the API key goes"
                  width={1206}
                  height={2622}
                  className="rounded-xl border border-border w-full h-auto"
                />
                <figcaption className="text-xs text-center">Paste your key in the Text box</figcaption>
              </figure>
            </div>
          </div>

          {/* Step 2: set up the automation */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">2. Set up the Automation</h3>
            <p>
              Create an automation that runs the shortcut whenever a bank message arrives, so transactions are
              captured without opening anything. This short video shows the whole setup:
            </p>
            <video
              ref={videoRef}
              src="/shortcut-setup/set-automation.mp4"
              controls
              playsInline
              muted
              loop
              preload="metadata"
              className="rounded-xl border border-border w-full max-w-xs mx-auto"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
