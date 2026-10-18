"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function SettingsTabs() {
  const pathname = usePathname();
  const tSettings = useTranslations("settings");
  const tAppearance = useTranslations("appearance");

  const tabs = [
    { href: "/settings/api", label: tSettings("apiKey") },
    { href: "/settings/appearance", label: tAppearance("title") },
  ];

  return (
    <nav
      className="mb-6 flex gap-1 border-b border-border"
      aria-label={tSettings("title")}
    >
      {tabs.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-medium transition-colors",
              active
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
