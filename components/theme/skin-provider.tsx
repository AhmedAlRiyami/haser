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
  children,
}: {
  initialSkin: Skin;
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

  // The cookie is the source of truth for SSR. localStorage only exists to
  // recover the choice if the cookie is dropped (cleared site data, new
  // session on a shared browser), so a mismatch resolves in the cookie's
  // favour on the server and is reconciled here on mount.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SKIN_STORAGE_KEY);
      if (stored && stored !== skin) {
        const next = resolveSkin(stored);
        if (next !== skin) applySkin(next);
      }
    } catch {
      // Private mode or blocked storage. The cookie value already applied.
    }
    // Intentionally mount-only: later changes go through setSkin.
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
