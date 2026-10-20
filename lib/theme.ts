/**
 * Appearance system.
 *
 * Two independent axes, both applied to <html>:
 *   - mode: light | dark   -> `class="dark"`, owned by next-themes
 *   - skin: which palette  -> `data-skin="..."`, owned by SkinProvider
 *
 * Every skin defines the same token contract for both modes in globals.css,
 * so a skin is a stylesheet block rather than a code path. Adding one means
 * adding an entry here and a matching pair of blocks in globals.css.
 */

export const SKIN_COOKIE = "HASER_SKIN";
export const SKIN_STORAGE_KEY = "haser-skin";

export const SKINS = [
  {
    id: "wise",
    /** Lime on ink. Warm, high-contrast, reads as a money app. */
    swatch: ["#9fe870", "#163300", "#e8ebe6"],
    surface: { light: "#f2f4ef", dark: "#0c0d0a" },
  },
  {
    id: "teal",
    /** Same structure as wise, cooler and more conservative. */
    swatch: ["#0d7d6b", "#0c1f1b", "#e6f2ef"],
    surface: { light: "#f1f6f4", dark: "#071210" },
  },
  {
    id: "glass",
    /**
     * Frosted translucent surfaces over a colour-washed canvas. A web
     * approximation of Apple's glass materials, not the real thing: Apple
     * documents Liquid Glass for Apple platforms and ships no web CSS for it.
     */
    swatch: ["#0b63ce", "#0b0f17", "#dbe6f6"],
    surface: { light: "#eef2f8", dark: "#0b0f17" },
  },
  {
    id: "ember",
    /** Warm off-white, pure white cards, vivid orange identity. */
    swatch: ["#d9430c", "#141311", "#f0eee9"],
    surface: { light: "#f6f5f2", dark: "#121110" },
  },
  {
    id: "linear",
    /** Near-black canvas, charcoal panels, one lavender accent. */
    swatch: ["#5e6ad2", "#010102", "#23252a"],
    surface: { light: "#fbfbfb", dark: "#010102" },
  },
  {
    id: "stripe",
    /** Navy ink, electric indigo, atmospheric wash. */
    swatch: ["#533afd", "#0d253d", "#f6f9fc"],
    surface: { light: "#f6f9fc", dark: "#0a1222" },
  },
  {
    id: "classic",
    /** The original Haser palette, kept so people can switch back. */
    swatch: ["#4f46e5", "#0b0f19", "#eef0f4"],
    surface: { light: "#f5f6f8", dark: "#000000" },
  },
  {
    id: "contrast",
    /** Maximum contrast, no tinted surfaces. An accessibility choice. */
    swatch: ["#0033cc", "#000000", "#ffffff"],
    surface: { light: "#ffffff", dark: "#000000" },
  },
] as const;

export type Skin = (typeof SKINS)[number]["id"];

/** Page background per mode, used for the theme-color meta tag. */
export function skinSurface(skin: Skin): { light: string; dark: string } {
  return (SKINS.find((s) => s.id === skin) ?? SKINS[0]).surface;
}

/**
 * Classic is the default on purpose: it is the palette that shipped before
 * the redesign, so an existing user who never opens Settings sees the colours
 * they already know. Switch this to "wise" to make the redesign the default
 * once the other pages have been checked.
 */
export const DEFAULT_SKIN: Skin = "classic";

const SKIN_IDS: readonly string[] = SKINS.map((s) => s.id);

export function isSkin(value: unknown): value is Skin {
  return typeof value === "string" && SKIN_IDS.includes(value);
}

export function resolveSkin(value: unknown): Skin {
  return isSkin(value) ? value : DEFAULT_SKIN;
}
