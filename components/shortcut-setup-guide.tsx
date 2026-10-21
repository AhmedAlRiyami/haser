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
        <h3 className="text-sm font-medium text-foreground">1. Install the shortcut</h3>
        <ol className="space-y-2 list-decimal list-inside">
          <li>
            Copy your <strong className="text-foreground">API key</strong>{" "}
            {keyLocation === "above" ? "above" : "from the previous step"}
          </li>
          <li>
            Download the shortcut, then tap <strong className="text-foreground">{t("addShortcut")}</strong>
            <div className="mt-2">
              <a
                href="https://www.icloud.com/shortcuts/fc71ab6de0a94696a67201d5a2c1170c"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-2 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" /> Get the Haser Transaction shortcut
              </a>
            </div>
          </li>
          <li>
            Open the <strong className="text-foreground">Shortcuts</strong> app. You&apos;ll find{" "}
            <strong className="text-foreground">Haser Transaction</strong> in your library. Open it.
          </li>
          <li>
            Find the <strong className="text-foreground">Text</strong> box that says{" "}
            <code className="text-foreground bg-background border border-border px-1 rounded text-xs">API_key</code>{" "}
            . Delete it and paste your key there
          </li>
        </ol>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <figure className="space-y-1.5">
            <Image
              src="/shortcut-setup/shortcut-library.jpeg"
              alt="The Haser Transaction shortcut in the Shortcuts app library"
              width={1206}
              height={2622}
              className="rounded-xl border border-border w-full h-auto"
            />
            <figcaption className="text-xs text-center">{t("shortcutInLibrary")}</figcaption>
          </figure>
          <figure className="space-y-1.5">
            <Image
              src="/shortcut-setup/shortcut-api-key.png"
              alt="The Text action inside the shortcut where the API key goes"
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
        <h3 className="text-sm font-medium text-foreground">2. Set up the Automation</h3>
        <p>
          Create an automation that runs the shortcut whenever a bank message arrives, so transactions are
          captured without opening anything. This short video shows the whole setup:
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
