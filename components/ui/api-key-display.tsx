"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

export function ApiKeyDisplay({ apiKey }: { apiKey: string }) {
  const t = useTranslations("common");
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(apiKey);
    setCopied(true);
    toast.success("API key copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }

  const masked =
    apiKey.slice(0, 8) + "•".repeat(Math.max(0, apiKey.length - 12)) + apiKey.slice(-4);

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
      <code className="flex-1 text-sm font-mono text-foreground select-all tracking-wide overflow-hidden text-ellipsis whitespace-nowrap">
        {revealed ? apiKey : masked}
      </code>
      <button
        onClick={() => setRevealed((r) => !r)}
        className="text-muted-foreground hover:text-foreground transition-colors p-1 shrink-0"
        aria-label={revealed ? "Hide API key" : "Reveal API key"}
      >
        {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
      <Button
        size="sm"
        variant="ghost"
        className="shrink-0 h-7 px-2 text-xs"
        onClick={copy}
        aria-label={t("copyApiKey")}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}
