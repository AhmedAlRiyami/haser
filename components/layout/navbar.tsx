"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { LayoutDashboard, List, PieChart, Download, Settings, LogOut, Tag } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const NAV = [
  { href: "/dashboard", label: "Dashboard", mobileLabel: "Home", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", mobileLabel: "Txns", icon: List },
  { href: "/budgets", label: "Budgets", mobileLabel: "Budgets", icon: PieChart },
  { href: "/categories", label: "Categories", mobileLabel: "Tags", icon: Tag },
  { href: "/export", label: "Export", mobileLabel: "Export", icon: Download },
  { href: "/settings", label: "Settings", mobileLabel: "Settings", icon: Settings },
];

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg gradient-brand text-white text-sm font-bold shadow-glow">
        ح
      </span>
      <span className="font-semibold text-foreground text-base tracking-tight">Haser</span>
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <>
      {/* Desktop top navbar */}
      <header className="hidden md:flex items-center justify-between px-6 h-16 border-b border-border bg-card/70 backdrop-blur-xl sticky top-0 z-40">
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
                      ? "text-primary bg-accent"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </header>

      {/* Mobile slim top bar */}
      <header className="md:hidden flex items-center justify-between px-4 h-14 border-b border-border bg-card/70 backdrop-blur-xl sticky top-0 z-40">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={logout}
            aria-label="Sign out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around h-16 border-t border-border bg-card/85 backdrop-blur-xl" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {NAV.map(({ href, mobileLabel, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 flex-1 py-2 transition-colors ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <span className={`flex items-center justify-center rounded-lg px-3 py-0.5 transition-colors ${active ? "bg-accent" : ""}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-[10px] font-medium">{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
