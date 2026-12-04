# Agency/Client Financial Attribution (Milestone 2A)

## Hierarchy

```
Organization → Client → Project → GatewayKey → Request → Financial Records
```

`Client` sits between `Organization` and `Project`. `Project.clientId` is nullable: every project
that existed before this milestone, and any project an agency chooses not to attribute, is
`clientId: null` ("unattributed"), never guessed or auto-assigned.

## Server-side trusted attribution

`gateway.controller.ts` resolves `clientId` the same way it already resolved `orgId`/`projectId`:

- **Gateway-key path**: `gatewayApiKey.findUnique({ include: { project: { select: { clientId:
  true } } } })` — the key's own project decides the client, exactly like it already decides the
  org.
- **Dashboard-session path**: `project.findFirst({ where: { id, orgId: user.orgId }, select: {
  clientId: true } })`.

Neither path reads `clientId` from the request body, a header, or anywhere else client-supplied.
`GatewayChatRequest.clientId` is populated only by the controller, before `GatewayService` ever
sees the request.

## Immutable admission-time snapshot

`Request.clientId` and `RequestAttempt.clientId` are written once, at creation
(`logSuccessfulRequest`, `logBlockedRequest`, `recordFailedAttempt` in `gateway.service.ts`), from
`GatewayChatRequest.clientId` — never updated afterward, and never re-derived from the project's
*current* client assignment. Reassigning a project's client
(`ClientsService.assignProjectClient`) only ever writes to the `projects` table; it has no code
path that touches `requests` or `request_attempts`. So:

- January: Project A → Client X. January's requests persist with `clientId: X`.
- February: Project A reassigned to Client Y. February's requests persist with `clientId: Y`.
- January's requests still say `clientId: X` when read back in March — their own write never
  changes, and nothing re-joins them through the project's current assignment.

Reporting (`ClientsService.getClientSpend`, the CSV export's `clientId` filter) always filters on
this captured column, never on `project.clientId`, which is exactly what makes the above true
rather than an untested claim.

## Financial integration — no second engine

Client budgets plug into the *existing* Redis atomic-reservation Lua scripts as one more bucket,
alongside the project and gateway-key buckets that already existed:

- `RedisService.clientMonthBucket(clientId, cap, at)` — identical shape to the existing
  `keyMonthBucket`/`projectMonthBucket`.
- `BudgetService.reserveCapacity(projectId, requestId, maxEstimatedCost, gatewayKey?, clientId?)`
  re-reads the client's `budgetMonthly`/`isActive` from the database (never trusts a caller-
  supplied cap, same as it already does for the project), and adds a `clientMonthBucket` to the
  `buckets` array sent to `reserveHold` **only when** the client has an active, configured budget.
  A client with no configured budget contributes no bucket at all — no cap, by design.
- `reserveHold`/`settleHold`/`releaseHold` already accepted an arbitrary array of buckets (that's
  how the project+key combination already worked) — the client bucket needed no change to that
  Lua-script layer, confirming the Phase 0 audit's finding that no architectural blocker existed
  here.
- The reservation's `hold.buckets` (captured once, at admission) is what settlement/release touch
  — never a freshly re-derived client bucket — so a client budget change or a project reassignment
  mid-flight cannot retroactively alter an in-progress request's accounting.

Verified against a real (throwaway) Redis container, not mocked: concurrent reservation races,
idempotent settle/release, an archived client's budget being correctly ignored, and project+key+
client caps all binding correctly in combination (`server/test/budget-redis.spec.ts`).

## Reporting and CSV export

`ClientsService.getClientSpend(orgId, clientId, from?, to?)` aggregates in the database
(`request.aggregate`/`groupBy`), never loads rows into application memory, and reports: total
requests, total cost, total tokens, a breakdown by provider/model, a breakdown by project, and how
many of the summed requests used an *estimated* (not provider-confirmed) usage figure — visible
separately, never folded into "actual" cost.

`/audit/export` gained an optional `clientId` query parameter. Per the CSV backward-compatibility
contract already enforced by `test/api-compat.spec.ts`, the new `Client Name` column is **appended
at the end** — every pre-existing column keeps its position. A request with no client attribution
exports as `"Unattributed"`, never a blank cell or a guess.

## Known limitations

- Client-level budgets are hard caps only (reject before upstream execution) when configured, as
  the product decision in the milestone brief specifies; there is no soft/alert-only mode for
  clients (projects already have that distinction via `budgetHardBlockEnabled`; clients do not).
- No client-facing portal, invitations, or external client accounts (explicitly out of scope).
- No agency billing/markup calculation — this milestone reports actual provider cost only, never
  a billable amount; that distinction is preserved everywhere (see `getClientSpend`'s
  `totalCostUsd`, never an "invoice amount").
- Historical requests from before this migration are `clientId: null` ("unattributed") and are
  never backfilled with a guess, even when a project they belonged to has since been assigned to a
  client.
