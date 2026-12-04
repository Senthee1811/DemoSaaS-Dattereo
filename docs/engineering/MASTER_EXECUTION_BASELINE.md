# Master Execution Baseline (Phase 0)

Audited 2026-12-03, continuing directly from Milestones 1A-2B (streaming, provider verification,
tenant isolation, agency/client attribution + billing markup — all already implemented and tested
in this working tree, see `RELEASE_BLOCKERS.md` for the full history). This document is the
baseline for the new mandate's Phases 1-6 (MCP integration, final engineering closure, beta
readiness, beta pitch).

## 1. Architecture (confirmed, not re-derived)

- **Frontend**: Next.js 16 App Router, React, TypeScript, Tailwind (`client/`).
- **Backend**: NestJS, TypeScript (`server/`).
- **Database**: PostgreSQL via Prisma (`server/prisma/schema.prisma`).
- **Cache/queues**: Redis (atomic Lua-scripted budget reservation) + BullMQ (ledger/anomaly jobs).
- **Gateway**: OpenAI-compatible, `server/src/modules/gateway/`, four provider adapters (OpenAI,
  Anthropic, Gemini, Groq) under `gateway/adapters/`, raw `fetch`-based (no provider SDKs).
- **Deployment**: `docker-compose.yml` (postgres, redis, backend, frontend), each with health
  checks; backend's `CMD` runs `prisma migrate deploy` before boot.

## 2. Existing modules (backend)

`auth`, `organizations` (projects), `clients` (new, Milestone 2A/2B — agency clients, budgets,
markup), `keys` (provider + gateway keys), `gateway` (the proxy itself), `budget` (Redis atomic
reservation engine), `pricing`, `audit` (ledger + CSV export + request-attempt reconciliation),
`analytics`, `insights` (recommendations/forecast/investigation/model-comparison), `alerts`,
`notifications`, `team`, `billing` (Stripe), `encryption`, `redis`, `anomaly`, `metrics`, `health`.

## 3. Authentication model (what MCP must plug into)

- Global `JwtAuthGuard` (`src/modules/auth/guards/jwt-auth.guard.ts`) + `RolesGuard` applied via
  `APP_GUARD`. Every route requires a valid JWT unless `@Public()`.
- `AuthenticatedUser { id, email, name, role, orgId, sessionId }` is attached to `request.user` by
  `JwtStrategy.validate()` → `AuthService.validateUser(payload)`. Controllers read
  `@CurrentUser() user.orgId` — **never** a client-supplied org id.
- A second, separate credential type exists for the gateway specifically: SpendGuard gateway keys
  (`sg_live_*`/`sg_test_*`, `GatewayApiKey` model, resolved in `gateway.controller.ts`) — these
  authenticate gateway *traffic* (chat completions), not dashboard/API access, and carry no user
  identity or role, only a project (and now, via `Client`, an org/client) scope. **This is not a
  suitable MCP credential** (no role, no revocation UI beyond key deletion, scoped to one project).
- There is no existing concept of a long-lived, user-facing "API token" distinct from the JWT
  access/refresh pair and the gateway key. **MCP needs its own credential type** (Phase 1 decision
  below) rather than reusing either of the above as-is.

## 4. Financial request lifecycle (unchanged by this mandate — MCP must only ever READ it)

`Gateway Key/Session → Project → Client (optional) → Budget Reservation (Redis, atomic, multi-
bucket: project + key + client) → Provider Call → Settlement (idempotent) → Ledger Persist
(Postgres `requests`/`request_attempts`) → Anomaly Enqueue (BullMQ)`. Fully covered by existing
tests (`test/gateway-financial.spec.ts`, `test/gateway-streaming.spec.ts`,
`test/budget-redis.spec.ts`, `test/client-billing.spec.ts`, etc.) — MCP tools must call into the
existing `OrganizationsService`/`ClientsService`/`AnalyticsService`/`InsightsService` read paths,
never query Prisma directly from an MCP handler (same discipline as every existing controller).

