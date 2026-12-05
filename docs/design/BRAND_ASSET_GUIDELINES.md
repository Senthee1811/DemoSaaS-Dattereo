# SpendGuard AI — Brand Asset Guidelines

Companion to `DESIGN.md`/`MASTER.md` (design system tokens) and `docs/design/FINAL_UI_UX_AUDIT.md`
(the audit that identified the gap this document closes). Covers the logo system and the
generated favicon/social-image assets only.

## 1. Logo concepts explored (revised 2026-12-05)

The original 2026-12-04 pass picked "Shield Ledger" (a shield outline with a check-mark inside).
That choice was **replaced the next day**: `client/spendguard-asset-generation-pack/brand/
BRAND_GUIDELINES.md` and `prompts/LOGO_PROMPTS.md` — a brand specification pack provided after
that first pass — explicitly rule out shield/padlock/robot/circuit marks and warn against implying
a security certification the product doesn't make. The shield was exactly that. Full detail and
scoring is in `docs/design/ASSET_AUDIT.md` §3; summarized here:

| Concept | Idea | Why not chosen |
|---|---|---|
| **A — Nested Boundary** *(chosen)*: two concentric rounded squares — an Ink-outlined outer boundary and a solid-orange inner square — reading as "a request admitted within a limit" | — | **Chosen** |
| B — Routed Fork: one incoming stroke splitting into three diverging strokes of decreasing length | Reads closer to a generic "flow/connector" mark, close in spirit to the "connected-nodes" cliché the brand pack warns against | Not chosen |
| C — Measured Notch: a vertical bar with a notch cut at a fixed height plus a tick mark | Least legible of the three at 16px favicon size; needs a label nearby to read as "financial" | Not chosen |

**Why A won**: it's the most literal, honest expression of what SpendGuard actually does — admit
a request within a boundary — without reaching for a security metaphor the product doesn't
certify. It also degrades best at 16px: two concentric rounded squares stay legible as flat fills
long after the other two concepts would blur together. It replaces the shield everywhere the old
symbol appeared, including the authenticated app shell (`client/components/Sidebar.tsx`'s brand
header, which now renders the same nested-boundary shape as a plain white square inside its
existing orange badge, rather than a generic Lucide `ShieldCheck` icon) — one symbol shared
everywhere the brand appears, not a second competing mark.

## 2. Asset inventory

All files under `client/public/brand/`, plus three Next.js file-convention routes that generate
PNGs from this same geometry at request time (no external image tool or raster source needed):

| File | Purpose |
|---|---|
| `logo-symbol.svg` | Standalone symbol, orange fill, light backgrounds |
| `logo-symbol-mono.svg` | Monochrome outline version (`currentColor`) — stamps, single-color print, dark UI chrome |
| `logo-wordmark.svg` | Wordmark only, light backgrounds |
| `logo-wordmark-dark.svg` | Wordmark only, dark backgrounds |
| `logo-combined.svg` | Symbol + wordmark lockup, light backgrounds — used in `components/marketing/Navbar.tsx` |
| `logo-combined-dark.svg` | Symbol + wordmark lockup, dark backgrounds |
| `client/app/icon.tsx` | Favicon (32×32 PNG), generated from the symbol geometry via `next/og`'s `ImageResponse` |
| `client/app/apple-icon.tsx` | Apple touch icon (180×180 PNG), same geometry, white background |
| `client/app/opengraph-image.tsx` | Social share image (1200×630 PNG), combined lockup + the product's actual one-line positioning |

Next.js's file-convention icons (`icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`) are picked up
automatically — no manual `<link rel="icon">` or `metadata.openGraph.images` wiring needed.

## 3. Removed

- `client/public/logo.jpeg`, `client/public/logo-wordmark.png`, `client/app/icon.jpeg` — the
  raster-only originals (1.5–2.5MB JPEGs reused at the wrong aspect ratio for an icon, no
  transparency, no vector source). Confirmed zero remaining references before deletion.
- `client/public/{file,globe,next,vercel,window}.svg` — unused Next.js starter-template
  placeholders, confirmed zero references anywhere in `client/`.

## 4. Usage rules

- **Clear space**: minimum clear space around the symbol equal to half its height on every side.
- **Minimum size**: the symbol is legible down to 16×16px (favicon size) as a single flat fill;
  don't render it smaller. The combined lockup needs at least 24px height for the wordmark text
  to stay legible.
- **Color variants**: use the light-background set (`logo-symbol.svg`, `logo-combined.svg`) on
  `canvas`/`surface`/Fog/Mist backgrounds; use the `-dark`/`-mono` set only on `.dark`-themed or
  near-black (`#17191C`) surfaces (the marketing footer, dark dialogs).
- **Don't**: recolor the symbol outside the documented orange/mono values, stretch or skew either
  SVG, add a drop shadow or glow, or place the light-background lockup on a dark surface (the
  Ink-outlined outer boundary loses contrast).
- **Typography inside the logo**: the wordmark SVGs reference `Source Serif 4` (display) and
  `JetBrains Mono` (the "AI" mark) by name with system-serif/monospace fallbacks — the same fonts
  already loaded repo-wide via `next/font` in `client/app/layout.tsx`, so no extra font request is
  introduced by the logo itself.
