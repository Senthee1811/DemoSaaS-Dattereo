# Codex Execution Prompt — SpendGuard AI Asset Pack

You are implementing the SpendGuard AI brand asset system in the existing repository.

Read these files first:
- `brand/BRAND_GUIDELINES.md`
- `prompts/LOGO_PROMPTS.md`
- `prompts/ASSET_GENERATION.md`
- `ASSET_MANIFEST.md`

## Rules
1. Audit Git state before editing.
2. Preserve all staged, unstaged, untracked, and external work.
3. Do not reset, clean, stash, discard, or overwrite unrelated files.
4. Inspect current asset paths and references before changing them.
5. Do not expose secrets or use private customer data in generated visuals.
6. Do not invent product capabilities, metrics, customers, or certifications.
7. Do not commit unless explicitly asked.
8. Do not replace the current logo until the new direction is approved and validated.
9. Prefer SVG for the final logo and explanatory diagrams.
10. Use raster generation for concept exploration and suitable supporting artwork only.

## Work sequence

### Step 1 — Audit
Inspect repository structure, existing assets, metadata, manifest, and every current logo/image reference. Record the baseline in `docs/design/ASSET_AUDIT.md`.

### Step 2 — Logo concepts
Create three distinct logo directions based on `prompts/LOGO_PROMPTS.md`. If image generation is available, use it for concept sheets. Otherwise create clear vector concept studies. Do not pretend an image-generation tool was used if it was not.

Record comparison scores and recommend one concept. Stop for human approval before replacing the existing production logo.

### Step 3 — Production logo
After approval, recreate the selected mark as clean SVG. Produce required light/dark/monochrome and symbol variants. Validate at 16, 24, 32, 48, and 128 pixels.

### Step 4 — Supporting assets
Generate favicon/app icon exports and Open Graph artwork. Create supporting illustrations only where the current product pages genuinely need them. Prefer accurate SVG/CSS diagrams for product explanations.

### Step 5 — Integration
Update the actual Next.js metadata, manifest, marketing header, application shell, and auth surfaces using the repository's existing architecture. Do not duplicate metadata exports or introduce new routing.

### Step 6 — Verification
Run relevant lint, typecheck, and production build commands. Inspect browser rendering where browser tooling is available. Check broken image paths, console errors, responsive variants, contrast, and layout shifts.

### Step 7 — Handoff
Update `ASSET_MANIFEST.md` and create `docs/design/ASSET_IMPLEMENTATION_REPORT.md` containing:
- Initial Git state
- Existing assets inspected
- Concepts created
- Selected concept and rationale
- Files added or modified
- Metadata integration
- Validation performed
- Tests/build results
- Deferred assets
- Remaining blockers

## Important
The target is a coherent and production-ready brand asset system, not the maximum number of images. Quality, accuracy, consistency, and safe integration matter more than quantity.
