# Free Model Strategy (Option C)

Covers both internal AI usage inside SpendGuard itself (Workstream A) and customer-facing free-model
discovery, selection, and persistent preferences through the gateway (Workstreams B-D). Read-only
architecture audit first, per the mandate's own Execution Rule 1 — findings below are what the
audit actually found, not an assumed starting point.

## Workstream A — Internal AI Model Strategy

### Audit finding (read before anything was built)

Every feature the mandate names as "internal AI-powered functionality" was read end to end:

| Feature | What it actually is |
|---|---|
| Recommendations | `src/modules/insights/calc/recommendation.rules.ts` — a fixed rule table (thresholds, ratios), zero LLM calls |
| Anomaly explanations | `src/modules/anomaly/anomaly.service.ts` — 3-sigma statistical deviation detection (confirmed from the existing in-app FAQ copy and the service code itself); the "explanation" is a template string built from the exact numbers |
| Cost forecasting explanations | `src/modules/insights/calc/forecast.calc.ts` / `forecast.service.ts` — linear/seasonal projection math, not a generated narrative |
| Onboarding assistance | `client/app/onboarding/page.tsx` — a static, hand-authored wizard (see `docs/product/AGENT_ASSISTED_SETUP.md`); no AI agent anywhere in it |
| Reporting and summaries | `src/modules/insights/investigation.service.ts`'s `explain()` — builds `Explanation[]` objects from an **exact mathematical decomposition** (request volume × tokens/request × price/token = total change, computed precisely, not estimated) and renders them as template strings |

A repo-wide search for any internal call to a provider HTTP endpoint (`openai.com`,
`anthropic.com`, `generativelanguage.googleapis.com`, `groq.com`) outside the customer-facing
gateway and its adapters found **none**. `ANTHROPIC_TOKENIZER_FACTOR` in `comparison.calc.ts` is a
numeric constant for cross-provider token-count normalization, not an API call.

**Conclusion: SpendGuard has zero internal features that call an LLM today.** Every "explanation"
or "recommendation" the product already shows a customer is deterministic, auditable, and exactly
reproducible from the ledger — which is strictly better than an LLM-generated equivalent for a
product whose entire pitch is financial correctness. Converting any of them to LLM-generated text
would trade exactness for prose and introduce a hallucination risk, for no stated customer benefit.

### What this means for the rest of Workstream A

- **No migration was performed**, because there is nothing to migrate — "prefer free-tier models
  when suitable" has no suitable candidate feature today.
- **No internal-AI-usage-tracking infrastructure was built.** A tracking table/service with zero
  real callers would be exactly the kind of speculative, unused abstraction this codebase's own
  conventions reject (see `AGENTS.md`/session conventions: no half-finished implementations, no
  code for hypothetical future requirements). If a genuinely LLM-requiring internal feature is
  proposed later (e.g., a free-text root-cause narrative a customer explicitly asks for instead of
  the structured `Explanation[]` above), the usage-separation requirement should be built *with*
  that feature, reusing the gateway's own adapters and the `ModelPricing`/`pricingStatus`
  classification from `docs/product/FREE_TIER_AND_ZERO_COST_USAGE.md` — not ahead of it.
- **Graceful degradation is moot for the same reason**: nothing today depends on free-tier access
  to function, so there is nothing that can degrade.

This is reported as the honest result of the audit, not a scope reduction taken to avoid work —
Execution Rule 10 ("stop and report architectural blockers rather than introducing unsafe
workarounds") is interpreted here as: do not manufacture an internal-AI migration that doesn't
correspond to anything real in the codebase.

## Workstream B — Customer Free Model Discovery

### What already existed (reused, not duplicated)

`ModelPricing` (Prisma) already tracked, per model: provider, model id, a manually maintained
price (`source: 'manual'`, since no provider exposes a live price API), `providerStatus`
(`available`/`missing`, from `model-catalog.sync.ts`'s periodic check against each provider's own
models-list endpoint), `providerCheckedAt` (verification date), and `retiresAt` (provider-announced
shutdown). `PricingService.isModelFree()` (added in the prior Zero-Cost Usage phase) already
distinguished FREE from PAID by catalog price.

### What was added

- `ModelPricing.creditSubsidized` (boolean, default false) — **manually declared, never
  auto-detected**, exactly like the price column itself is manually maintained. True means "this
  model is billed at a real, non-zero catalog price, but many accounts' actual spend on it is
  typically offset by a known promotional/free-credit program." It never changes what the model
  actually costs or is governed at — see Workstream D.
- `ModelPricing.limitations` / `quotaNote` (free text, ≤500 chars, manually maintained) — a
  documented note like "15 req/min, 1M tokens/day per the provider's published free tier." **Never
  a live countdown** — SpendGuard has no reliable way to observe real-time remaining quota from any
  of the four providers' chat-completions responses (confirmed during the prior Zero-Cost Usage
  audit; unchanged here).
