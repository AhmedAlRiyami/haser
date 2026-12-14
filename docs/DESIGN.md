# Haser design system

Haser has two independent appearance axes, both set on `<html>`:

| Axis | Attribute         | Owner          | Values                                        |
| ---- | ----------------- | -------------- | --------------------------------------------- |
| Mode | `class="dark"`    | `next-themes`  | light, dark, system                           |
| Skin | `data-skin="..."` | `SkinProvider` | wise, teal, linear, stripe, classic, contrast |

The default skin is `glass`, set in `lib/theme.ts`, and the default locale is
Arabic, set in `i18n/request.ts`. Classic held the default while the
redesigned pages were being checked and remains available to anyone who
prefers it.

Every skin defines the same token contract for **both** modes, so a skin is a
stylesheet block rather than a code path. Six skins times two modes is twelve
blocks in `app/globals.css`, and nothing else in the app branches on either.

## Adding a skin

1. Add an entry to `SKINS` in `lib/theme.ts`.
2. Add `[data-skin="x"]` and `[data-skin="x"].dark` blocks to `app/globals.css`,
   filling the full contract.
3. Add `appearance.skins.x.{name,description}` to `messages/en.json` and
   `messages/ar.json`, and a `surface` pair in `lib/theme.ts` for the
   `theme-color` meta tag.
4. Run the contrast audit (below) before shipping.

The selectors match any element, not just `<html>`, which is what lets the
settings page render a live preview of each skin inside the current page.

## Token contract

Colour pairs, each named so the foreground and background are chosen together:
`background/foreground`, `card/card-foreground`, `popover/popover-foreground`,
`primary/primary-foreground`, `secondary/secondary-foreground`,
`accent/accent-foreground`, `destructive/destructive-foreground`,
`success/success-foreground`, plus `muted`, `muted-foreground`, `border`,
`input`, `ring`, `warning`, and `chart-1` through `chart-5`.

`--accent-strong` is the brand colour at a value safe to put **on** a surface as
text or an icon. For most skins that is just the primary. For `wise` it cannot
be: lime is a background colour and lime on white is 1.47:1. Use
`text-accent-strong` for accent-coloured text and icons; use `bg-primary
text-primary-foreground` for filled controls. Never `text-primary`.

Non-colour tokens: `--radius`, `--shadow-sm|md|lg|glow`, `--gradient-brand`,
`--gradient-surface`, `--page-wash`, and the display type set
`--display-family|weight|tracking|leading`, consumed by the `.font-display`
utility.

## One language, many palettes

Skins differ in **colour**. They share a structure, so the app reads as one
product reskinned rather than eight different products:

- radius sits in a narrow band, 0.875rem to 1rem
- display weight sits between 500 and 800
- display leading is ~1.0 to 1.04
- elevation uses the same soft, tinted shadow scale

`classic` is the documented exception on all four counts, because its job is
to reproduce the design that shipped before this redesign, serif and all.

Font family never varies, again except for `classic`.

## Motion

Two moments, both CSS, both behind `prefers-reduced-motion`:

- **Entrance.** `.enter` and `.reveal` blur-fade content up, staggered by
  `--enter-step`. Scroll reveals use scroll-driven animations where supported
  and simply render where not.
- **Theme change.** Swaps go through `swapTheme()`, which runs the change
  inside a view transition. Given an origin, the incoming theme is wiped in as
  a circle growing from the control you pressed; without one it crossfades.
  Per-property transitions are cut for the frame the swap lands in, otherwise
  each colour eases separately and the change reads as a smear.

  `setTheme` from next-themes is React state, so callers wrap it in
  `flushSync` inside the transition callback. Without that the browser
  snapshots before the class lands and nothing appears to change.

## Rules

- Headings use `.font-display`, never a hardcoded family or weight.
- Money and figures use `.tabular`, so digits do not reflow as values change.
- No hardcoded hex or Tailwind palette colours in components. The admin area's
  amber is the one deliberate exception; it marks admin as a different place.
- All motion is CSS (`.enter`, `.reveal` in `globals.css`) and sits behind
  `prefers-reduced-motion`. The marketing page ships no animation JavaScript.
- Fonts that only some skins or locales use are declared with `preload: false`.
  `next/font` preloads every declared face otherwise, including ones nothing on
  the page renders.

## Contrast audit

`scripts/check-contrast.py` parses the skin blocks out of `globals.css` and
checks every foreground/background pair in all twelve combinations.

```bash
python3 scripts/check-contrast.py
```

All five new skins pass. `classic` reports four pre-existing failures, which are
left alone on purpose: it exists to reproduce the old design exactly, so its
palette is not edited. Those four are tracked rather than fixed.

## Sources

The palettes are interpretations of published design languages, taken from the
`design-md` library: Wise (`wise`), Linear (`linear`), Stripe (`stripe`).
`teal` and `contrast` are original, and `classic` is Haser's own previous
palette.
