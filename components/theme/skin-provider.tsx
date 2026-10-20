"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_SKIN,
  SKIN_COOKIE,
  SKIN_STORAGE_KEY,
  resolveSkin,
  type Skin,
} from "@/lib/theme";

type SkinContextValue = {
  skin: Skin;
  setSkin: (next: Skin) => void;
};

const SkinContext = createContext<SkinContextValue | null>(null);

/**
 * Suppresses colour transitions for one frame while every token on the page
 * swaps at once. Without it, each property eases independently and the switch
 * reads as a smear rather than a cut.
 */
function withoutTransitions(apply: () => void) {
  const root = document.documentElement;
  root.setAttribute("data-skin-switching", "");
  apply();
  // Force a style flush so the attribute lands before transitions resume.
  void window.getComputedStyle(root).getPropertyValue("--primary");
  window.requestAnimationFrame(() => {
    root.removeAttribute("data-skin-switching");
  });
}

export function SkinProvider({
  initialSkin,
  hadCookie,
  children,
}: {
  initialSkin: Skin;
  /**
   * Whether the request actually carried a skin cookie, as opposed to
   * `initialSkin` being the default. Only the server can tell these apart,
   * and the distinction decides who wins a disagreement on mount.
   */
  hadCookie: boolean;
  children: React.ReactNode;
}) {
  const [skin, setSkinState] = useState<Skin>(initialSkin);

  const applySkin = useCallback((next: Skin) => {
    withoutTransitions(() => {
      document.documentElement.dataset.skin = next;
    });
    setSkinState(next);

    document.cookie = [
      `${SKIN_COOKIE}=${next}`,
      "path=/",
      `max-age=${60 * 60 * 24 * 365}`,
      "samesite=lax",
    ].join("; ");

    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, next);
    } catch {
      // Non-fatal: the cookie still carries the choice.
    }
  }, []);

  // The cookie is the source of truth: it is what the server rendered from,
  // so letting anything else win on mount means repainting the page for no
  // reason. localStorage exists only to recover the choice when the cookie
  // is gone (cleared site data, or the year-long max-age finally lapsing).
  //
  // Both situations look the same from the client, since in each the two
  // values disagree. `hadCookie` separates them:
  //
  //   cookie present -> it wins, and localStorage is re-synced to it so it
  //                     can still act as the backup later
  //   cookie absent  -> nothing authoritative was sent, so restore the last
  //                     known choice from localStorage
  //
  // Choosing a skin writes both together, so in ordinary use neither branch
  // has anything to do.
  useEffect(() => {
    try {
      if (hadCookie) {
        if (window.localStorage.getItem(SKIN_STORAGE_KEY) !== skin) {
          window.localStorage.setItem(SKIN_STORAGE_KEY, skin);
        }
        return;
      }

      const stored = window.localStorage.getItem(SKIN_STORAGE_KEY);
      if (!stored) return;
      const next = resolveSkin(stored);
      if (next !== skin) applySkin(next);
    } catch {
      // Private mode or blocked storage. The server's value already applied.
    }
    // Mount-only: every later change goes through setSkin, which writes both.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(
    () => ({ skin, setSkin: applySkin }),
    [skin, applySkin],
  );

  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>;
}

export function useSkin(): SkinContextValue {
  const ctx = useContext(SkinContext);
  if (!ctx) {
    // Keeps isolated component tests and any stray usage from crashing.
    return { skin: DEFAULT_SKIN, setSkin: () => {} };
  }
  return ctx;
}
