# Free-Tier and Zero-Cost Usage (Phase 4.5, Part B)

## B1 — Audit of the existing financial engine (read before writing anything)

`PricingService` (`server/src/modules/pricing/pricing.service.ts`) is the one and only pricing
engine. Relevant existing, unmodified guarantees confirmed by reading the code (not assumed):

- **Unpriced models already fail closed.** `requireModelPrice`/`isModelPriced` throw a 400
  `model_not_priced` error (`modelNotPricedError`) **before any budget reservation is attempted**.
  A model with no row in `model_pricing` has never been treated as free, silently or otherwise —
  this was true before this phase and remains true; nothing below weakens it.
- **Zero-cost requests already flow through the full pipeline unmodified.** `reserveCapacity`
  (`budget.service.ts`) has no lower bound on `maxEstimatedCost`; a $0 hold is acquired, checked
  against remaining budget (trivially satisfied), and settled exactly like any other amount. No
  special-casing exists anywhere for "cost happens to be zero" — which is exactly why it already
  works: there was nothing to bypass.
- `ModelPricing.inputPricePerMillion`/`outputPricePerMillion` are required, non-nullable `Decimal`
  columns — a model is either priced (possibly at $0) or has no row at all (rejected). There is no
  third "unknown-but-admitted" state in the schema to exploit.

**Conclusion: a second financial/usage engine would be pure duplication.** Everything in this phase
is a thin, derived classification layer on top of the existing engine — no new reservation, hold,
settlement, or persistence path.

## B2 — Pricing status classification: FREE / PAID (UNKNOWN and CREDIT_SUBSIDIZED addressed honestly below)

Added `PricingService.isModelFree(config)`: true only when **the catalog price** for a model is
exactly `$0` input AND `$0` output. This is a property of the model's price row, not of any single
request's computed cost — a normally-priced model that happens to produce a $0 bill (e.g. zero
output tokens) is **not** reclassified as free; only a model priced at `$0/$0` in the catalog is.

This is persisted per request as `Request.pricingStatus` (`'FREE' | 'PAID' | null`, nullable
`VARCHAR(8)`, migration `20261204052005_add_request_pricing_status`), computed in
`GatewayService.logSuccessfulRequest` from the **exact same price snapshot** already used for that
request's reservation and settlement (`reservation.price`) — so classification can never disagree
with what the request was actually charged. `NULL` means "a row from before this column existed,"
exactly the same convention already used by `usageStatus` — never backfilled with a guess.

**Why `UNKNOWN` was not implemented as a persisted state:** the mandate's own constraint —
"do not silently assign zero cost to an unknown model" — is already enforced structurally: an
unknown/unpriced model is rejected at 400 before a `Request` row can even be created. There is no
code path where a persisted row's model is "unknown." Adding an `UNKNOWN` status would require
either (a) a row with no price, which the fail-closed check prevents, or (b) weakening that check
to let unpriced requests through so they could be labeled `UNKNOWN` — which is the exact failure
mode the mandate prohibits. `UNKNOWN` is therefore a transient, request-time concept
(`isModelPriced() === false`, rejected with 400), not a persisted classification.

**Why `CREDIT_SUBSIDIZED` was not implemented:** none of the four integrated providers' response
payloads (OpenAI, Anthropic, Gemini, Groq chat-completions responses) report "this request's cost
was offset by a promotional credit" — that information exists only on the provider's own billing
dashboard, invisible to the gateway at request time. Implementing this status would require either
fabricating it (explicitly prohibited — "never present an estimated local infrastructure allocation
as a provider invoice" and "do not fabricate remaining quota" make the same point about honesty in
financial reporting) or integrating each provider's separate billing/credits API, which is a
real-money-API-credentials-and-per-provider-OAuth project of its own, out of scope here and not
justified without a concrete provider request for it.

## B3 — Zero-cost requests retain full enforcement (implemented, verified)

No change was needed to make this true — see B1 — but it was verified, not assumed:
`test/free-tier-pricing.spec.ts` drives a real `$0/$0`-priced model through `GatewayService`
end-to-end and asserts: `reserveCapacity` is still called (budget policy still runs),
`settleHold`/`clearPendingPersist` still run (`h.calls` contains `'settle'`), the persisted row still
carries `clientId` (attribution unchanged), and `pricingStatus: 'FREE'` is recorded. A sibling test
confirms a model priced free on only one side (`$0` input, non-zero output) is still `PAID` — the
classification cannot be gamed by a half-free price row.

## B4 — Free-tier quota intelligence: investigated, not implemented

None of the four providers' chat-completions responses include a standard, reliable "remaining
free-tier quota" field (OpenAI/Anthropic/Gemini/Groq usage blocks report token counts, not quota
remaining against a free allowance). Gemini's free tier is enforced provider-side via 429s with no
machine-readable "quota remaining" header in the response bodies this gateway parses
(`server/src/modules/gateway/adapters/`). Building quota tracking would mean either (a) guessing
a remaining allowance from provider-published limits, which drifts out of date the moment a
provider changes its free tier, or (b) reverse-engineering undocumented response headers — both
violate "do not fabricate remaining quota." **Recommendation, not implemented**: if a provider ever
exposes a reliable quota-remaining signal, record it as an opaque, provider-sourced value (never
computed/estimated) directly from that response field.

