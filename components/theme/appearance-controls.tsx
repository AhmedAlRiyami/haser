"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { SKINS, type Skin } from "@/lib/theme";
import { useSkin, swapTheme, originOf } from "@/components/theme/skin-provider";
import { cn } from "@/lib/utils";

const MODES = [
  { value: "light", icon: Sun, key: "light" },
  { value: "dark", icon: Moon, key: "dark" },
  { value: "system", icon: Monitor, key: "system" },
] as const;

/**
 * A miniature of the one screen people actually look at, rendered with the
 * tokens of the skin being offered. Because the skin selectors match any
 * element, setting data-skin here is enough to retheme the subtree.
 *
 * Everything inside uses semantic tokens rather than `dark:` utilities: the
 * variant keys off an ancestor .dark, which would leak the page's mode into
 * a preview showing a different one.
 */
function SkinPreview({ skin, dark }: { skin: Skin; dark: boolean }) {
  const t = useTranslations("appearance");
  const bars = [38, 64, 45, 82, 56, 71, 48];

  return (
    <div
      data-skin={skin}
      className={cn(
        "pointer-events-none select-none overflow-hidden rounded-lg bg-background p-3",
        dark && "dark",
      )}
      aria-hidden
    >
      <div className="rounded-md border border-border bg-card p-3 shadow-soft">
        <p className="text-[10px] leading-none text-muted-foreground">
          {t("previewLabel")}
        </p>
        <p className="font-display mt-1.5 text-base text-card-foreground tabular">
          1,247.500
        </p>
        <div className="mt-2.5 flex h-6 items-end gap-[3px]" role="presentation">
          {bars.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-[2px]"
              style={{
                height: `${h}%`,
                backgroundColor: i === 3 ? "var(--primary)" : "var(--chart-1)",
                opacity: i === 3 ? 1 : 0.35,
              }}
            />
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-primary px-2 py-0.5 text-[9px] font-semibold text-primary-foreground">
            OMR
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-medium text-accent-foreground">
            Food
          </span>
        </div>
      </div>
    </div>
  );
}

export function AppearanceControls() {
  const t = useTranslations("appearance");
  const { skin, setSkin } = useSkin();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // next-themes cannot know the resolved mode until it reads the client, so
  // the controls stay inert for the first paint rather than claiming a
  // selection that may be wrong.
  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="space-y-8">
      {/* Mode */}
      <fieldset>
        <legend className="text-sm font-medium text-foreground">
          {t("mode")}
        </legend>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("modeDescription")}
        </p>

        <div
          className="mt-3 inline-flex rounded-lg border border-border bg-card p-1"
          role="radiogroup"
          aria-label={t("mode")}
        >
          {MODES.map(({ value, icon: Icon, key }) => {
            const checked = mounted && theme === value;
            return (
              <label
                key={value}
                className={cn(
                  "relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors",
                  "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
                  checked
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <input
                  type="radio"
                  name="appearance-mode"
                  value={value}
                  checked={checked}
                  onChange={(e) =>
                    swapTheme(
                      () => flushSync(() => setTheme(value)),
                      originOf(e.currentTarget.closest("label")),
                    )
                  }
                  className="sr-only"
                />
                <Icon className="h-4 w-4" aria-hidden />
                {t(key)}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Skin */}
      <fieldset>
        <legend className="text-sm font-medium text-foreground">
          {t("theme")}
        </legend>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          {t("themeDescription")}
        </p>

        <div
          className="mt-4 grid gap-3 sm:grid-cols-2"
          role="radiogroup"
          aria-label={t("theme")}
        >
          {SKINS.map(({ id }) => {
            const checked = skin === id;
            return (
              <label
                key={id}
                className={cn(
                  "group relative cursor-pointer rounded-xl border bg-card p-3 transition-colors",
                  "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
                  checked
                    ? "border-primary ring-1 ring-primary"
                    : "border-border hover:border-muted-foreground/40",
                )}
              >
                <input
                  type="radio"
                  name="appearance-skin"
                  value={id}
                  checked={checked}
                  onChange={() => setSkin(id)}
                  className="sr-only"
                />

                <SkinPreview skin={id} dark={isDark} />

                <div className="mt-3 flex items-start justify-between gap-2 px-1 pb-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {t(`skins.${id}.name`)}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {t(`skins.${id}.description`)}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      checked
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border",
                    )}
                  >
                    {checked && <Check className="h-3 w-3" aria-hidden />}
                  </span>
                </div>

                {checked && <span className="sr-only">{t("active")}</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
