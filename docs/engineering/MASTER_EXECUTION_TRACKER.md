# Master Execution Tracker

Statuses: Not started / In progress / Implemented / Unit-tested / Integration-tested /
Docker-verified / Staging-verified / Blocked / Complete.

| Phase | Status | Key evidence |
|---|---|---|
| 0 — Repository Discovery & Baseline Audit | **Complete** | `docs/engineering/MASTER_EXECUTION_BASELINE.md` |
| 1 — MCP Architecture & Integration Audit | **Complete** | `docs/engineering/MCP_ARCHITECTURE.md` |
| 2 — MCP Implementation | **Complete** | `server/src/modules/mcp/` (9 read-only tools, dedicated `McpApiKey` credential); `docs/integrations/MCP_INTEGRATION.md` |
| 3 — MCP Integration & Security Verification | **Integration-tested + Docker-verified** | 11 automated tests (`test/mcp-tools.spec.ts`, `test/mcp-protocol.spec.ts`) + 2 cross-org IDOR tests; manual live HTTP smoke test against the compiled backend (real key lifecycle, real `initialize`/`tools/list`/`tools/call`, 3 real cross-org attacks, all correctly rejected); then the Docker backend image was rebuilt with the MCP code and the same protocol exchange re-verified against the real running container. **Not done**: a real third-party MCP client (Claude Desktop) over a network — no reachable non-localhost deployment exists to test against |
| 4 — Final Engineering Closure | **Mostly carried forward, re-verified this session** | See section below — most sub-items were already closed in Milestones 1A-2B; this session re-confirmed the test/build baseline still holds and did not find new defects |
| 5 — Final Beta Readiness Audit | **Complete, re-confirmed after Phase 4.5** | `docs/release/BETA_READINESS_REPORT.md` — updated 2026-12-04 to fold in agent-assisted setup and zero-cost pricing; verdict unchanged (CONDITIONAL GO) |
| 6 — Final Beta Pitch Preparation | **Complete, built on pre-existing founder/ research from outside this session** | `founder/beta/*.md` — see that section below for what was newly written vs. synthesized from `founder/status-update-2026-12-03.md` and `founder/panel/results-update-2026-12-03.md`, which already existed in the working tree before this phase began |
| 4.5 — Agent-Assisted Setup & Zero-Cost Usage (additional milestone) | **Complete, unit/integration-tested + Docker-verified** | See section below. `docs/product/AGENT_ASSISTED_SETUP.md`, `docs/product/FREE_TIER_AND_ZERO_COST_USAGE.md` |
| 4.6 — Free Model Strategy, Option C (additional milestone) | **Complete, unit/integration-tested + Docker-verified** | See section below. `docs/product/FREE_MODEL_STRATEGY.md` |
| 7 — Final Re-Audit (2026-12-04, Master Prompt re-execution) | **Complete for everything not externally blocked** | See "2026-12-04 re-audit" section below. New: `docs/engineering/MCP_CLIENT_VERIFICATION.md` |

## 2026-12-04 re-audit (Phases 0–10 of the "Final Engineering Execution & Beta Readiness" master prompt)

Re-ran the full mandate as a fresh audit, not a blind re-implementation — per the mandate's own
"audit first, execute only on a confirmed gap" instruction, no new engineering gap was found, so
no new product code was written this session. What changed:

