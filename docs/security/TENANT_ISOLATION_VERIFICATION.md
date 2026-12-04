# Tenant Isolation Verification (Milestone 1C Phase 4; extended in Milestone 2A)

> **Milestone 2A addendum**: the new agency-Client layer (`ClientsService`, `Project.clientId`,
> `Request.clientId`/`RequestAttempt.clientId`) follows the exact same org-scoped pattern audited
> below — every lookup is `findFirst({ where: { id, orgId } })` or the AND-filter shape, never a
> bare `findUnique` trusted after the fact. Specifically verified (automated, `test/tenant-isolation.spec.ts`):
> - Org B cannot read, update, or archive org A's client (404).
> - A project cannot be assigned a client from another organization, even when the project itself
>   belongs to the caller's own org (`assignProjectClient` checks the CLIENT's orgId independently
>   of the project's) — this is the one genuinely new cross-entity check this milestone introduced,
>   and it's covered explicitly since it's not just "does this id belong to my org" but "do BOTH
>   ids belong to my org."
> - Org B cannot assign any client to org A's project.
> - Reassigning a project's client never touches the `requests` table (proven with a prisma stub
>   that has no `request` model at all — the service would throw, not silently succeed, if it ever
>   tried).
> - Org B's client list and `/audit/export?clientId=` never include org A's clients or data; a
>   foreign `clientId` on export is rejected (400), not silently ignored.
>
> Everything below this line is the original Milestone 1C Phase 4 report, unmodified.

## Auth plumbing (how org/user scoping actually reaches a request)

- Global guard `JwtAuthGuard` (`src/modules/auth/guards/jwt-auth.guard.ts`) requires a valid JWT on
  every route unless `@Public()`. Role checks are `RolesGuard` + `@Roles(...)`.
- `JwtStrategy.validate()` → `AuthService.validateUser(payload)` returns `AuthenticatedUser {
  id, email, name, role, orgId, sessionId }`, attached as `request.user`. Every controller reads
  `@CurrentUser() user.orgId` — never a client-supplied org id.
- **There is no guard/interceptor that validates a path/query/body-supplied resource id against
  `user.orgId` automatically.** That check is manual, per service method. A shared helper exists
  for one shape of it: `src/common/tenant.ts: assertProjectInOrg(prisma, projectId, orgId)` — used
  in `keys.service.ts` and `alerts.service.ts`. Everywhere else, scoping is ad hoc: either
  `findFirst({ where: { id, orgId } })` directly, or the "AND-filter" pattern
  `where: { project: { orgId }, ...(projectId ? { projectId } : {}) }` (safe because Prisma ANDs
  these terms — a foreign `projectId` plus the caller's own `orgId` constraint yields zero rows,
  never someone else's data).

A full repo-wide audit of every org-scoped controller/service (projects, keys, team, audit,
insights, analytics, notifications, alerts, billing, gateway) found this pattern applied
**correctly everywhere it was used** — no endpoint was found returning or mutating another
organization's data. The risk this milestone addresses is not a found vulnerability; it's that
almost none of these checks had a regression test, so a future refactor could silently reintroduce
one with nothing to catch it.

## What was tested, and how

### A. Live, against the real running Docker container (`docker-compose.yml` stack: postgres,
redis, backend, frontend — all healthy)

Registered two brand-new, disposable test organizations via the public `/auth/register` endpoint
(`idor-test-orga@example.test` / `idor-test-orgb@example.test` — deleted from the database after
testing; no existing data was touched). Using Org A's real resource IDs and Org B's real session
token:

