# SpendGuard AI — Final UI/UX & Release-Readiness Audit (Phase 0)

**Scope**: Phase 0 baseline audit for the "Final Beta v1.0 — Brand Identity, UI/UX Revolution,
Asset Generation & Deployment Readiness" mandate. This is an audit only — no code, design tokens,
assets, or documents other than this one were changed in this pass.

## 1. Git integrity (baseline, recorded before any change)

- Branch: `main`.
- HEAD: `39e8aa6` — "Merge pull request #22 from Senthee1811/docs/beta-readiness-reaudit-20261204".
- Upstream: `origin/main`, up to date.
- Working tree: clean — no staged, unstaged, or untracked changes.

No destructive or stashing action was needed; the tree was already clean at the start of this audit.

## 2. Headline finding: most of Phases 1–2 already exist, under a different brand name

This is the single most important fact for scoping the rest of this mandate. A substantial design
revamp has **already happened** in this repo, evidenced by three existing root-level documents —
`DESIGN.md`, `MASTER.md`, `PRODUCT.md` — plus a prior audit, `DESIGN_AUDIT.md` ("Genjutsu Design
Audit Report," dated November 2026, status "Pre-Revamp Baseline"). That prior audit's top flagged
item — a hardcoded demo-credentials box on the login page — is **already fixed** (`client/app/login/page.tsx`
has no `demo-password`/`sarah.chen` string today), so the revamp it called for was at least
partially executed, not just planned.

What already exists and matches this mandate's intent almost exactly:

- **A dual editorial design system** — "Steep Editorial Analytics" for the authenticated app,
  "Anthropic-inspired Editorial" for the public marketing site — implemented as real Tailwind v4
  `@theme` tokens in `client/app/globals.css`, not just described in a doc.
- **An orange brand accent**, used consistently as the primary interactive/brand color.
- **Serif + sans + mono type system** via `next/font` (Source Serif 4, Inter, JetBrains Mono),
  self-hosted at build time — no runtime Google Fonts request, no layout shift.
- **A real token dictionary**: canvas/surface/fg/line/accent/success/warning/critical/info, each
  with light and dark values, consumed through semantic Tailwind utilities (`bg-canvas`,
  `text-fg-muted`, `border-line`, etc.) rather than raw hex in components.
- **Geometry rules**: pill buttons, 24px card radius, 16px field radius, documented and mostly
  followed.
- **Accessibility groundwork**: visible focus rings (`*:focus-visible`), `prefers-reduced-motion`
  support, a documented WCAG-AA contrast fix already applied to `--sg-fg-muted` (code comment at
  `client/app/globals.css:172-173` explains the exact ratio math).
  - Chip/toolbar styling, not called out in `DESIGN.md`'s radius table; `rounded-control` is 8px
    (`0.5rem`), separate from field/card.
- **A marketing site** with dedicated components already built: `Navbar`, `Hero`, `FeaturesGrid`,
  `HowItWorks`, `PricingSection`, `FaqSection`, `CtaBanner`, `Footer`, `TeamMemberCard`,
  `InteractiveGatewayDemo`, `GatewayMonitorCard`, `BudgetAlertCard`.
- **Glass-chrome rules** for floating/sticky surfaces only (sticky header, dialogs, popovers,
  mobile drawer) — explicitly scoped to avoid the "decorative glass on content" anti-pattern this
  mandate also warns against.
- **An "anti-AI-slop" governance section** in `DESIGN.md` itself (no neon/glow, no generic
  purple-blue gradients, tabular numerals mandatory, no continuous bounce animation) — i.e. several
  of this mandate's own stated anti-patterns are already a written house rule here.

**Consequence for scoping**: Phase 1 (brand identity) and Phase 2 (design system) are not blank
slates. Re-running them from zero would mean either (a) quietly discarding a coherent, already-
documented system that this repo's own history shows was deliberately built, or (b) producing a
second, competing design language — which `DESIGN.md`/`MASTER.md` and this mandate's own rule 15
("do not introduce a second budget engine, ledger, key vault **or reservation system**" — the same
no-duplicate-systems principle applies to design systems) both argue against.

## 3. Real gaps found (these do need the work this mandate asks for)

Unlike the design *system*, the **brand asset layer** is genuinely unfinished and matches the
mandate's own stated anti-pattern almost exactly:

| Asset | Current state | Problem |
|---|---|---|
| `client/public/logo.jpeg` | 2752×1536 JPEG, 1.5MB | Raster only, landscape aspect ratio wrong for a logomark, no transparency, not optimized |
| `client/app/icon.jpeg` (favicon source) | Identical 2752×1536 JPEG to `logo.jpeg` | Same raster image reused as the app icon — no square crop, no multi-size favicon set (16/32/48/180/512), no transparency |
| `client/public/logo-wordmark.png` | 2063×644 PNG, ~1MB | Raster wordmark, not vector, large file size for a logo asset |
| Open Graph / social image | Not found | No dedicated OG image exists anywhere in `client/public` or `client/app` |
| SVG logo | Not found | Zero `.svg` brand assets exist; the only SVGs in `client/public` are Next.js's own starter placeholders (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) — unrelated to the product, candidates for deletion once confirmed unreferenced |

This is exactly the mandate's §6.4 warning ("do not use a low-resolution generated raster image as
the only logo source") — except the actual problem here is almost the inverse: the raster *is*
high-resolution, but it is the **only** source, has the wrong aspect ratio for an icon, and has no
vector original to regenerate favicons/OG images from cleanly.

## 4. A decision only the user can make: the orange hex conflict

This mandate's brief specifies **`#F97316`** / deep `#EA580C` as "the signature SpendGuard AI brand
colour." The existing, already-shipped, already-documented brand color across `globals.css`,
`DESIGN.md`, `MASTER.md`, `PRODUCT.md`, and dozens of components is **`#FF6B35`** / hover `#E55A25`
— a different, more red-leaning orange, consistently named "Dattreo orange" throughout.

Changing the accent color now is a real, repo-wide visual change (every button, active tab, focus
ring, chart series-1 color, badge, and the marketing site's CTAs), not a copy edit. I have not made
this change — it needs an explicit decision before Phase 1/2 proceeds, not an assumption.

## 5. Architecture inventory

**Frontend routes** (`client/app`): marketing root (`page.tsx`), `login`, `register`,
`forgot-password`, `onboarding`, `dashboard` (tabbed: Overview, Projects, Key Vault, Test Bench,
Alerts, Audit, Team, Billing, Settings — confirmed via `DESIGN_AUDIT.md`'s component inventory,
not re-derived from scratch here), `projects/[projectId]`, `projects/[projectId]/usage`, plus
Next.js API-proxy routes under `app/api/` for auth, alerts, analytics, audit, billing, chat,
clients, insights, keys, model-preferences, notifications, pricing, projects, team.

**Stack versions** (`client/package.json`): Next 16.3.4, React 19.2.8, Tailwind v4 (`@theme`
tokens, no `tailwind.config.*` file — correct for v4), Radix UI primitives (dialog, alert-dialog,
select, tooltip), `framer-motion` 14.10.1, `recharts` 3.10.1, `lucide-react`, `simple-icons`,
Vitest for tests. No design-token or charting library conflicts found.

**No hosted staging environment** was found or assumed — consistent with this session's prior
audits (`docs/DEPLOYMENT_CHECKLIST.md`), self-hosted Docker Compose is still the only deployment
target.

## 6. What this audit did not (yet) do

- **No visual/browser inspection.** This pass is code-and-asset-level only (routes, tokens,
  components, files, git history). A real screenshot-by-screenshot visual review of each
  rendered page — which Phase 4 (responsiveness/accessibility) and the mandate's own "inspect the
  current frontend visually" instruction call for — has not been done in this session. It should
  happen before claiming any page "looks" correct, ideally through this environment's `run` skill
  once a direction is approved.
- **No dependency-vulnerability scan, no production build run, no automated test run** — those
  belong to Phase 6 (deployment readiness), not Phase 0.
- **No new assets generated** — per this mandate's own Phase 0 instruction to stop and present
  findings first.

## 7. Proposed redesign sequence (given the finding in §2)

Given how much of Phases 1–2 already exists and is internally consistent, I'd recommend treating
this engagement as a **targeted completion pass**, not a from-scratch revolution:

1. Resolve the §4 orange-hex decision (keep `#FF6B35`, or migrate repo-wide to `#F97316`).
2. Brand asset layer only: real vector logo (symbol + wordmark + lockup), generated favicon set,
   OG/social image, dark-background and monochrome variants — built from a new SVG source, not the
   existing JPEGs.
3. A short targeted visual QA pass (via the `run` skill, real screenshots) against the *existing*
   `DESIGN.md`/`MASTER.md` system to find any components that have drifted from the documented
   tokens — rather than re-litigating pages that already match.
4. Only then, Phase 6 deployment-readiness re-verification, reusing this session's existing
   provider/MCP/financial-integrity evidence rather than re-deriving it.

## 8. Risks and dependencies

- Re-doing Phases 1–2 from zero risks producing a second, competing design language inside the
  same codebase — a direct violation of this mandate's own "no second system" principle.
  (This is a direct application of rule 15 applied to design systems: `MASTER.md`/`DESIGN.md`.)
- The orange-hex decision blocks all downstream visual work; it should be resolved first.
- No subagents were used for this audit, per the mandate's explicit instruction to work
  sequentially in this session.

---

**STOP per Phase 0's own instruction** — findings presented above; no large-scale change has been
made. Awaiting direction on §3 (logo/asset work — clearly needed) and §4 (the orange-hex decision)
before proceeding to Phase 1.