## B5 — Free-to-paid transition / paid fallback: investigated, not implemented

Today the gateway has no fallback behavior at all: if a request to a specific model fails (quota
exhausted, rate-limited, etc.), the error propagates to the caller as today's existing
`upstream_rate_limited`/`upstream_billing_error` responses (`provider-http.ts`) — it does not
silently retry against a different (paid) model. This means **the mandate's constraint is already
satisfied by omission**: there is no fallback path today, so there is no way for one to happen
silently. Implementing an actual free→paid fallback (e.g., "retry on a paid model if the free one is
exhausted") would be a new, user-facing policy decision (which paid model? at whose budget? with
what explicit opt-in?) that needs product input beyond this engineering phase — **not implemented**,
flagged as a future, explicitly-opt-in feature if ever built, per "paid fallback must not happen
silently."

## B6 — Self-hosted model cost profiles (e.g. Ollama): evaluated, not implemented

Evaluated and explicitly deferred. A self-hosted model has no per-token provider price at all — any
number this system could show would be an estimate of local compute/infrastructure cost, not an
amount anyone is actually billed. The mandate's own constraint — "never present an estimated local
infrastructure allocation as a provider invoice" — is the reason this was not built: the existing
`costEstimate`/`pricingStatus` fields are specifically a provider-billing concept, and reusing them
for a fabricated infrastructure-cost estimate would blur that line for every other report that reads
those fields (client spend, analytics, CSV export). If self-hosted model support is added later, it
should get its own clearly-labeled field (e.g. `estimatedInfraCostUsd`, never `costEstimate`) — not
implemented now because no self-hosted adapter exists yet to attach it to.

## B7 — Frontend/reporting: what was added, and what was deliberately left out

Added (minimal, reusing existing aggregation patterns, no new dashboard surface):
- `AnalyticsService.getDashboardAnalytics` → `summary.freeRequestCount` / `summary.paidRequestCount`
  (two additional `COUNT` queries alongside the existing month aggregate; same cache/TTL behavior).
- `ClientsService.getClientSpend` → `freeRequestCount` in the existing client spend report, next to
  the pre-existing `estimatedUsageRequestCount` field it mirrors.

Deliberately **not** added, per "keep the dashboard focused and avoid unnecessary complexity":
- No new chart, page, or dedicated "free tier" UI section — the two counts above are enough for a
  client/org to know free usage exists; a dedicated visualization can be added later only if real
  usage shows people need it.
- No UI exposure of B4/B5/B6 (quota, fallback, self-hosted) since none of those are implemented.

## B8 — Tests

`server/test/free-tier-pricing.spec.ts` (5 tests, all passing):
1. A `$0/$0` catalog model persists `pricingStatus: 'FREE'` and still reserves/settles normally.
2. A normally-priced model persists `pricingStatus: 'PAID'`.
3. A half-free model (`$0` input, non-zero output) is still `PAID` — classification is not gameable.
4. `isModelFree` unit-level: both-zero → true; either side non-zero → false.
5. An unpriced model is still rejected by `isModelPriced`/`requireModelPrice` — the pre-existing
   fail-closed guarantee was not weakened by this phase.

Full backend regression run after this phase: **1,038 passed, 0 failed, 120 skipped** (same opt-in
live-provider/real-Redis suites skipped as every prior session; see `MASTER_EXECUTION_TRACKER.md`).
Targeted re-runs of the attribution/billing/pricing suites most likely to interact with this change
(`client-attribution`, `client-billing`, `pricing-persistence`, `pricing-consistency`,
`cached-pricing`, `reservation-overruns`, `api-compat`) all pass: 98/98.

## Live verification

Against the rebuilt Docker container (`spendguard-backend` image rebuilt with this phase's changes):
confirmed the `requests.pricing_status` column exists (`\d requests` via `psql`) and that the client
spend report endpoint returns the new `freeRequestCount` field in a real HTTP response. A full
live-provider zero-cost request was not run end-to-end through a real upstream provider in this
phase, for the same pre-existing reason as every prior session: 3 of 4 providers remain
credential-blocked, and setting a real catalog model's price to `$0/$0` to test this live would
require either using the one live-verified provider (Gemini, which has no $0 model) or temporarily
mutating a real model's price in a way that could affect concurrent traffic — not done. The
end-to-end claim instead rests on `test/free-tier-pricing.spec.ts`, which exercises the real
`GatewayService` (not a mock of it) against a real `$0/$0` price row, with only Prisma/Redis/the
provider adapter doubled — the same evidence standard already used for the client-attribution tests
this phase's tests are modeled on.
