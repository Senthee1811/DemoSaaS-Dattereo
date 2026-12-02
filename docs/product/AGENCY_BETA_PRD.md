# Agency beta — product requirements (Phase 3 design input)

**Confirmed via `server/prisma/schema.prisma`:** today's hierarchy is flat —
`Organization` → `Project[]` directly, with `budgetMonthly`/`budgetWeekly` living on `Project`.
There is no `Client` model, no client↔project join, and no client-scoped budget anywhere. The
roadmap's conditional instruction ("introduce a Client entity only if the existing schema cannot
represent the relationship cleanly") is answered: it cannot. This is net-new modeling work.

## Target hierarchy (from the roadmap, unchanged)

```
Agency Organization
  └── Clients
       └── Client Projects
            ├── Gateway Keys
            ├── Budgets
            └── Attributed Requests
```

Existing `Organization` and `Project` remain the foundation; add a `Client` model with a
one-to-many relation to `Project` (a `clientId` FK on `Project`, nullable during migration so
existing projects without a client association keep working).

## Client management (minimum viable)

Create, edit, archive a client; associate/re-associate projects; view client-specific usage and
budget status; surface projects with no client association (so nothing silently falls through
unattributed). Archiving a client must never cascade-delete historical financial records —
preserve usage history exactly as the roadmap requires.

## Trusted attribution

Source of truth: `Gateway Key → Project → Client → Organization`, entirely server-derived.
Never accept a client-supplied client/project ID as attribution truth — this is the same
principle the existing tenant-isolation code already follows correctly elsewhere in the codebase
(confirmed solid by this session's audit), so extend the pattern rather than inventing a new one.

## Client/project budget controls

Extend the existing Redis atomic-reservation engine (confirmed solid, no double-charge or
overspend found) with an additional scope rather than building a second budget system. Before
forwarding a request: authenticate the gateway key → resolve project → resolve client → compute
estimated reservation → evaluate org/client/project scopes → reserve atomically → reject on
admission failure → forward only after success. New tests needed specifically for overlapping
scopes (e.g. client budget and project budget both present) to make sure they can't produce
inconsistent accounting.

## Client cost reports

Minimum fields: client, project, period, provider, model, request count, input/output tokens,
actual provider cost, estimated cost where applicable, reconciliation status, unattributed
usage. CSV export first; a printable report later, from the same verified data — never a
separate, divergent calculation.

Keep provider cost and client billable amount as explicitly separate fields from day one (even
before any rate-card feature exists), so a future markup feature doesn't require retrofitting the
schema.

## Not building in the initial beta

Automatic invoice issuance, external accounting-system writes, rate-card UI (track the field,
don't build the feature yet).
