"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Download } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * The iPhone Shortcut setup instructions — install the shortcut with the API
 * key, then add the SMS automation. Shared between Settings → API Key and the
 * onboarding flow so the two never drift apart.
 */
export function ShortcutSetupGuide({
  keyLocation = "above",
}: {
  /** Where the reader finds their API key relative to this guide. */
  keyLocation?: "above" | "previous-step";
}) {
  const t = useTranslations("shortcut");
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

  return (
    <div className="space-y-6 text-sm text-muted-foreground">
      {/* Step 1: install the shortcut */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-foreground">{t("step1Title")}</h3>
        <ol className="space-y-2 list-decimal list-inside">
          <li>
            {t.rich("copyKey", {
              b: (chunks) => <strong className="text-foreground">{chunks}</strong>,
              location: keyLocation === "above" ? t("keyAbove") : t("keyPrevious"),
            })}
          </li>
          <li>
            {t.rich("downloadTap", {
              b: (chunks) => <strong className="text-foreground">{chunks}</strong>,
            })}
            <div className="mt-2">
              <a
                href="https://www.icloud.com/shortcuts/fc71ab6de0a94696a67201d5a2c1170c"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-2 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" /> {t("getShortcut")}
              </a>
            </div>
          </li>
          <li>
            {t.rich("openApp", {
              b: (chunks) => <strong className="text-foreground">{chunks}</strong>,
            })}
          </li>
          <li>
            {t.rich("findText", {
              b: (chunks) => <strong className="text-foreground">{chunks}</strong>,
              c: (chunks) => (
                <code className="text-foreground bg-background border border-border px-1 rounded text-xs">
                  {chunks}
                </code>
              ),
            })}
          </li>
        </ol>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <figure className="space-y-1.5">
            <Image
              src="/shortcut-setup/shortcut-library.jpeg"
              alt={t("altLibrary")}
              width={1206}
              height={2622}
              className="rounded-xl border border-border w-full h-auto"
            />
            <figcaption className="text-xs text-center">{t("shortcutInLibrary")}</figcaption>
          </figure>
          <figure className="space-y-1.5">
            <Image
              src="/shortcut-setup/shortcut-api-key.png"
              alt={t("altApiKey")}
              width={1206}
              height={2622}
              className="rounded-xl border border-border w-full h-auto"
            />
            <figcaption className="text-xs text-center">{t("pasteKey")}</figcaption>
          </figure>
        </div>
      </div>

      {/* Step 2: set up the automation */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-foreground">{t("step2Title")}</h3>
        <p>
          {t("step2Body")}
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
    </div>
  );
}
