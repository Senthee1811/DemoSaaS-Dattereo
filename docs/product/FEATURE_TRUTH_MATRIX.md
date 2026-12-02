# Feature truth matrix (Phase 0)

Grounded in the repo-wide audit run this session (ponytail-audit, read-only, file:line evidence)
plus one direct schema check (`server/prisma/schema.prisma`). Classification key: **Implemented
& tested** / **Implemented, not live-validated** / **Partially implemented** / **Missing** /
**Broken** / **Blocked**. Confidence: **verified-in-code** (the audit agent read the actual
source) / **doc-claim-only** (repeated from an existing doc, not independently re-verified this
pass) / **contradicted** (a doc claims one thing, the code does another).

| Area | Status | Confidence | Evidence |
|---|---|---|---|
| Gateway request lifecycle (non-streaming) | Implemented & tested | verified-in-code | `server/src/modules/gateway/gateway.controller.ts`; audit found the money-handling core "unusually well engineered and well tested" |
| **SSE / streaming gateway** | Implemented & tested (automated-test verified; not live-provider or deployment verified) | verified-in-code | `gateway.controller.ts` branches `stream: true` into `gatewayService.processChatCompletionStream`, which reuses reservation/settlement/ledger via the shared `finalizeCompletion` and settles exactly once across every termination path. All four adapters (`openai`, `groq`, `gemini`, `anthropic`) implement `executeStream`. `test/gateway-streaming.spec.ts` + `test/provider-streaming-contracts.spec.ts`, 48/48 pass. See `docs/engineering/STREAMING_IMPLEMENTATION_AUDIT.md`. |
| Redis budget reservation (atomic pre-flight hold) | Implemented & tested | verified-in-code | Audit found no double-charge, overspend, or cross-org leak in this path; it's the strongest part of the codebase |
| Financial settlement / ledger | Implemented & tested | verified-in-code | Same as above — settlement and Stripe webhook idempotency were specifically checked and held up |
| **Financial ledger journal recovery** | Implemented & tested (streaming and non-streaming) | verified-in-code | Covered by the same settlement path for both; streaming's financial-integrity tests cover reservation-before-upstream, exactly-once settlement, disconnect/error partial-usage settlement, and overrun recording |
| Cost attribution (project-level) | Implemented & tested | verified-in-code | Part of the same verified gateway/settlement path |
| **Cost attribution (client-level, for re-billing)** | **Missing — no Client entity exists** | verified-in-code | `schema.prisma`: `Organization` → `Project` directly (1:many), budgets live on `Project` (`budgetMonthly`/`budgetWeekly`). No `Client` model anywhere. This is new work, not a gap in existing code — see `docs/product/AGENCY_BETA_PRD.md`. |
| Provider key encryption | Implemented & tested | verified-in-code | Envelope encryption (AES-256-GCM, per-row data key + master key), plaintext never stored. **Rotation gap fixed this session**: `decryptApiKey` now falls back through `ENCRYPTION_MASTER_KEY_PREVIOUS`, and `npm run reencrypt:keys` migrates rows onto the current key (`test/encryption-key-rotation.spec.ts`, 4/4 pass). IV length is still 16 bytes, not the standard 12 (not insecure, just non-standard, left as-is — out of scope for this pass). |
| Auth / RBAC | Implemented & tested | verified-in-code | Password hashing (PBKDF2-SHA512, 100k iterations) works; a listed `argon2` dependency is never actually used — dead weight or a dropped intent, pick one |
| **Tenant isolation** | **Implemented, but with no regression test for cross-org access (IDOR)** | verified-in-code | Every sensitive service checked (`keys.service.ts`, `team.service.ts`, insights/analytics) correctly re-verifies org ownership of a client-supplied id — genuinely solid code. But `server/test/security.spec.ts` only tests session/login isolation, not "org A requests org B's resource and gets refused." Correctness currently rests on manual review, not a test that would catch a regression. |
| **Audit logging — coverage** | Implemented & tested | verified-in-code | Budget overrides, session/login events, **and now** key create/revoke (`keys.service.ts`) and role/invite changes (`team.service.ts`) all write an `AuditLog` row, each guarded so a logging failure never blocks the real action (`test/key-team-audit-coverage.spec.ts`, 6/6 pass). |
| **Audit logging — immutability** | Implemented & tested | verified-in-code | Migration `20261202120000_audit_log_immutable` adds DB-level triggers blocking any UPDATE (except the `request_id` → NULL the `Request` FK's own `onDelete: SetNull` performs) and all DELETEs. Verified against the real dev Postgres, including that the legitimate FK path still works (`test/audit-log-immutable.spec.ts`, 3/3 pass). "Append-only" is now an enforced guarantee, not a convention. |
| **Stripe billing — webhook handling** | Implemented & tested | verified-in-code | `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, and `invoice.payment_failed` are all handled, updating `Subscription.status` by `stripeSubscriptionId` (`test/billing-webhook.spec.ts`, 17/17 pass). |
| **Stripe billing — entitlement enforcement** | Implemented & tested | verified-in-code | `BillingService.assertEntitled(orgId)` blocks the gateway for an org with a lapsed subscription; an org with no subscription row (every current beta org) is unaffected, matching the free-beta policy exactly. Wired into `gateway.controller.ts` before any upstream call. |
| Input validation | Implemented & tested | verified-in-code | Global `ValidationPipe` now covers all 4 previously-untyped endpoints via real DTOs (`audit.dto.ts`, `insights.dto.ts`, `notifications.dto.ts`; `test/untyped-endpoints-validation.spec.ts`, 4/4 pass). `create`/`updateChannel` remain plain interfaces by design (polymorphic `config`), same as the gateway's chat body. |
| Pricing catalog | doc-claim-only | doc-claim-only | Not independently re-verified this pass (the Phase 0 fork that would have checked this was interrupted by a rate limit mid-task — see note at the end). Existing docs (`FINANCIAL_RECONCILIATION.md`, `BUDGET_ENFORCEMENT_AND_PROVIDER_CONTRACTS.md`) describe a pricing-freshness design; not re-verified against code this pass. |
| Analytics / reporting (existing, project-level) | doc-claim-only | doc-claim-only | Not re-verified this pass. |
| Test infrastructure | Implemented, real coverage on the financial core | verified-in-code | Audit explicitly found the money-handling tests solid; gaps noted are specific (cross-org IDOR test, the 4 unvalidated endpoints), not systemic. |
| Docker deployment | doc-claim-only | doc-claim-only | Not re-verified this pass; `DEPLOYMENT_CHECKLIST.md` exists and was not re-read against the actual compose files this pass. |

## What this means for Phase 1 planning

The roadmap's Phase 1 (SSE streaming + financial settlement) and Phase 2 (security/audit/tenant
isolation) line up exactly with what's actually broken or missing here — this isn't a new
discovery, it confirms the roadmap picked the right first two phases. The **encryption key
rotation gap** and the **Stripe entitlement-enforcement gap** are two concrete, previously
un-named items that should be added explicitly to `RELEASE_BLOCKERS.md` (done — see that file)
since neither was named in the pasted roadmap's own blocker table, but both are real and both
are cheap to fix relative to streaming.

## Not re-verified this pass (say so plainly, per Phase 0's own rule)

Pricing-catalog freshness, BullMQ job processing beyond the gateway settle path, the
anomaly-detection module's math, the model-catalog sync script, the full `client/` Next.js
frontend beyond earlier spot checks, CI workflow details, and whether any tests actually pass
when run (the audit read tests, it did not execute them). The dedicated Phase 0 fork that would
have covered more of this (agency schema feasibility, evidence matrix, additional docs) was
interrupted mid-task by an account-wide rate limit; its partial work is saved and can be resumed.
