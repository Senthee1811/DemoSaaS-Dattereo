# SpendGuard AI — Design System & Implementation Guide (Dattreo Studio)
## One Shared Palette, Two Adapted Densities: Steep Analytics (Dashboard) & Steep Editorial (Marketing)
*Persistent Master Reference: See `MASTER.md` for complete token dictionary and Genjutsu theses.*

---

## 0. 2026-12-04 — Design reference override

Per the "DESIGN REFERENCE OVERRIDE — FULL APPLICATION" mandate, [steep.app](https://steep.app/) is
now the primary visual/UX reference for the **entire product**, not just the marketing site. The
marketing site's and the authenticated app's neutral palettes — previously two separate systems
("Anthropic parchment ivory/oat" for marketing, "Steep white/mist" for the dashboard) — are now
**unified** on one shared neutral set (§1–2 below), so navigating from the public site into the
app reads as one product, not two templates. Layout density still differs by purpose (spacious/
editorial for marketing, information-dense for financial dashboards/operational workflows) — only
the *palette* was unified, not the layout. Orange remains the one brand accent throughout; Steep's
own peach/sienna accent is not used anywhere in this codebase.

## 1. Core Visual Foundations

SpendGuard AI is built around a unified Dattreo brand identity, now sharing one neutral palette
across two purposeful densities:

1. **Authenticated App (Dashboard & Console)**: **Steep Editorial Analytics**  
   Pure white and light neutral canvas, refined serif display titles, minimalist sans-serif interface elements, 24px content card radii (`rounded-[24px]`), 16px input radii (`rounded-2xl`), pill-shaped buttons (`rounded-full`), and generous whitespace.
2. **Public Website (Marketing & Showcase)**: **Steep Editorial Design**  
   Same neutral palette as the app (Fog canvas `#FAFAFB`, Mist secondary surfaces `#F2F2F3`, Border hairlines `#ECECEC`), large serif display typography (48–68px), selective corner radii on buttons, and a dark inversion footer (`#17191C`). Spacing is more generous than the dashboard — editorial, not dense — but the colors are the same tokens, not a second system.

---

## 2. Shared Dattreo Brand Palette

Unified 2026-12-04 on the mandate's own Ink/White/Mist/Fog/Slate/Border neutral set, used by both
the marketing site and the authenticated app (see `client/app/globals.css`'s `:root` block, which
is the single source of truth — this table mirrors it, not the other way around):

| Token | Value | Semantic Role |
| :--- | :--- | :--- |
| `--color-dattreo-orange` | `#F97316` | Primary brand accent, primary CTA fills, active tab highlights |
| `--color-dattreo-orange-hover` | `#EA580C` | Hover state for primary buttons |
| `--color-dattreo-orange-subtle` | `#FFF0E5` | Subtle tint for active items, highlight cards, badges |
| `--color-dattreo-orange-border` | `#FCD9B8` | Hairline border for orange-tinted active items (derived — no border shade was specified) |
| `--color-text-primary` (Ink) | `#17191C` | High-contrast body, table rows, sans-serif titles, and marketing headlines |
| `--color-text-secondary` (Slate) | `#777B86` | Subheadings, descriptions, secondary table data |
| `--color-text-muted` | `#6B7280` | Table headers, timestamps, meta badges — kept at this value rather than Slate for small-text WCAG AA contrast (see `globals.css` comment) |
| `--color-border-hairline` (Border) | `#ECECEC` | Hairline dividers and card borders, both marketing and dashboard |
| `--color-surface-mist` (Mist) | `#F2F2F3` | Secondary surfaces, both marketing and dashboard |
| `--color-canvas-fog` (Fog) | `#FAFAFB` | Page background canvas, both marketing and dashboard |
| `--color-inversion-dark` (Ink) | `#17191C` | Footer, terminal code containers, dark badges |

### Multi-Provider Chart Palette
- **OpenAI (GPT-4o / o1)**: `#F97316` (Dattreo Brand Orange)
- **Anthropic (Claude 3.5 Sonnet)**: `#2563EB` (Cobalt Blue)
- **Google (Gemini 1.5 Pro)**: `#0D9488` (Teal)
- **Other Models / Aggregates**: `#7C3AED` (Purple)

---

## 3. Direction A: Steep Editorial Analytics (Dashboard)

### Geometry & Surfaces
- **Main Canvas**: `#FFFFFF` or `#FAFAFB` (Fog)
- **Secondary Surfaces**: `#F2F2F3` (Mist)
- **Featured Surfaces**: `#FFF0E5` (Warm orange tint with `#FCD9B8` border)
- **Content Card Radius**: `24px` (`rounded-[24px]`)
- **Small Card / Input Radius**: `16px` (`rounded-2xl`)
- **Button Radius**: **Pill-shaped (`rounded-full`)**
- **Border**: 1px solid `#ECECEC` (hairline, Border)
- **Elevation**: Minimal/restrained `shadow-[0_1px_3px_rgba(0,0,0,0.04)]`

### Typography Hierarchy
- **Section & View Titles**: Refined Serif (`font-serif`, Source Serif 4 / Georgia), e.g. `text-2xl sm:text-3xl font-normal text-[#17191C] tracking-tight`.
- **Metrics & Currency**: Large Serif Display or Bold Sans with `tabular-nums` (`font-serif text-3xl font-medium tracking-tight tabular-nums`).
- **Navigation & Labels**: Sans-Serif (`Inter`), `text-xs sm:text-sm font-medium`.
- **Table Data**: Sans-Serif with `tabular-nums` for currency, tokens, and latencies.
- **Technical Tokens**: Monospace (`font-mono text-xs`), e.g. `sg_live_*`, `req_*`, `aes_256_gcm`.

---

## 4. Direction B: Steep Editorial Design (Public Website)

Same palette as Direction A (§2) — only density and composition differ, per the 2026-12-04 override (§0).

### Geometry & Surfaces
- **Canvas**: Fog `#FAFAFB`
- **Content Cards**: White `#FFFFFF` with `#ECECEC` hairline border
- **Secondary Surfaces**: Mist `#F2F2F3`
- **Inversion Surfaces**: Ink `#17191C` with a darker hairline border
- **Button Geometry**: Pill-shaped (`rounded-full`) with subtle asymmetric corner or crisp border
- **Divider**: 1px solid `#ECECEC`

### Typography Hierarchy
- **Display Hero**: Refined Serif, 56–68px, `font-serif tracking-tight leading-[1.08]`
- **Section Headlines**: Refined Serif, 36–48px, `font-serif tracking-tight`
- **Subheadings**: 20–24px, `font-serif text-[#17191C] leading-snug`
- **Body Text**: 17–19px sans-serif, `leading-relaxed text-[#777B86]`
- **Technical Badges**: 11–12px monospace, `#777B86`

---

## 5. Anti-AI-Slop Governance

1. **No Neon / Glow Effects**: Zero blurred colorful blobs (`blur-3xl`, neon radial gradients). This does **not** ban functional frosted glass — see §7 for the one narrow, restrained exception.
2. **No Generic Purple-to-Blue Gradients**: Color usage is restricted to intentional Dattreo Orange (`#F97316`) and verified chart series colors.
3. **No Proportional Number Jitter**: Every currency, token count, percentage, and latency must use `tabular-nums`.
4. **No Continuous Bouncing Animations**: Subtle, stateful hover and focus transitions only (150ms duration).
5. **No Faux Marketing Hyperbole**: Factual, engineering-focused descriptions that explain concrete system behavior.

---

## 6a. Restrained Glass Chrome (Floating/Sticky Surfaces Only)

Apple's own frosted-glass usage (sub-nav, floating buy bar) is the model: translucent + blurred
**only** on chrome that floats or sticks over scrolling content, never as a decorative effect on
content itself. Use the shared `GLASS_PANEL` class string (`client/lib/tokens.ts`) — a translucent
`bg-surface/80` tint with `backdrop-blur-xl` + `backdrop-saturate-150` — on:

- The sticky dashboard `Header`.
- Dialogs and alert dialogs (`components/ui/dialog.tsx`, `alert-dialog.tsx`).
- Floating menus/popovers: `AccountMenu`, `NotificationInbox`, Radix `SelectContent`.
- The mobile nav drawer (`Sidebar`) only while it floats over the page — the static desktop rail
  (which sits beside content, not over it) stays solid `bg-surface`.

Never apply glass to: content cards (`.steep-card` / `.anthropic-card`), tables, KPI tiles, form
fields, or anything that isn't layered over other content. Degrades gracefully to a plain 80%-tint
surface where `backdrop-filter` is unsupported — still readable on its own, no separate fallback
needed.

## 6. Responsive Breakpoint Standards

- **Mobile (< 768px)**: Single column layouts, horizontal scrolling for data tables with touch-friendly swipe, full-width pill buttons, collapsable navigation drawer.
- **Tablet (768px – 1024px)**: 2-column metric summaries, adaptive sidebar with collapsed mode, table view with priority column hiding.
- **Desktop (1024px – 1440px)**: 1200px max content container, split-pane developer test bench, comprehensive data tables with sticky headers.
- **Wide Desktop (> 1440px)**: Centered layout with generous whitespace padding.

## 7. Logo System (2026-12-04, revised 2026-12-05)

A real vector logo system exists at `client/public/brand/` (symbol, wordmark, combined lockup,
each in light/dark/mono variants), replacing the raster-only JPEG/PNG previously in use. The
symbol is **"Nested Boundary"**: two concentric rounded squares — an outer Ink-outlined boundary
and a solid orange inner square — reading as "a request admitted within a limit." The original
2026-12-04 concept (a shield with a check-mark) was replaced the next day after
`client/spendguard-asset-generation-pack/brand/BRAND_GUIDELINES.md` made explicit that shield/
padlock/robot/circuit marks are exactly what SpendGuard's brand should avoid, and that the mark
must not imply a security certification the product doesn't make. The three concepts compared and
the reasoning for this replacement are recorded in `docs/design/ASSET_AUDIT.md`.
Favicon, Apple touch icon, and the Open Graph social image are generated from this same geometry
via Next.js's file-convention routes (`app/icon.tsx`, `app/apple-icon.tsx`,
`app/opengraph-image.tsx`), so there is one geometric source of truth rather than separately
exported raster files per size. The authenticated app's sidebar brand mark
(`client/components/Sidebar.tsx`) now uses the same nested-boundary shape (rendered as a plain
white square inside the existing orange badge) rather than a generic Lucide icon, so one symbol is
shared everywhere the brand appears.
