# Asset Audit — SpendGuard AI Asset Generation Pack

Per `client/spendguard-asset-generation-pack/prompts/CODEX_ASSET_EXECUTION_PROMPT.md` Step 1.
Extends `docs/design/FINAL_UI_UX_AUDIT.md` (2026-12-04) and `docs/design/BRAND_ASSET_GUIDELINES.md`
rather than duplicating them.

## 1. Pack inspection

`client/spendguard-asset-generation-pack/` exists, with `README.md`, `ASSET_MANIFEST.md`,
`brand/BRAND_GUIDELINES.md`, `prompts/{LOGO_PROMPTS,ASSET_GENERATION,CODEX_ASSET_EXECUTION_PROMPT}.md`,
and four empty `assets/*/` directories (each containing only a `.gitkeep`). **Nothing has been
generated yet** — every row in `ASSET_MANIFEST.md` is still "Planned." This is a specification-only
pack, confirmed by inspection rather than assumed.

The pack's own palette (`#F97316`/`#EA580C`/`#FFF0E5`/`#FFF7F0` orange, `#17191C`/`#FFFFFF`/
`#F2F2F3`/`#FAFAFB`/`#777B86`/`#979799`/`#A3A6AF`/`#ECECEC` neutrals) matches exactly what was
already migrated repo-wide in the prior session (`DESIGN.md` §0/§2) — no conflict there.

## 2. A real conflict: the existing logo violates this pack's explicit rule

In the prior session (before this pack was provided), a logo was built and integrated — a shield
outline with a check-mark inside, at `client/public/brand/logo-symbol.svg` and friends, referenced
by `client/components/marketing/Navbar.tsx` and generating the current favicon/OG image.

`prompts/LOGO_PROMPTS.md` Concept A says explicitly: **"Avoid a literal padlock or generic
shield."** `brand/BRAND_GUIDELINES.md` §5 says: **"Avoid generic shield + brain, robot, sparkle, or
circuit clichés,"** and: **"must not imply a security certification or guarantee that the product
does not provide."** The shipped symbol is exactly the thing both documents say not to do.

This is flagged rather than silently fixed, because `prompts/CODEX_ASSET_EXECUTION_PROMPT.md` rule
8 and `prompts/LOGO_PROMPTS.md`'s own selection process both require **stopping for human approval
before replacing the production logo** — which applies here in reverse too: the current logo
needs replacing to comply with this pack, but that replacement itself needs approval before it
goes live again, the same as any other logo change would.

## 3. Three new concepts, per `LOGO_PROMPTS.md`'s own three directions

Built fresh, none a shield/padlock/brain/robot/sparkle/circuit, scored 1–5 per the pack's own
selection criteria (memorability, distinctiveness, relevance, small-size legibility, monochrome
performance, SVG reproducibility, B2B suitability):

| Concept | Description | Mem. | Distinct. | Relevance | Small-size | Mono | SVG | B2B fit | Total |
|---|---|---|---|---|---|---|---|---|---|
| **A — Nested Boundary** *(recommended)* | Two concentric, slightly offset rounded-square outlines (an outer "ceiling" boundary and an inner "admitted request" shape), the inner one filled solid orange — reads as "a request contained within a limit" without a padlock or shield | 4 | 4 | 5 | 5 | 5 | 5 | 5 | 33 |
| B — Routed Fork | A single incoming stroke splitting into three short diverging strokes of decreasing length, suggesting one request attributed across several client/project paths | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 29 |
| C — Measured Notch | A vertical bar with a small notch cut at a fixed height (a "threshold mark"), plus a short horizontal tick at the notch — suggesting a measured, fixed ceiling | 3 | 3 | 4 | 3 | 4 | 5 | 4 | 26 |

**Why A wins**: it is the most literal, honest expression of what SpendGuard actually does — admit
a request within a boundary — without reaching for a security metaphor (shield) the product
doesn't certify, or a network metaphor (routed-nodes) the brand guidelines separately warn is
"generic." It also degrades best at 16px: two concentric rounded squares stay legible as flat fills
long after a three-stroke fork or a notched bar would blur together.

**Why B and C were not selected**: B is solid but reads closer to a generic "flow/connector" mark,
closer to the "connected-nodes" cliché the guidelines ask to avoid in spirit even though not named
outright; C's notch is the least legible of the three at 16px favicon size and the hardest to read
as "financial" without a label next to it.

### Concept A, as SVG (not yet integrated anywhere — concept sheet only)

```html
<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="3" y="3" width="26" height="26" rx="7" stroke="#17191C" stroke-width="1.6"/>
  <rect x="10" y="10" width="12" height="12" rx="3.5" fill="#F97316"/>
</svg>
```

Monochrome (`currentColor`): both shapes set to `currentColor`, inner shape at reduced opacity
instead of a second color, so it still reads correctly in a single ink color.

## 4. Decision needed before any further asset or page work

Per the pack's own rule ("do not replace the current logo until the new direction is approved"),
**no replacement has been made.** The shield logo is still live in `Navbar.tsx` and still generates
the favicon/OG image. This needs an explicit decision: approve Concept A (or request changes/another
direction) before it's built out as the full variant set (wordmark lockup, light/dark/mono, favicon,
OG image) and swapped in, superseding yesterday's shield-based set.

## 5. Everything else the pack's Step 1 asks for

- **Existing asset paths/references**: unchanged since `docs/design/BRAND_ASSET_GUIDELINES.md`
  (2026-12-04) — the only logo reference left in code is `Navbar.tsx`'s import of
  `/brand/logo-combined.svg`; `icon.tsx`/`apple-icon.tsx`/`opengraph-image.tsx` generate from the
  same shield geometry inline, not from a shared file (so updating the symbol means editing four
  places, not one — noted for the integration step, not yet done).
  - `Sidebar.tsx`'s authenticated-app brand header still uses a raw Lucide `ShieldCheck` icon
    (pre-dates both the shield SVG and this pack) — also needs to be swapped to Concept A for the
    whole product to share one symbol, which is the acceptance criterion in both this mandate and
    the pack's own integration checks.
- **Metadata/manifest**: no app manifest (PWA) file exists in `client/public` or `client/app` —
  confirmed by its absence; the 192/512px "App icon" rows in `ASSET_MANIFEST.md` are marked
  "Planned... if used" and there is no current PWA usage to integrate them against.