- **Phase 0/1 (Git/PR)**: `main` confirmed fully in sync with `origin/main`; both `feat/MCP`
  (PR #19, commits `5b40d44`/`49c22ce`) and `feat/free-model-strategy` (PR #20) merged; clean
  working tree; no duplicate PR created. `gh` CLI unavailable in this environment — CI status not
  independently re-checked via API, only via local test/build re-runs.
- **Phase 4 (providers)**: re-checked all 4 providers directly against their own APIs (not just
  through our gateway) — Gemini `200 OK`, OpenAI/Anthropic/Groq all `401` with provider-native
  rejection messages (expired/invalid key). 4th consecutive session with the same finding.
- **Phase 5 (MCP)**: new real-SDK-client verification against the live Docker container — see
  `docs/engineering/MCP_CLIENT_VERIFICATION.md`. Strengthens, does not replace, the existing
  protocol/unit test coverage.
- **Phase 6 (financial/security/reliability)**: no new audit findings; full suite re-run clean
  (1,052/0/120, one isolated-and-reproduced-clean transient flake in `notifications.spec.ts`).
- **Phase 7 (staging)**: confirmed no staging environment exists; `docs/DEPLOYMENT_CHECKLIST.md`
  (pre-existing, thorough — env vars, migrations, Redis, health checks, reliability drills,
  rollback) reviewed and found still accurate; not re-executed (no authorized target).
- **Phase 8 (real agency validation)**: confirmed `founder/beta/AGENCY_VALIDATION_PLAN.md`
  (pre-existing) already covers the mandate's required interview/qualification content; not
  executed (no real external agency contacts available to this session).
- **Phase 9 (beta readiness)**: `docs/release/BETA_READINESS_REPORT.md` and `RELEASE_BLOCKERS.md`
  updated in place with this session's fresh evidence. **Verdict unchanged: CONDITIONAL GO.**
- **Phase 10 (pitch)**: `founder/beta/FINAL_BETA_PITCH.md` updated with a Free Model Strategy
  section (previously missing) and the strengthened MCP verification status; no other claim
  changed.

## 2026-12-04, second pass — "External Beta Validation & Pilot Readiness"

A same-day follow-up mandate explicitly scoped to move toward *externally* verifiable readiness,
not another feature cycle. No source code was touched; new artifacts only:

- `docs/engineering/PROVIDER_LIVE_VERIFICATION_PROCEDURE.md` (new) — a ready-to-run, two-layer
  (adapter-level + gateway-level) procedure for OpenAI/Anthropic/Groq, reusing the existing
  `test/live/providers.live.ts` harness; not executed (credentials still rejected, checked once).
- `docs/product/FREE_MODEL_STRATEGY.md` — appended an execution-behavior truth table re-verifying
  "advisory-only" by direct `grep` evidence rather than by restating the prior session's claim.
- `docs/DEPLOYMENT_CHECKLIST.md` — added an HTTPS/TLS-termination item and an MCP-endpoint-over-
  the-hosted-URL item, both previously absent despite being in the original mandate's staging
  checklist.
- `founder/beta/OUTREACH_MATERIALS.md` (new) — outreach message, follow-up, and pre-call
  qualification checklist for `AGENCY_VALIDATION_PLAN.md`'s 5-10 real agencies; tracking table
  starts empty, no contact made.
- `RELEASE_BLOCKERS.md`, `docs/release/BETA_READINESS_REPORT.md`, `docs/product/FEATURE_TRUTH_MATRIX.md`
  updated with this pass's evidence. **Verdict unchanged: CONDITIONAL GO.**

## Phase 4 detail (re-verification, not re-implementation)

| Sub-item | Status | Evidence |
|---|---|---|
| 4.1 Multi-provider live verification | **Blocked (external)** | OpenAI/Anthropic/Groq credentials in `server/.env` still expired/rejected — checked again this session via the opt-in live harness, unchanged from four prior sessions. Gemini remains the live-verified regression baseline, re-confirmed via this session's MCP-related Docker restart (health check green). |
| 4.2 Streaming reliability | **Unit/integration-tested, carried forward** | No change this session; `test/provider-streaming-contracts.spec.ts`, `test/gateway-streaming.spec.ts` still pass (part of the 1032-passing full run below) |
| 4.3 Financial engine regression | **Unit/integration-tested, carried forward + extended** | `test/budget-redis.spec.ts` (real Redis, includes client-budget races from Milestone 2A) still passes; no change to the reservation/settlement engine this session beyond MCP's read-only queries, which touch no financial state |
| 4.4 Security closure | **Extended this session** | New: MCP key hashing/audit/rate-limiting (reused existing patterns, no new crypto). `npm audit` run this session: found a **critical** Windows command-injection vulnerability (`cross-spawn`) plus several high-severity issues, all fixable without breaking changes — fixed via `npm audit fix` (no `--force`), confirmed by build + full suite (1033/1033). Remaining vulnerabilities (NestJS core v10→v12, zod v3→v4, `@nestjs/cli`'s webpack/tmp chain) require major version bumps and are deliberately **deferred**, not silently ignored — flagged below as a dedicated future upgrade, not something to force through without its own regression pass. Carried forward unchanged: encryption rotation, Stripe entitlement, audit immutability. |
| 4.5 Observability | **Extended this session** | MCP requests and tool calls now wired into the existing `MetricsService` (`spendguard_mcp_requests_total` by outcome, `spendguard_mcp_tool_calls_total` by tool) — reused the exact pattern `GatewayService` already uses, no new metrics infrastructure. Health endpoints, structured logs, request IDs, audit logging all pre-existing and unchanged. |
| 4.6 API and frontend quality | **Extended this session** | New: an "MCP API Keys" panel in the dashboard's Key Vault page (`client/components/keys/McpKeysPanel.tsx`) — create/list/revoke, one-time secret reveal, mirroring the existing gateway-key UI pattern exactly. Frontend typecheck + lint + production build all pass. |
| 4.7 Docker and deployment | **Docker-verified, twice more this session** | The stack exited again between sessions (Docker Desktop itself was not running); restarted the daemon and the stack cleanly, all four containers healthy both times. Rebuilt backend + frontend with this session's npm-audit fixes, MCP metrics, and the new MCP Keys UI panel; re-verified `initialize` + `tools/call list_clients` against the real rebuilt container, frontend serving 200, container logs clean, test data cleaned up afterward. |

## Phase 4.5 detail: Agent-Assisted Setup & Zero-Cost Usage

Audited first, built second, per this phase's own instruction ("do not restart completed
milestones, inspect the actual repository"):

- **Part A**: `client/app/onboarding/page.tsx` already implemented 7 of the 9 required setup
  steps to a high standard before this phase began (org config, provider connection + live test,
  project + budget, gateway-key issuance, integration snippets, live test-request verification,
  final summary). The one real gap — client creation/assignment, since the `Client` entity
  postdates this wizard — was closed with one optional, off-by-default block that creates/selects
  a client via the existing Clients API and passes `clientId` into the existing project-creation
  call. No new backend endpoint, no autonomous AI agent (a guided, confirmation-gated wizard, which
  the mandate explicitly preferred). Frontend typecheck/lint/`next build --webpack` pass; the exact
  client→project sequence was run via real HTTP against the rebuilt Docker container and cleaned up
  with scoped single-table deletes.
- **Part B**: Audited `PricingService`/`BudgetService` first — confirmed unpriced models already
  fail closed (400 before any reservation) and zero-cost requests already flow through the full
  reservation/settlement/attribution pipeline unmodified (nothing to bypass). Added
  `PricingService.isModelFree` and a nullable `Request.pricingStatus` (`FREE`/`PAID`), derived from
  the exact price snapshot the reservation/settlement already used — no second financial engine,
  additive migration `20261204052005_add_request_pricing_status`. Surfaced as a free/paid count in
  `AnalyticsService.getDashboardAnalytics` and `ClientsService.getClientSpend`. Quota intelligence,
  free→paid fallback, and self-hosted (Ollama-style) cost profiles were investigated and explicitly
  **not** implemented, each for a specific, documented reason (no reliable provider signal; no
  existing fallback path to make silent fallback a risk; estimating infra cost risks being mistaken
  for a real invoice) — see `docs/product/FREE_TIER_AND_ZERO_COST_USAGE.md` for the full reasoning.
- **Verification**: `test/free-tier-pricing.spec.ts` (5/5); targeted re-run of the suites most likely to interact with this change (client-attribution,
  client-billing, pricing-persistence, pricing-consistency, cached-pricing, reservation-overruns,
  api-compat) — 98/98. Full backend suite after the change: **1,038 passed, 0 failed, 120 skipped**
  (same opt-in live-provider/real-Redis suites as every prior session). Backend `nest build` and
  frontend `next build --webpack` both pass. Docker: `spendguard-backend`/`spendguard-frontend`
  rebuilt with this phase's code, both came up healthy; the new `pricing_status` column and the
  `clients` table were confirmed live in the actual container's Postgres via `psql`; a real
  register → create-client → create-project(clientId) → get-spend HTTP sequence against the
  rebuilt backend returned the new `freeRequestCount` field correctly; test data removed afterward
  via scoped single-table deletes (orgs/users/clients/projects only, `audit_log` never touched).
- **Not done**: a live end-to-end zero-cost request through a real upstream provider — unchanged
  constraint from every prior session (3 of 4 providers remain credential-blocked, and the one
  live-verified provider, Gemini, has no catalog model priced at `$0`). The claim instead rests on
  `test/free-tier-pricing.spec.ts`, which exercises the real `GatewayService` against a real
  `$0/$0` price row with only Prisma/Redis/the adapter doubled — the same evidence standard already
  used for this session's client-attribution tests.

## Phase 4.6 detail: Free Model Strategy (Option C)

Read-only audit first (Execution Rule 1), as the mandate required:

- **Workstream A (internal AI)**: Read every feature named in the mandate (recommendations,
  anomaly explanations, forecast explanations, onboarding assistance, reporting/summaries) and a
  repo-wide search for any internal call to a provider HTTP endpoint outside the gateway's own
  adapters. **Finding: zero internal LLM usage exists anywhere in the codebase today** — every
  "explanation" is a deterministic template string built from an exact mathematical decomposition
  (`insights/investigation.service.ts`'s `explain()`), every "recommendation" is a fixed rule table
  (`insights/calc/recommendation.rules.ts`), anomaly detection is 3-sigma statistics. No migration
  was fabricated for a target that doesn't exist; no unused internal-AI-usage-tracking
  infrastructure was built on spec. This is the audit's actual result, reported as such.
- **Workstream B (customer free-model catalogue)**: Extended `ModelPricing` with manually-declared
  `creditSubsidized`/`limitations`/`quotaNote` (additive migration
  `20261204064625_add_model_preferences_and_catalog_metadata`), added
  `PricingService.classifyPricingStatus`/`getCatalogStatus` (FREE/PAID/CREDIT_SUBSIDIZED/UNKNOWN —
  UNKNOWN never treated as FREE), exposed through the existing `GET /api/v1/pricing` plus a new
  `GET /api/v1/pricing/status?model=` lookup. `ModelPicker.tsx` (Test Bench) shows a Free
  tier/Credit-subsidized badge with the limitations note as a tooltip.
- **Workstream C (saved model preferences)**: New `ModelPreference` model — organization-level
  default plus an optional per-project override, enforced one-per-scope via Postgres partial
  unique indexes (a plain `@@unique` would not have worked since Postgres treats multiple NULLs as
  distinct). **Advisory only**: deliberately never read by `GatewayService`'s own request
  handling — the gateway still only ever uses the `model` the caller's request body actually
  contains. Wired into the Test Bench as a pre-fill default plus a "set as this project's default"
  action.
- **Workstream D (cost/fallback protection)**: No new financial engine; preferences cannot
  influence reservation/settlement/attribution by construction (they are never read by that code).
  `setPreference` rejects any UNKNOWN model outright. Reconfirmed (not re-built): no fallback
  mechanism exists anywhere in the gateway, so "never silently fall back" has nothing to violate.
- **Workstream E (tests)**: `test/model-preferences.spec.ts` — 14 tests (preference CRUD,
  org/project precedence, UNKNOWN rejection, tenant isolation, idempotent replace, classification
  unit tests). Full backend suite after this phase: **1,052 passed, 0 failed, 120 skipped** (one
  transient parallel-worker ECONNRESET flake in `test/sessions.spec.ts` on the first full run,
  gone on immediate re-run — the same known flake class documented in every prior session).
- **Docker verification**: both images rebuilt; backend came up healthy (frontend could not be
  restarted this round — port 3000 was held by an unrelated, already-running host Node process
  from outside this session, not torn down since it wasn't started by this work and the user
  wasn't asked; the frontend's own `next build --webpack` passed locally regardless). Against the
  rebuilt backend: registered a disposable test org, confirmed the extended `GET /api/v1/pricing`
  response and the new `GET /api/v1/pricing/status` endpoint (both UNKNOWN and known-model cases),
  confirmed `PUT /api/v1/model-preferences` rejects an unknown model, confirmed org-level save →
  project-level override → correct precedence in `GET /api/v1/model-preferences` (with and without
  `projectId`) → `GET /api/v1/model-preferences/all` listing both rows correctly. Test data removed
  afterward via scoped single-table deletes (`model_preferences`, `projects`, `users`,
  `organizations` for that one disposable org only — `audit_log` never touched).

## Phase 6 detail: what came from outside this session

Before Phase 6 began, the working tree already contained `founder/status-update-2026-12-03.md`
and `founder/panel/results-update-2026-12-03.md` (plus modifications to `founder/pitch.md`,
`founder/idea.md`, `founder/customer.json`, and the full `founder/panel/` tree) — a reassessment
against the Milestone 2A status that happened outside this session's own turns. That reassessment
states a panel re-run already occurred: **"December 3: 7/20 buy, 35%, up from 4/20 (December 2)"**,
with the remaining major objection being that only Gemini is live-verified. This session's Phase 6
work (`founder/beta/*.md`) treats those numbers as the existing, real baseline — it does not
re-run `/founder-consumer` or `/founder-competitors` again, consistent with
`results-update-2026-12-03.md`'s own recommendation that a *further* re-run only makes sense once
the pitch changes again (e.g., once MCP and/or another provider go live), not every session.

## Overall remaining risks (be honest)

1. **2 of 4 providers still have no verification at all (OpenAI, Anthropic)** — purely
   credential-blocked, flagged in every milestone, unchanged by anything engineering can do
   without the user supplying keys. **2026-12-04 correction**: Groq is now reported as
   API-level verified (auth + real completion succeed against Groq's own API) but not yet
   gateway-level verified (reservation/settlement/streaming/attribution through
   `GatewayController`/`GatewayService` has not been run for it) — this session's own direct
   check of `server/.env`'s current key still got `401`, a discrepancy recorded in
   `RELEASE_BLOCKERS.md` item 8 rather than resolved silently. Only Gemini has completed both
   layers.
2. **MCP not yet verified against a real third-party client over a real network** — now verified
   against the actual rebuilt Docker container (not just the host-compiled backend), via the
   SDK's own client/server pair, and via a real UI (the new MCP Keys panel); still missing a
   genuine external client (Claude Desktop) connecting over a network, since no reachable
   non-localhost deployment exists.
3. **No staging/production environment exists** — every "Docker-verified" claim in this and prior
   milestones is a local Docker Compose stack, never a reachable staging deployment.
4. **Consumer validation remains simulated** — the 7/20 panel result is a simulated buyer panel,
   not real agency conversations; `founder/beta/AGENCY_VALIDATION_PLAN.md` proposes the real
   version of this but it has not been executed.
5. **Remaining `npm audit` findings require major version bumps** (NestJS core v10→v12, zod v3→v4,
   `@nestjs/cli`'s webpack/tmp dependency chain) — deliberately deferred this session rather than
   forced through with `--force`, since a NestJS major-version upgrade needs its own dedicated
   regression pass across the whole backend, not a rushed fix inside an unrelated session. The
   critical vulnerability found (`cross-spawn`, Windows command injection) is fixed.

## This session's additions beyond the original mandate scope

- `npm audit fix` (non-breaking): fixed a critical vulnerability, confirmed via full build + test
  suite (1033/1033 passing).
- MCP requests/tool-calls wired into the existing `MetricsService` (closing the Phase 4.5 gap).
- A dashboard "MCP Keys" panel (`client/components/keys/McpKeysPanel.tsx`) — create/list/revoke
  with one-time secret reveal, closing the Phase 4.6 gap. Frontend typecheck/lint/build all pass;
  live-verified (key creation) against the rebuilt Docker container.

## 2026-12-04, provider status correction

Reported: Gemini and Groq successfully tested; OpenAI and Anthropic pending. Gemini's status is
unchanged (full gateway-level verification). Groq's is a genuine upgrade from "not verified" to
"API-level verified" (auth + real completion against Groq's own API) — **not** yet equal to
Gemini's gateway-level (reservation/settlement/streaming/attribution) verification, which no
session has run for Groq. This session's own direct check of `server/.env`'s current
`GROQ_API_KEY` returned `401 invalid_api_key`, recorded as a discrepancy rather than silently
resolved — see `RELEASE_BLOCKERS.md` item 8 and `docs/release/BETA_READINESS_REPORT.md`'s
"provider status correction" section for the full matrix and reasoning. No source code changed;
no claim of "all four providers verified" is made anywhere. Verdict: **CONDITIONAL GO, unchanged.**