- `PricingService.classifyPricingStatus(config)` → `'FREE' | 'PAID' | 'CREDIT_SUBSIDIZED'`, purely
  derived (FREE wins over any `creditSubsidized` flag — a $0/$0 model is FREE, full stop).
- `PricingService.getCatalogStatus(modelName)` → the above, plus `'UNKNOWN'` for any model string
  SpendGuard has no price row for. This is a **read-only classification for discovery/validation**
  call sites (e.g. saving a preference, below) — it is distinct from, and does not touch, the
  gateway's own hot-path rejection: an unpriced model still gets a 400 `model_not_priced` from
  `requireModelPrice` before any reservation, exactly as before. UNKNOWN is never treated as FREE.
- `GET /api/v1/pricing` (existing endpoint) now also returns `pricingStatus`, `creditSubsidized`,
  `limitations`, `quotaNote`, and the existing `providerStatus`/`providerCheckedAt`/`retiresAt`
  fields together — one call gives a customer-facing catalogue with everything the mandate asked
  to display, with no fabricated numbers anywhere in it.
- `GET /api/v1/pricing/status?model=<name>` (new) — the UNKNOWN-capable lookup for an arbitrary
  model string, public, used by `ModelPreferencesService` before saving a preference.
- `ModelPicker.tsx` (Test Bench) now shows a "Free tier" or "Credit-subsidized" badge per model
  card, with the `limitations` note as a tooltip, reusing the existing `Badge` component.

### Why CREDIT_SUBSIDIZED is implementable here but was declined in the prior phase

The prior Zero-Cost Usage phase declined a per-REQUEST `CREDIT_SUBSIDIZED` classification because
no provider's response payload reliably reports it — building that would mean fabricating it. This
phase's CREDIT_SUBSIDIZED is different: it is a **catalog-level, admin-declared annotation**, the
same honesty model the price table itself already uses (`priceSource: 'maintained table ..., not a
live feed'`). It is never presented as a live-verified fact, and the UI/API always label it as such.

## Workstream C — Saved Model Preferences

### Design decision: advisory only, never auto-applied by the gateway

`ModelPreference` (new Prisma model) stores an organization-level default and, optionally, a
per-project override (`projectId: null` = org-level; partial unique indexes enforce exactly one row
per scope — see migration `20261204064625_add_model_preferences_and_catalog_metadata`). Persisted
fields match the mandate exactly: provider, model, scope (derived from `projectId`), pricing
classification **at the moment of selection** (`pricingStatusAtSelection`, never re-derived live on
read — see below), and `selectedAt`.

**The preference is never read by `GatewayService` or any part of the gateway's request handling.**
The gateway continues to use, exclusively, the `model` field the caller's request body actually
contains — exactly as before this phase. This was a deliberate interpretation of Execution Rule 3
("do not introduce a second gateway... or financial engine") and Workstream D's "never silently
fall back": auto-injecting a saved preference into a request that didn't ask for it would be a new,
silent server-side behavior change to the one code path this whole project treats as sacred. Instead,
a preference is a **UI/SDK convenience**: the Test Bench pre-selects it, and a customer can save
their current selection as "this project's default" with one click. The actual request a customer's
application sends still always names its own model explicitly, same as every provider's own API.

### Precedence

Project-level preference wins over the organization-level default when both exist for the same
project. `ModelPreferencesService.getEffective(orgId, projectId?)` implements this directly: look
up the project row first (only if `projectId` was given and belongs to the org — tenant-isolation
checked via the existing `assertProjectInOrg` helper), then fall back to the org-level row, then
`null`.

### "Do not silently change a saved model preference"