## 5. Security controls already in place

Encryption key rotation, Stripe entitlement enforcement, append-only audit log (DB-level
trigger), DTO validation (class-validator + global `ValidationPipe`), org-scoped queries
throughout (audited twice this engagement — see `docs/security/TENANT_ISOLATION_VERIFICATION.md`
— no confirmed IDOR anywhere in the codebase). MCP tools must follow the exact same org-scoping
discipline: resolve `orgId` from the authenticated MCP credential, never from a tool argument.

## 6. Provider verification status (unchanged, re-confirm only if credentials change)

| Provider | Status |
|---|---|
| Gemini | Live-verified, Docker-verified (non-streaming + streaming, real cost/settlement) |
| OpenAI | Implemented, mocked-tested; live blocked — `server/.env` key still expired as of last check |
| Anthropic | Implemented, mocked-tested; live blocked — key still rejected |
| Groq | Implemented, mocked-tested; live blocked — key still rejected |

No action taken on credentials this session (external dependency, not re-askable per the mandate's
own rule against repeatedly prompting for secrets).

## 7. Test and build status (re-verified this session)

- Full backend suite: 1019/1020 passing in the full run, 1 transient flake in
  `test/security.spec.ts` (passes cleanly in isolation — same documented parallel-worker timing
  class as the already-resolved `provider-errors.spec.ts` flake; not a regression, not touched by
  any change in this working tree).
- Backend build (`nest build`): passes.
- Frontend build (`next build --webpack`) + `tsc --noEmit` + `eslint`: pass (last verified during
  Milestone 2B).
- Docker: all four containers (postgres, redis, backend, frontend) rebuilt and healthy as of this
  session (they had exited from an idle/sleep gap between sessions; restarted cleanly, confirming
  no state corruption).

## 8. Documentation state

`RELEASE_BLOCKERS.md` and `docs/product/FEATURE_TRUTH_MATRIX.md` are current through Milestone 2B.
`docs/engineering/AGENCY_CLIENT_ATTRIBUTION.md`, `docs/engineering/PROVIDER_DEPLOYMENT_VERIFICATION.md`,
`docs/security/TENANT_ISOLATION_VERIFICATION.md` exist and are accurate as of their last update.

## 9. Outside this session's own work (preserve, do not redo)

New `founder/` files appeared in the working tree during a gap in this session (external activity,
not generated by this session): `founder/status-update-2026-12-03.md`,
`founder/panel/results-update-2026-12-03.md`, and modifications to `founder/pitch.md`,
`founder/idea.md`, `founder/customer.json`, and the entire `founder/panel/` tree (panel/personas/
briefs/answers/results). These represent a founder-board/consumer-panel reassessment already
performed against the Milestone 2A status. **Phase 6 of this mandate should read and build on these
files, not re-run `/founder-consumer` or `/founder-competitors` redundantly** — `results-update-
2026-12-03.md` explicitly says those commands were *not* re-run and recommends doing so only if a
fresh buyer-reaction test against the updated (streaming + security + agency pivot) pitch is
wanted. That remains a live option for Phase 6, flagged there, not assumed away.

## 10. No existing MCP implementation

Confirmed by direct search: no `@modelcontextprotocol/*` dependency in either `package.json`, no
file or directory matching `*mcp*` anywhere in the repo outside `node_modules`. Phase 1 starts from
a clean slate.

## 11. Outstanding defects

None found. No known cross-tenant IDOR, no known financial double-charge/under-charge path, no
known security regression. The only outstanding gaps are environment-external (3 of 4 provider
credentials; no staging environment exists to verify beyond local Docker Compose).

## 12. Uncommitted work preserved

Confirmed via `git status` at the start of this phase: all prior milestones' changes (streaming,
tenant isolation, agency/client, billing markup) remain uncommitted and untouched; the external
PR #18 merge on `main` remains intact; the new `founder/` changes from outside this session are
present and will be preserved, not discarded.
