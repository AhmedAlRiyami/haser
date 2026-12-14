"use client";

import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { swapTheme, originOf } from "@/components/theme/skin-provider";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("common");
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      aria-label={t("toggleTheme")}
      onClick={(e) =>
        // flushSync so next-themes has applied the class before the view
        // transition snapshots the new state; otherwise it captures the old
        // rendering twice and nothing appears to change. The origin makes
        // the new theme wipe in from this button.
        swapTheme(
          () => flushSync(() => setTheme(isDark ? "light" : "dark")),
          originOf(e.currentTarget),
        )
      }
      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors ${className}`}
    >
      {mounted && (
        <>
          <Sun
            className={`h-4 w-4 absolute transition-all ${isDark ? "scale-0 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100"}`}
          />
          <Moon
            className={`h-4 w-4 absolute transition-all ${isDark ? "scale-100 rotate-0 opacity-100" : "scale-0 rotate-90 opacity-0"}`}
          />
        </>
      )}
    </button>
  );
}
