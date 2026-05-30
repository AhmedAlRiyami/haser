"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { LayoutDashboard, List, PieChart, Download, Settings, LogOut } from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", mobileLabel: "Home", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", mobileLabel: "Txns", icon: List },
  { href: "/budgets", label: "Budgets", mobileLabel: "Budgets", icon: PieChart },
  { href: "/export", label: "Export", mobileLabel: "Export", icon: Download },
  { href: "/settings", label: "Settings", mobileLabel: "Settings", icon: Settings },
];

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
      <header className="hidden md:flex items-center justify-between px-6 h-14 border-b border-border bg-card sticky top-0 z-40">
        <div className="flex items-center gap-8">
          <span className="font-semibold text-foreground text-base tracking-tight">Haser</span>
          <nav className="flex items-center gap-1">
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                  pathname.startsWith(href)
                    ? "text-foreground bg-secondary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around h-16 border-t border-border bg-card" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {NAV.map(({ href, mobileLabel, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 flex-1 py-2 ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px]">{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
