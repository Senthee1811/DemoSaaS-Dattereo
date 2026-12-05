# Asset Implementation Report

Per `client/spendguard-asset-generation-pack/prompts/CODEX_ASSET_EXECUTION_PROMPT.md` Step 7
(handoff). Covers the brand/logo/favicon/OG asset work across this engagement. Extends
`docs/design/ASSET_AUDIT.md` (the concept comparison) and `docs/design/BRAND_ASSET_GUIDELINES.md`
(usage rules) rather than repeating them.

## Initial Git state

Clean working tree on `main`, HEAD at the previously-merged `docs/beta-readiness-reaudit-20261204`
PR, tracking `origin/main`, before any of this engagement's edits. Recorded in
`docs/design/FINAL_UI_UX_AUDIT.md` §1.

## Existing assets inspected before any change

`client/public/logo.jpeg` (2752×1536 JPEG), `client/public/logo-wordmark.png` (2063×644 PNG),
`client/app/icon.jpeg` (same raster as `logo.jpeg`, reused as the favicon source) — all raster-
only, no SVG source. Confirmed via repo-wide grep that `logo-wordmark.png` had exactly one
reference (`Navbar.tsx`) and the others had zero, before any deletion.

## Concepts created

Two separate concept rounds, because a brand specification pack arrived mid-engagement with an
explicit rule the first round's winning concept violated:

1. **Round 1** (session start): three concepts — Flow Gate, Shield Ledger, Orbit Node. Shield
   Ledger was selected and built out fully (symbol/wordmark/combined/mono, light/dark, favicon,
   Apple icon, OG image) and integrated into `Navbar.tsx` and `Sidebar.tsx`.
2. **Round 2** (after inspecting `spendguard-asset-generation-pack/brand/BRAND_GUIDELINES.md` and
   `prompts/LOGO_PROMPTS.md`, which explicitly rule out shield/padlock/robot/circuit marks): three
   new concepts — Nested Boundary, Routed Fork, Measured Notch — scored against the pack's own
   seven criteria. **Nested Boundary** won (two concentric rounded squares; outer Ink-outlined
   boundary, inner solid-orange square — "a request admitted within a limit"). Full scoring table
   in `docs/design/ASSET_AUDIT.md` §3.

## Selected concept and rationale

Nested Boundary: most literal honest expression of the product (admit a request within a budget
boundary) without a security-certification metaphor the product doesn't make; best small-size
legibility of the six concepts evaluated across both rounds (flat fills stay distinct at 16px,
where the discarded concepts blur together or need a label to read correctly).

## Files added or modified

**Added**: `client/public/brand/{logo-symbol,logo-symbol-mono,logo-wordmark,logo-wordmark-dark,
logo-combined,logo-combined-dark}.svg`, `client/app/{icon,apple-icon,opengraph-image}.tsx`
(Next.js file-convention routes generating PNGs from the same inline geometry — no raster image
tool needed, no separate exported-size files to keep in sync).

**Modified**: `Navbar.tsx` (raster wordmark → `logo-combined.svg`), `Sidebar.tsx` and `Footer.tsx`
(both previously used a raw Lucide `ShieldCheck` icon as an ad-hoc brand mark — found in a full
repo sweep, not just the two sites fixed first — now render the same nested-boundary shape as a
plain white square inside the existing orange badge, so one symbol is shared everywhere the brand
appears).

**Removed** (zero references confirmed first): `client/public/logo.jpeg`,
`client/public/logo-wordmark.png`, `client/app/icon.jpeg`, and five unused Next.js starter
placeholder SVGs (`file`, `globe`, `next`, `vercel`, `window`).

## Metadata integration

`client/app/layout.tsx` gained `metadataBase` (resolves OG/Twitter image URLs correctly; previously
missing, which `next build` flagged as a warning). Favicon/Apple-icon/OG image use Next.js's native
file-convention discovery — no manual `<link rel="icon">` tags or `metadata.openGraph.images`
wiring was added or needed.

## Validation performed

- Production build (`npm run build`): `/icon`, `/apple-icon`, `/opengraph-image` routes compile and
  are listed as static routes — confirms the inline-SVG-in-`ImageResponse` approach renders
  without error (Satori, which backs `next/og`, supports embedded `<svg>` elements).
- Lint (`npm run lint`): clean after each round of changes.
- Full test suite (`npx vitest run`, 38 files / 239 tests): passing after each round, including
  `lib/radius-tokens.test.ts`, a repo-wide guard against arbitrary `rounded-[Npx]` classes — this
  caught one real mistake (the Sidebar edit's `rounded-[3px]`), fixed to the shared `rounded-control`
  token.
- **Not performed**: no browser rendering/visual screenshot check (no browser tool available this
  session) — the favicon/OG image's actual pixel output has not been visually confirmed, only that
  the build pipeline produces the routes without error.

## Deferred

- 192/512px PWA app icons — no PWA manifest exists in this repo; deferred, not fabricated.
- A separate "social card" platform variant — the one OG image covers current needs.
- The four supporting illustrations listed in the asset pack's manifest (request-routing, client-
  attribution, budget-guardrail, provider-breakdown) — no current page was found to have a genuine
  unmet need for them; the pack's own rule ("do not generate unused illustrations just to fill the
  manifest") was followed.

## Remaining blockers

None for the brand/asset system itself. `client/spendguard-asset-generation-pack/ASSET_MANIFEST.md`
has been updated to reflect real paths and statuses (Integrated/Generated/Deferred), not the
original "Planned" placeholders.
