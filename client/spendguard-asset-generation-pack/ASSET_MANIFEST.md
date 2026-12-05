# SpendGuard AI Asset Manifest

Update this file as assets are generated and integrated. Do not mark an item complete based only on file creation.

Superseded (2026-12-05): all hand-built "Nested Boundary" SVG marks were replaced with the real,
pre-generated logo assets the user supplied directly in `client/public/new_logos/` (black-ink
lockup, white/orange lockup, orange symbol-only mark, and a full favicon/app-icon set). The SVGs
and the code-generated `app/icon.tsx`/`app/apple-icon.tsx` routes were deleted once nothing
referenced them.

| Asset | Actual path | Format / size | Status | Notes |
|---|---|---|---|---|
| Primary lockup (light surfaces) | `client/public/brand/logo-dark.png` | PNG 2752×1536 | Integrated | Black-ink lockup; used in `Navbar.tsx`, light-mode branch of `login`/`register` pages |
| Primary lockup (dark surfaces) | `client/public/brand/logo-white.png` | PNG 2752×1536 | Integrated | White/orange lockup; used in `Footer.tsx` (fixed dark background) and the dark-mode branch of `login`/`register` pages |
| Standalone symbol | `client/public/brand/logo-symbol.png` | PNG 2048×2048 | Integrated | Used as the small Sidebar brand mark (`Sidebar.tsx`); orange-on-transparent, so no light/dark variant needed |
| Favicon | `client/public/favicon.ico` | ICO (16/32px) | Integrated | Real file from the user's asset pack; referenced via `layout.tsx` metadata.icons |
| Favicon 16/32px | `client/public/favicon-{16x16,32x32}.png` | PNG | Integrated | Referenced via `layout.tsx` metadata.icons |
| Apple touch icon | `client/public/apple-touch-icon.png` | PNG 180×180 | Integrated | Referenced via `layout.tsx` metadata.icons |
| App icon 192/512 (PWA) | `client/public/android-chrome-{192x192,512x512}.png` | PNG | Integrated | Referenced via `layout.tsx` metadata.icons; still no PWA manifest, so not actually installable yet |
| Open Graph image | `client/app/opengraph-image.tsx` | Code-generated PNG 1200×630 | Integrated | Now embeds `logo-dark.png` instead of the deleted hand-drawn mark |
| Social card (platform variant) | — | — | Deferred | The one OG image covers current beta needs; no separate variant requested |
| Request routing | `assets/illustrations/request-routing.svg` | SVG preferred | Deferred | No current page has a genuine need identified yet |
| Client attribution | `assets/illustrations/client-attribution.svg` | SVG preferred | Deferred | No current page has a genuine need identified yet |
| Budget guardrail | `assets/illustrations/budget-guardrail.svg` | SVG preferred | Deferred | No current page has a genuine need identified yet |
| Provider breakdown | `assets/illustrations/provider-breakdown.svg` | SVG preferred | Deferred | No current page has a genuine need identified yet |

**Light/dark pairing note**: the two supplied lockups are named `LogoDark`/`LogoFull_White` after
their own ink color, not the page mode they belong on. Both have a fully transparent canvas
(confirmed by alpha-channel sampling) — `LogoDark.png` is solid black ink (needs a light background
to be visible) and `LogoFull_White.png` is white/orange ink (needs a dark background). They were
assigned by surface color, not by literal name-matching, since the reverse pairing would render an
invisible logo.

## Status definitions
- Planned: specified but not created.
- Generated: file created, not yet visually approved.
- Approved: concept/design reviewed.
- Integrated: referenced by the application.
- Verified: visually inspected in the actual app and relevant checks pass.
- Deferred: intentionally not required for current beta.

## Notes
- Adapt paths to existing repository conventions after inspection.
- Do not generate unused illustrations just to fill the manifest.
- Preserve previous assets until all references are migrated and validated.
