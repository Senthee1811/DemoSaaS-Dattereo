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

1. **3 of 4 providers still have no live verification** — purely credential-blocked, flagged in
   every milestone (now six sessions running), unchanged by anything engineering can do without
   the user supplying keys.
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
