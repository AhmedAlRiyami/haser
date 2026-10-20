"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts a figure up to its value when it first comes into view.
 *
 * Two things keep this honest rather than decorative:
 *
 * - The final value is what renders on the server and on the first paint, so
 *   the number is correct before any JavaScript runs and correct for anyone
 *   who never gets it. The count-up is an enhancement on top.
 * - Under prefers-reduced-motion it does not animate at all.
 *
 * Figures are formatted through Intl so grouping and decimals follow the
 * page's locale, and the caller is expected to set tabular figures so the
 * width does not jitter as digits change.
 */
export function AnimatedNumber({
  value,
  locale,
  minimumFractionDigits = 0,
  maximumFractionDigits = 0,
  durationMs = 900,
  className,
}: {
  value: number;
  locale?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  durationMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }

    let frame = 0;
    let cancelled = false;

    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, (now - start) / durationMs);
        // Ease out: fast first, settling at the end, so the figure arrives
        // rather than stopping dead.
        const eased = 1 - Math.pow(1 - t, 3);
        setShown(value * eased);
        if (t < 1) frame = requestAnimationFrame(tick);
        else setShown(value);
      };
      frame = requestAnimationFrame(tick);
    };

    // Only count once the figure is actually on screen, so numbers below the
    // fold animate when reached instead of finishing unseen.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(0);
            run();
            observer.disconnect();
          }
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [value, durationMs]);

  return (
    <span ref={ref} className={className}>
      {shown.toLocaleString(locale, {
        minimumFractionDigits,
        maximumFractionDigits,
      })}
    </span>
  );
}
