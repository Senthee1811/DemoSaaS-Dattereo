# Steep Reference Analysis

Per the "Complete Steep-Inspired Web Transformation" mandate's Phase 1. Two sources were specified:
`https://steep.app/` (public marketing site) and `https://web.steep.app/1aTfqiyQPUwP/steep-ai` (the
authenticated-app reference). No browser tool was available in this session; both were read via a
non-interactive HTTP fetch (markdown-converted HTML), not a rendered browser. That limit is stated
explicitly below rather than glossed over, per the mandate's own instruction to document inspection
limits honestly rather than invent unseen detail.

## 1. Main website (`steep.app`) — what was actually verifiable

**Verified from the page's markup/content** (HTTP 200, real fetch):

- **Section flow, top to bottom**: changelog pill → hero (headline/subline/two CTAs + screenshot)
  → "Trusted by teams at" logo strip (17 logos, duplicated markup — consistent with a marquee/loop,
  not confirmed) → a second "ask anything" chat-mock block → three-value-prop section ("Built on
  metrics / Powered by AI / Designed for engagement") → a tabbed-feel product showcase with pill
  tags (AI, Explore, Reports, Drill down, Targets, Maps) → a customer-story card (quote + logo row)
  → a "semantic platform" feature section (more pill tags + a 4-item feature grid) → an AI-analysis
  section with persona-attributed sample questions (named personas with avatars) → a closing "Get
  started for free" CTA → footer.
- **Navigation**: logo, Product (dropdown: Explore & analyze / Semantic platform / Steep AI /
  Customers / Pricing), Resources (dropdown: Blog / Product updates / Download / Contact support /
  Help center / API reference / Careers / About / Legal / Demo data), Customers, Pricing; right side
  "Book a demo" + "Get started".
- **Footer**: four link columns (Explore / Resources / Company / Contact) + social links +
  "© Steep Analytics, Stockholm, Sweden" + a cookie-settings link.
- **CTA copy pattern**: "Learn more→", "Read the story→" — an arrow suffix on secondary links.
- **Asset naming** (filenames only, not the images themselves) implies a hero built from layered
  colored "block" SVG decorations (`hero-pink-block`, `hero-blue-block`, `hero-gray-block`) plus
  cursor overlays on a product screenshot, and several `bg-*` background images per section.

**Not verifiable from this fetch — do not treat as confirmed**: exact hex colors, font family/
weight/size, any italic emphasis, border radii, shadow treatment, whether the logo strip actually
loops/animates, whether sections reveal on scroll, whether the "Explore" tabs are interactive, and
responsive behavior. A real browser pass (screenshot + computed-style inspection) is needed before
any of these specifics go into an implementation decision — this analysis does not assert them.

## 2. Interactive application (`web.steep.app/1aTfqiyQPUwP/steep-ai`) — inspection blocked

This returned HTTP 200 but only a 16-character response body (just the string "Steep") — almost
certainly a client-rendered app shell that needs JavaScript execution to show anything, which a
non-browser fetch cannot do. **No application UI, navigation, dashboard, chart, or interaction
pattern from this URL is documented here, because none was actually visible.** Per the mandate's
own instruction, this limitation is stated rather than invented content filling the gap. If a
browser-capable tool becomes available, or if the user can share screenshots of the application
's actual rendered screens, this section should be redone with real evidence before any of
SpendGuard's dashboard/analytics pages are redesigned specifically "to match Steep's app."

## 3. What should be adapted into SpendGuard (from what was actually verified)

- **Section-by-section product storytelling** rather than a flat feature grid — SpendGuard's own
  `components/marketing/` already has distinct section components (`Hero`, `FeaturesGrid`,
  `HowItWorks`, `PricingSection`, `FaqSection`, `CtaBanner`) that map reasonably to this pattern;
  the opportunity is tightening the narrative order and giving each section a distinct visual
  treatment, which §7.4 of the prior mandate already called for and which this confirms as a real
  Steep pattern, not an invented one.
  "→" arrow suffix on secondary/"learn more" style links is a small, concrete, copyable detail.
- A closing "Get started for free" CTA pattern — SpendGuard already has `CtaBanner`; worth checking
  its copy matches this directness.

## 4. What should NOT be copied

- Steep's specific customer-logo strip, named customer quotes, and named AI personas (Mary
  Finance, Josephine Marketing, Carl Sales) are Steep's own content and must not be reproduced or
  imitated with invented SpendGuard customers — this would violate both this mandate's and the
  asset pack's explicit "no fake customer logos / no invented customer identities" rule.
- Steep's exact color values, logo, and wordmark — unknown/unverified here, and off-limits to copy
  even if they were known; SpendGuard's own orange identity (`#F97316` family, already migrated
  repo-wide — see `DESIGN.md` §0) is the one accent used throughout.
- Any claim about Steep's animation/scroll behavior as a specification — since it was not actually
  observed, it cannot be "matched"; SpendGuard's own motion system (next phase) should be designed
  on its own merits using the dependencies already in `client/package.json` (`framer-motion`),
  not reverse-engineered from an unconfirmed guess about Steep's implementation.

## 5. Implementation plan implication

Given §2's hard inspection limit, the authenticated-app side of this mandate cannot be "matched to
Steep's app" with verified fidelity — only the marketing-site side has real evidence behind it.
Recommend treating the dashboard/app-shell redesign as informed by the *marketing site's* verified
patterns (editorial section storytelling, restrained accent use, arrow-suffixed secondary links)
and by SpendGuard's own existing `DESIGN.md`/`MASTER.md` system, rather than by an unconfirmed
guess about Steep's own authenticated product.
