# Agent-Assisted Setup (Phase 4.5, Part A)

## A1 — Audit of existing onboarding (what already existed before this phase)

Before any design work, the repository was read, not assumed. SpendGuard already had a complete,
production-quality guided setup wizard:

- `client/app/onboarding/page.tsx` — a 5-step wizard: **Workspace** (org name) → **Provider Vault**
  (pick a provider, paste a key, live-test it via `POST /api/v1/keys/provider/test`, or explicitly
  skip) → **Project Budget** (project name, monthly cap, fail-closed hard-block toggle) →
  **SDK & Verify** (creates the project, stores the provider key, issues a one-time-reveal gateway
  key, shows copy-paste curl/Python/Node snippets, and runs a REAL request through the gateway with
  the issued key to verify the integration end-to-end) → **Activated** (a status summary and a
  "Launch Console" CTA that marks onboarding complete).
- `client/components/onboarding/WelcomeModal.tsx` + `client/components/tour/ProductTour.tsx` — a
  first-login modal offering either the wizard above or a 9-step interactive product tour of the
  dashboard itself.
- `client/lib/onboarding.ts` — the single completion check (`hasCompletedOnboarding`,
  `destinationAfterTour`) used everywhere else in the app; a localStorage flag OR "org already has
  a project" both count as done, so a returning user on a new device is never sent back through
  setup.

Mapped against this mandate's required flow (org config, provider connection, client creation,
project creation + client assignment, gateway-key creation, budget configuration, application
integration instructions, test request verification, final setup summary):

| Required step | Already covered? | Where |
|---|---|---|
| Org configuration | Yes | Step 1 |
| Provider connection (+ live test) | Yes | Step 2 |
| Client creation | **No — gap** | n/a (the `Client` entity postdates this wizard) |
| Project creation + client assignment | Project: yes. Client assignment: **No — gap** | Step 3 |
| Gateway-key creation | Yes (automatic, one-time reveal) | Step 3→4 |
| Budget configuration | Yes (monthly cap + fail-closed hard block) | Step 3 |
| Application integration instructions | Yes (curl/Python/Node snippets) | Step 4 |
| Test request verification | Yes (a real gateway call with the issued key) | Step 4 |
| Final setup summary | Yes | Step 5 |

**Conclusion: the only real gap was client creation / project-to-client attribution** — because the
agency `Client` entity (Milestone 2A) was built after this wizard. Everything else the mandate asks
for already exists, was already built to a high standard, and must not be duplicated.

## A2–A5 — What was actually built (closing the one real gap, nothing else)

Per "inspect the actual repository and reuse existing architecture" and "no duplicate setup logic,"
the wizard's existing Step 3 (Project & Budget) gained one **optional** block, placed above the
project name field:

> "Bill this project to a client (optional)" — a checkbox, off by default so solo/internal
> workspaces never see agency concepts. When checked: pick an existing client from a dropdown
> (fetched live from `GET /api/v1/clients`) or type a new client's name. On submit, a new client is
> created first via the real `POST /api/v1/clients` (never fabricated), then its id is passed as
> `clientId` on the existing `POST /api/v1/projects` call — a parameter that endpoint already
> accepted (`organizations.service.ts`'s `createProject`), so no backend change was needed for this
> part at all. The Step 5 summary shows the resolved client name as a badge next to the project.

This is the entire Part A implementation: ~70 lines in one existing file
(`client/app/onboarding/page.tsx`), zero new backend endpoints, zero new UI surfaces, reusing the
Clients API built in Milestone 2A end to end (list, create, and the project's existing `clientId`
field).

### A3 — Security requirements: how the existing wizard (and this addition) already satisfy them

| Requirement | How it is satisfied |
|---|---|
| Never expose provider credentials to an ordinary AI conversation | There is no AI agent in this flow. It is a deterministic, hand-authored wizard with explicit form fields; a provider key is typed directly into a password-masked `<input>` and sent straight to the existing encrypted-storage endpoint. No LLM ever sees it. |
| Use secure application forms for secret entry | Step 2's provider-key field and the gateway-key reveal in Step 4 are both plain authenticated HTTPS form submissions to existing endpoints (`/api/v1/keys`), identical to the Key Vault page's own forms. |
| Never reveal existing provider credentials | The wizard only ever **writes** a new key (`POST /api/v1/keys`); it has no endpoint or code path that reads back a stored provider key's plaintext. |
| Require confirmation before creating or modifying important resources | Every creation (project, provider key, gateway key, now also client) happens on an explicit button press after the user has reviewed the values on screen — never silently or automatically. |
| Enforce organization-level authorization | Every call goes through `authFetch`, which attaches the caller's JWT; every backend endpoint it calls (`/api/v1/projects`, `/api/v1/keys`, `/api/v1/clients`) independently re-verifies `orgId` server-side (see `ClientsService.createClient`, `OrganizationsService.createProject`) — the wizard cannot bypass tenant isolation by construction. |
| Use existing application services | 100% of this work calls pre-existing REST endpoints; no new service, no parallel code path. |
| Log sensitive setup operations | Project/client/key creation all flow through the same services that already audit-log those actions elsewhere in the app (e.g. `key.provider.created`); no bypass was introduced. |
| Support cancellation and recovery from incomplete setup | Unchanged from the existing wizard: every step has a "Back" control, the provider-key step has an explicit "Skip for now," and `hasCompletedOnboarding` only flips once Step 5's "Launch Console" is pressed — an abandoned wizard leaves no half-applied state beyond whatever resources were explicitly created and confirmed up to that point (each of which is a real, usable resource, not a dangling placeholder). |
| Do not bypass existing permissions | No new auth path was added; the wizard runs as the logged-in user through the existing `@Roles`-guarded endpoints. |
| The MCP integration is read-only; do not silently turn it into a write-enabled server | Untouched by this phase. The wizard and MCP are unrelated systems; no code here touches `server/src/modules/mcp/`. |
| Write-capable agent actions must be a separate, explicitly authorized capability | N/A — no autonomous agent actions were introduced. The guidance to "prefer a guided wizard... over a fully autonomous AI agent" was followed by not building an AI agent at all: the existing wizard already is the guided, confirmation-gated flow this mandate asked for, and the one gap it had was closed the same way. |

## What was deliberately NOT built

- A new/parallel onboarding UI, route, or state-tracking mechanism — the existing one is complete
  and was reused as-is.
- Any LLM-driven "agent" that creates resources on the user's behalf — every action in this flow is
  a direct, user-initiated form submission, consistent with the mandate's explicit preference for a
  guided wizard over an autonomous agent.
- Client **budget/markup** configuration inside the wizard — the wizard creates a bare client (name
  only); budget and markup are configured afterward on the Clients page (`ClientsView.tsx`), exactly
  like a project's advanced settings aren't configured inline in the wizard either. Keeping the
  wizard to "the minimum to get a first request through" was a deliberate scope decision, consistent
  with "keep the dashboard focused and avoid unnecessary complexity" (the same principle applied in
  Part B).

## Verification

- Frontend typecheck (`tsc --noEmit`), ESLint, and `next build --webpack` all pass with this change.
- Live-verified against the rebuilt Docker container: the exact sequence the wizard performs
  (`POST /api/v1/clients` → `POST /api/v1/projects` with `clientId`) was run via real HTTP against
  `spendguard-backend`, returning a real client id and a project whose `clientId` is that client, and
  `GET /api/v1/clients/:id/spend` correctly reports `freeRequestCount: 0, totalRequests: 0` for the
  brand-new client (see Part B for what that field means). Test data was removed afterward via
  scoped, single-table deletes (never touching `audit_log`).
