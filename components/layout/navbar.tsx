"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onInboxChanged } from "@/lib/inbox-events";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase";
import { LayoutDashboard, List, PieChart, Settings, LogOut, Inbox, CreditCard } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { SkinSelect } from "@/components/theme/skin-select";

function Logo() {
  const tc = useTranslations("common");
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
        ح
      </span>
      <span className="font-semibold text-foreground text-base tracking-tight">{tc("brand")}</span>
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");
  const [reviewCount, setReviewCount] = useState(0);

  const NAV = [
    {
      href: "/dashboard",
      label: t("dashboard"),
      mobileLabel: t("dashboard"),
      icon: LayoutDashboard,
    },
    { href: "/transactions", label: t("transactions"), mobileLabel: t("transactions"), icon: List },
    { href: "/inbox", label: t("review"), mobileLabel: t("review"), icon: Inbox },
    { href: "/budgets", label: t("budgets"), mobileLabel: t("budgets"), icon: PieChart },
    {
      href: "/installments",
      label: t("installments"),
      mobileLabel: t("installments"),
      icon: CreditCard,
    },
    { href: "/settings", label: t("settings"), mobileLabel: t("settings"), icon: Settings },
  ];

  const refreshCount = useCallback(() => {
    let active = true;
    fetch("/api/inbox?countOnly=1")
      .then((r) => (r.ok ? r.json() : { count: 0 }))
      .then((json) => {
        if (active) setReviewCount(json.count ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Refetch on navigation…
  useEffect(() => refreshCount(), [pathname, refreshCount]);

  // …and whenever the queue itself changes. Approving happens on /inbox, so
  // the pathname never changes and navigation alone would leave the badge
  // showing a queue the user has already cleared.
  useEffect(() => onInboxChanged(refreshCount), [refreshCount]);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <>
      {/* Desktop top navbar */}
      <header className="hidden md:flex items-center justify-between px-6 h-16 border-b border-border bg-card/70 chrome-blur sticky top-0 z-40">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? "text-accent-strong bg-accent"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {href === "/inbox" && reviewCount > 0 && (
                    <span className="ms-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                      {reviewCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <SkinSelect />
          <LanguageToggle />
          <ThemeToggle />
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" /> {t("signOut")}
          </button>
        </div>
      </header>

      {/* Mobile slim top bar */}
      <header className="md:hidden flex items-center justify-between px-4 h-14 border-b border-border bg-card/70 chrome-blur sticky top-0 z-40">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <button
            onClick={logout}
            aria-label={t("signOut")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around h-16 border-t border-border bg-card/85 chrome-blur"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {NAV.map(({ href, mobileLabel, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 flex-1 py-2 transition-colors ${
                active ? "text-accent-strong" : "text-muted-foreground"
              }`}
            >
              <span
                className={`relative flex items-center justify-center rounded-lg px-3 py-0.5 transition-colors ${active ? "bg-accent" : ""}`}
              >
                <Icon className="h-5 w-5" />
                {href === "/inbox" && reviewCount > 0 && (
                  <span className="absolute -top-1 right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold text-primary-foreground">
                    {reviewCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium">{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