A preference only ever changes via an explicit `PUT /api/v1/model-preferences` call — there is no
background job, scheduler, or sync process that rewrites one. If a model's live catalog status
later diverges from what was saved (e.g. a FREE model's price later becomes PAID, or the provider
retires it), the saved row is untouched; `ModelPreferencesService.serialize()` computes a live
`currentPricingStatus` and an `isStale` flag purely for display, so a UI can tell the user "this
has changed since you saved it" without ever rewriting what they actually chose.

### Validation

`setPreference` rejects a model with `UNKNOWN` catalog status outright (400) — a preference can
never point at a model SpendGuard has no price for, which would just fail the moment anything tried
to use it, and extends "never treat unknown as free" to "never let a user save an unknown model as
if it were a real, usable choice."

## Workstream D — Execution and Cost Protection

| Requirement | How it is satisfied |
|---|---|
| Reuse existing provider adapters and gateway execution infrastructure | No new gateway, adapter, or financial code was written. `ModelPreferencesService` only reads `PricingService`/`Project`; it writes nothing the gateway's hot path touches. |
| Reuse existing Redis budget reservation and settlement logic | Untouched — zero changes to `BudgetService`/`RedisService` in this phase. |
| Preserve trusted organization, client and project attribution | Untouched — `GatewayController`'s server-side `clientId`/`orgId` resolution is unchanged; preferences carry their own `orgId`/`projectId`, independently tenant-isolation-checked, never influencing gateway attribution. |
| Handle rate limits, unavailable models and exhausted quotas | Already handled by the existing provider-error path (`upstream_rate_limited`, `upstream_billing_error`, etc. in `provider-http.ts`) — unchanged. A saved preference pointing at a model that later becomes rate-limited surfaces that error to the caller exactly as any other model would; nothing in this phase intercepts or retries it. |
| Never treat UNKNOWN pricing as FREE | Enforced at both layers: the gateway's pre-existing `requireModelPrice` (unchanged) and the new `getCatalogStatus`/`setPreference` validation (this phase). |
| Never silently fall back from a free model to a paid model | No fallback mechanism exists anywhere in the gateway (confirmed again this phase, same finding as the prior Zero-Cost Usage audit) — there is nothing that could fall back, silently or otherwise. If a saved FREE-model preference becomes unusable, the caller gets the normal upstream error; nothing automatically substitutes a different, paid model. |
| Require explicit approval before paid fallback | N/A — there is no fallback to approve. If one is ever built, it must be its own explicitly-authorized feature (same conclusion as the prior phase's B5). |
| Preserve request records even when usage is zero-cost | Unchanged from the prior Zero-Cost Usage phase — `Request.pricingStatus` (FREE/PAID) still persists on every admitted request regardless of cost. |
| Keep internal AI usage financially separate from customer gateway usage | Moot per Workstream A's finding — there is no internal AI usage to separate. Documented, not silently dropped. |

## Workstream E — Testing and Evidence

New this phase:
- `test/model-preferences.spec.ts` (14 tests): preference creation/persistence/retrieval,
  org/project precedence (project wins; falls back to org; `null` when neither exists), rejection
  of an UNKNOWN model, tenant isolation (a project in another org cannot receive or be read for a
  preference), scope/projectId mismatch validation, idempotent replace-not-duplicate on repeated
  saves, and delete-is-tenant-scoped-and-not-repeatable.
- `test/model-preferences.spec.ts`'s second `describe` block (5 tests): `classifyPricingStatus`
  (PAID default, FREE regardless of `creditSubsidized`, CREDIT_SUBSIDIZED when declared on a PAID
  price) and `getCatalogStatus` (UNKNOWN for an unrecognized model, a real status for a known one).

Carried over, unaffected (re-run, not newly written): free-tier/zero-cost accounting
(`test/free-tier-pricing.spec.ts`), provider outages/rate limits/timeouts
(`test/provider-errors.spec.ts`), tenant isolation across the rest of the app
(`test/tenant-isolation.spec.ts`), attribution and budget enforcement
(`test/client-attribution.spec.ts`, `test/budget-redis.spec.ts`) — none of these needed new test
cases because none of their code paths changed in this phase; re-running them is how "no
regression" is demonstrated rather than asserted.

Full backend suite after this phase: **1,052 passed, 0 failed, 120 skipped** (same opt-in
live-provider/real-Redis suites skipped as every prior session; one transient parallel-worker
ECONNRESET flake in `test/sessions.spec.ts` on one run, gone on immediate re-run — the same known
class of flake documented in every prior session's report, not a regression).

## Deliberately not built

- Any numeric "quota remaining" tracker for any provider (B4 in the prior phase's terms) — still no
  reliable signal exists; `limitations`/`quotaNote` are static, admin-written notes, never a
  countdown.
- Automated free→paid fallback — no existing fallback path, so nothing to make safer; building one
  is a product decision, not an engineering default.
- Internal-AI usage tracking infrastructure — no current consumer; would be unused code.
- Auto-applying a saved preference inside the gateway's own request handling — a deliberate
  boundary, not an oversight; see Workstream C's design decision above.

## Live verification

Migration `20261204064625_add_model_preferences_and_catalog_metadata` applied to the dev database;
backend/frontend rebuilt and health-checked via Docker Compose (see
`docs/engineering/MASTER_EXECUTION_TRACKER.md` for the exact commands and container health output).

## Execution-behavior truth table (verified 2026-12-04, by code audit — not re-litigated by opinion)

This section exists because "advisory-only" is a claim worth re-proving on demand, not trusting
from a prior session's memory. Verified by direct `grep` across `server/src/` this session:

| Layer | What it actually does | Evidence |
|---|---|---|
| **Free-model catalogue** (`PricingService`) | Pure read: classifies each catalog row as FREE/PAID/CREDIT_SUBSIDIZED/UNKNOWN. Never writes, never selects a model for a request. | `pricing.service.ts` — `classifyPricingStatus`/`getCatalogStatus` take a model string in, return a classification out; no side effects |
| **Persisted preferences** (`ModelPreferencesService`/`ModelPreference` table) | Pure storage + precedence lookup (project overrides org). Referenced **only** inside `src/modules/model-preferences/` and its registration in `app.module.ts` — confirmed by a repo-wide grep finding zero references anywhere else in `src/`. | `grep -rln "ModelPreference" src/ --include="*.ts"` → only the module's own files + `app.module.ts` |
| **Actual gateway model selection** (`GatewayController`/`GatewayService`) | Uses `body.model` / `req.model` exclusively — the field the caller's own HTTP request body supplied — for provider resolution, pricing lookup, permission/guardrail checks, and the request record. No code path reads a saved preference, with or without a fallback. | `grep -n "req.model\|body.model"` across `gateway.controller.ts`/`gateway.service.ts` — every one of ~15 call sites reads directly from the incoming request, never from `ModelPreferencesService` |
| **Frontend's role** (`PlaygroundView.tsx`) | Fetches the saved preference once, uses it only to **pre-select** the model dropdown's initial value — a UI convenience. The actual outgoing request still carries whatever model is selected in the dropdown at submit time (which the user can change before sending). Saving a preference is a separate explicit action (the "Set as this project's default" button), never implicit. | Code path confirmed in the prior session; re-confirmed here by the gateway-side grep above showing no server-side consumption exists to contradict it |
| **Internal SpendGuard AI usage** | Zero. No module outside `gateway`/`providers`/`mcp` imports a provider adapter or calls `executeStream`/`chatCompletion`. The one `anthropic` string match in `insights/calc/comparison.calc.ts` is a documented tokenizer-ratio constant (`ANTHROPIC_TOKENIZER_FACTOR = 1.3`) used for display-only cost-comparison math — not a network call. | `grep -rln "ProviderAdapter\|executeStream\|chatCompletion" src/` outside `gateway`/`providers` → no results; `grep -i "openai\|anthropic\|genai\|groq" src/modules/{anomaly,insights,analytics}` → one non-network match, inspected and confirmed |
| **Automatic paid fallback** | Does not exist anywhere in the codebase. An unpriced/unpermitted model is rejected (`modelNotPricedError`, `permission_denied`), never silently substituted. There is no fallback policy setting to audit because there is no fallback mechanism to configure one for. | Confirmed by the absence of any fallback-selection code in `gateway.controller.ts`/`gateway.service.ts`; matches the "deliberately not built" list above |

**Conclusion**: the "advisory-only, never read by the gateway's own request handling" claim from
the prior session holds exactly as stated — re-verified by direct code inspection, not assumed.
There is no routing behavior change to disclose, no hidden fallback, and no internal AI usage to
separate from customer billing (because none exists).
