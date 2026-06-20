"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LanguageToggle() {
  const locale = useLocale();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const next = locale === "ar" ? "en" : "ar";
    setBusy(true);
    await fetch("/api/settings/language", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    router.refresh();
    setBusy(false);
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      title={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
    >
      {locale === "ar" ? "EN" : "ع"}
    </button>
  );
}