| Attack | Endpoint | Result |
|---|---|---|
| Update another org's project by ID | `PATCH /api/v1/projects` | **Blocked**: 404 `"Project <id> not found in this organization"`, project unmodified |
| List projects (should not see Org A's) | `GET /api/v1/projects` | **Blocked**: Org B's list was empty |
| Delete another org's gateway key by ID | `DELETE /api/v1/keys?id=&type=GATEWAY` | **Blocked**: 404 `"Key not found"` |
| List keys (should not see Org A's) | `GET /api/v1/keys` | **Blocked**: Org B's list was empty |
| Change another org's member's role | `PATCH /api/v1/team` | **Blocked**: 404 `"Member not found"` |

This is real evidence against the actual deployed code path (HTTP → guard → controller → service →
Postgres), not a mock. Separately ran a genuine non-streaming gateway request through this same
live stack (real Gemini call, real budget reservation/settlement) — see
`docs/engineering/PROVIDER_DEPLOYMENT_VERIFICATION.md` for that evidence.

### B. Automated regression suite: `server/test/tenant-isolation.spec.ts` (new, 7 tests)

Written to cover the specific gaps a dedicated audit found — **not duplicating** cross-org tests
that already existed:
- `AuditService.reconcileAttempt` cross-org: already tested in `test/financial-governance.spec.ts`
  (`"another organization's attempt is a 404 and is not modified"`).
- `RecommendationsService.decide` cross-org: already tested in `test/insights-services.spec.ts`
  (`"another organization's recommendation is a 404 and is not modified"`).
- Notification channels/deliveries cross-org: already tested in `test/notification-security.spec.ts`
  (`"every channel operation on another organization's channel id is a 404..."`,
  `"another organization's delivery id cannot be retried"`).

New coverage added, for routes that had **zero** prior cross-org tests:

| Service.method | Prior coverage | New test |
|---|---|---|
| `OrganizationsService.updateProject` | None at all — no test file referenced this service | Org B given Org A's real project id → `NotFoundException`, no mutation; Org A's own update still works |
| `KeysService.revokeKey` (PROVIDER + GATEWAY) | Only the generic `assertProjectInOrg` helper and same-org audit-write happy paths | Org B given Org A's real key id (both types) → `NotFoundException`, `delete` never called |
| `KeysService.listKeys` | None | Org B's listing is empty while Org A's isn't, same fixture data |
| `TeamService.updateRole` | Only a same-org happy-path test (audit-log coverage) | Org B's actor given Org A's real user id → `NotFoundException`, `update` never called |
| `AlertsService.markAsRead` | Only the test-alert path (`triggerTestAlert`) had a cross-org test | Org B given Org A's real alert id → `NotFoundException`, `isRead` unchanged; Org A's own call still works |
| `AnalyticsService.getDashboardAnalytics` | No test file existed for this service at all | Every underlying Prisma call's `where` clause is captured and asserted to carry the caller's own `orgId` — even when the caller supplies another org's real `projectId` — proving the AND-safety property structurally, not just for one fixture |

**These tests are not tautological** — verified by temporarily removing the ownership check in
`OrganizationsService.updateProject` (`if (!existing)` instead of
`if (!existing || existing.orgId !== orgId)`) and confirming the corresponding test fails with the
real rejected-data leak visible in the assertion diff, then restoring the file from an untouched
backup (confirmed via `git diff` showing no residual change).

## Known gaps not closed this session (lower priority — code already looks safe, just untested)

Found by the same audit, listed so they aren't silently dropped:

- `/audit`, `/audit/attempts`, `/audit/export` and `/insights/*` query-parameter filters
  (`projectId`, `gatewayKeyId`) use the AND-safe pattern correctly but don't have an explicit
  regression test pinning "a foreign org's real projectId returns empty, not that org's data" for
  each individual route (only the shared helpers and the mutation endpoints above are pinned).
- `NotificationsService.deliveries(channelId=)` and `markRead(ids=)` — the *read/bulk-update* paths
  (as opposed to the single-channel mutation paths already tested) don't have an explicit
  cross-tenant regression test.

None of these were found to actually leak data in this audit — they're testing debt, not known
vulnerabilities. Recommend closing them opportunistically, not as a beta blocker.

## Acceptance against this milestone's criteria

- Cross-organization access is rejected via existing API conventions (404, matching the pattern
  used everywhere in this codebase) — confirmed both live and by automated test.
- No foreign resource data was returned in any live attack scenario.
- No foreign resource was modified or deleted in any live or automated attack scenario.
- Existing same-organization operations continue working (asserted in both the live run and the
  automated suite, e.g. Org A's own project update after Org B's rejected attempt).
- Regression tests are automated and repeatable (`server/test/tenant-isolation.spec.ts`, part of
  the normal `npm test` run, no live infrastructure required).
