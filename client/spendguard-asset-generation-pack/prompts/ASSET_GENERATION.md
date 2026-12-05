# SpendGuard AI — Asset Generation and Integration Specification

## Objective

Generate and integrate a consistent, production-ready asset family for SpendGuard AI. The primary logo must be vector-first. Supporting imagery should reinforce the product rather than decorate it.

## Mandatory first step

Before creating files:
1. Inspect the repository's current asset folders and naming conventions.
2. Search for every reference to existing logo, favicon, OG, and illustration paths.
3. Identify assets used by metadata, manifest files, emails, auth pages, and the application shell.
4. Record existing files that must be preserved.
5. Do not overwrite or delete assets until replacements are validated and all references are understood.

## Deliverable inventory

### Logo
- `assets/logo/spendguard-logo.svg` — primary horizontal logo
- `assets/logo/spendguard-symbol.svg` — standalone symbol
- `assets/logo/spendguard-logo-dark.svg` — version for dark surfaces
- `assets/logo/spendguard-logo-light.svg` — white/light-mark version for dark surfaces
- `assets/logo/spendguard-logo-mono.svg` — monochrome version

Use the repository's actual asset path conventions if different. Update this manifest accordingly.

### Favicon and app identity
- `assets/icons/favicon.svg`
- `assets/icons/favicon-32.png`
- `assets/icons/favicon-16.png`
- `assets/icons/apple-touch-icon.png` (180×180)
- `assets/icons/icon-192.png` (192×192)
- `assets/icons/icon-512.png` (512×512)

The symbol must remain legible at small sizes. Do not simply scale a detailed full wordmark into a favicon.

### Social and sharing
- `assets/social/og-image.png` (1200×630)
- `assets/social/social-card.png` (1200×630)

Composition:
- SpendGuard logo
- Short product descriptor: "AI Cost Control & Client Attribution"
- Warm-white background
- Ink typography
- Restrained orange accent
- Optional abstract request-flow or product UI fragment

Do not add fake testimonials, customer logos, performance claims, or compliance badges.

### Supporting illustrations
Create only where a real UI or marketing need exists:
- Abstract AI request routing illustration
- Client/project attribution diagram
- Budget guardrail illustration
- Provider usage breakdown illustration

Prefer SVG or CSS-based diagrams for product-explainer graphics. Use raster generation only where vector/CSS is not appropriate.

## Generation prompt constraints

Every generated asset must follow:
- SpendGuard palette from `brand/BRAND_GUIDELINES.md`
- Editorial minimalism
- Orange as a restrained signature accent
- Warm-white/neutral canvas
- Clean geometry
- No generic AI clichés
- No stock-photo aesthetic
- No invented customer identities
- No real credentials, real usage data, or private dashboard data
- No unsupported security or compliance claims

## Image-generation prompts

### Open Graph / social artwork
"Create a premium editorial B2B SaaS social preview for SpendGuard AI, an AI cost control and client attribution platform for software agencies. Use a warm white background, ink-black typography, and restrained orange accents (#F97316, #EA580C). Composition should feel like a refined editorial analytics product: generous whitespace, confident typographic hierarchy, and one abstract geometric visualization of controlled AI request flows or client-level cost attribution. Include the exact product name 'SpendGuard AI' and the descriptor 'AI Cost Control & Client Attribution'. No people, no stock photography, no robots, no glowing brains, no fake metrics, no customer logos, no certification badges, no gradients, no watermark. Landscape 1200×630 composition."

### Request-routing illustration
"Create a minimal flat vector-style editorial illustration showing a single abstract AI request entering a controlled gateway and being routed into a few clearly separated destination paths. Use ink, neutral gray, white, and restrained orange (#F97316). Clean geometric lines, generous negative space, no labels unless explicitly requested, no logos, no realistic infrastructure hardware, no glowing effects, no 3D."

### Client attribution illustration
"Create a minimal flat vector-style diagram-like illustration representing AI usage being attributed from an organization to clients and projects. Use a clear hierarchy and a small number of geometric containers connected by precise lines. Warm white background, ink typography if labels are needed, restrained orange accent, neutral gray. No fabricated numbers, no customer names, no decorative network clutter."

### Budget guardrail illustration
"Create a restrained editorial vector illustration representing a budget threshold and controlled admission of requests. Show a clear boundary or limit and a small number of request units being admitted or held. Use orange (#F97316) as the accent with ink and neutral grays. Do not imply guaranteed savings or absolute prevention of all overspending. No numbers, no text, no 3D, no gradients."

## Technical requirements

### SVG
- Include `viewBox`.
- Use explicit dimensions or responsive sizing appropriate to the use case.
- Keep paths simple.
- No embedded base64 raster assets.
- No unnecessary filters, masks, or metadata.
- Ensure SVGs render in supported browsers.
- Sanitize and optimize output.
- Avoid external network references.

### Raster
- Use PNG for transparency and crisp UI assets.
- Use WebP only where the application pipeline supports it.
- Export at appropriate resolution.
- Compress without visible artifacts.
- Keep source and final export organized where possible.

### Metadata integration
Update the actual Next.js metadata and manifest configuration after inspecting the project:
- Favicon references
- Apple touch icon
- Web app icons
- Open Graph image
- Twitter/social image if configured
- Application name and theme colour

Do not create duplicate metadata definitions or break existing App Router metadata exports.

## Integration checks

- Logo appears correctly in marketing header.
- Logo appears correctly in app sidebar.
- Logo appears correctly on auth pages.
- Favicon loads.
- App icon loads.
- OG image path resolves.
- Dark/light variants are used on the correct surfaces.
- No broken image requests.
- No layout shifts caused by missing dimensions.
- No SVG console or hydration errors.
- No duplicate or stale logo references.

## Final handoff

Update `ASSET_MANIFEST.md` with:
- Final path
- Format
- Dimensions or viewBox
- Intended use
- Light/dark suitability
- Status (planned, generated, integrated, verified)
- Source prompt or concept reference

Do not mark an asset verified until it has been inspected in the application.
