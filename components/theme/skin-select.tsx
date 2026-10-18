"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Palette } from "lucide-react";
import { SKINS, type Skin } from "@/lib/theme";
import { useSkin } from "@/components/theme/skin-provider";
import { cn } from "@/lib/utils";

/**
 * Compact theme switcher for app chrome. Deliberately a native <select>:
 * it is keyboard and screen-reader correct with no extra code, and on
 * phones it opens the platform picker instead of a cramped popover.
 * The rich previewing version lives in Settings > Appearance.
 */
export function SkinSelect({ className }: { className?: string }) {
  const t = useTranslations("appearance");
  const { skin, setSkin } = useSkin();
  const id = useId();

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <label htmlFor={id} className="sr-only">
        {t("theme")}
      </label>
      <Palette
        className="pointer-events-none absolute start-2.5 h-4 w-4 text-muted-foreground"
        aria-hidden
      />
      <select
        id={id}
        value={skin}
        onChange={(e) => setSkin(e.target.value as Skin)}
        className={cn(
          "h-9 cursor-pointer appearance-none rounded-lg border border-border bg-card",
          "ps-8 pe-3 text-xs font-medium text-muted-foreground",
          "transition-colors hover:bg-secondary hover:text-foreground",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        )}
      >
        {SKINS.map(({ id: skinId }) => (
          <option key={skinId} value={skinId}>
            {t(`skins.${skinId}.name`)}
          </option>
        ))}
      </select>
    </div>
  );
}
