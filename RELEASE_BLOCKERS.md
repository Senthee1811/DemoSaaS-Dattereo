# Release blockers — SpendGuard AI agency beta

Ranked most-blocking first. A blocker is only closed when its acceptance evidence exists — not
when code is written that looks like it should work. Status reflects this session's repo audit
(file:line evidence) plus the founder-pack research; see `docs/product/FEATURE_TRUTH_MATRIX.md`
for full detail per item.

| # | Blocker | Current status | Required evidence to close |
|---|---|---|---|
| 1 | ~~SSE/streaming unsupported~~ — **Fixed** | `gateway.controller.ts` branches on `stream: true` into `gatewayService.processChatCompletionStream`, which reuses the existing reservation/settlement/ledger path (via the shared `finalizeCompletion`) and settles exactly once regardless of which termination path (success, provider error, partial content, client disconnect) fires. All four adapters (`openai`, `groq`, `gemini`, `anthropic`) implement `executeStream`. Tests: `test/gateway-streaming.spec.ts` + `test/provider-streaming-contracts.spec.ts` (48/48 pass); full suite 991/1106 passing (1 pre-existing unrelated flaky timing test, 114 skipped). See `docs/engineering/STREAMING_IMPLEMENTATION_AUDIT.md` for the full trace and evidence. | Done for automated-test verification. Still open: live-provider call verification and reverse-proxy deployment verification (no proxy config exists in this repo to test against) |
| 2 | **Security/audit hardening incomplete** — *partially fixed* | ~~Audit log not enforced append-only at the DB level~~ — **Fixed**: migration `20261202120000_audit_log_immutable` adds triggers blocking any UPDATE (except the legitimate `request_id` → NULL from the `Request` FK) and all DELETEs on `audit_log`; verified against the real dev Postgres (`test/audit-log-immutable.spec.ts`, 3/3 pass). ~~Key rotation/role changes not logged~~ — **Fixed**: `key.provider.created/revoked`, `key.gateway.created/revoked`, `team.member.invited`, `team.member.role_changed` now write an `AuditLog` row, guarded so a logging failure never blocks the real action (`test/key-team-audit-coverage.spec.ts`, 6/6 pass). **Still open**: no cross-org IDOR regression test — named by 6 of 20 panel buyers (trust) as their reason to pass. | Remaining: a passing cross-org access test per sensitive resource type |
| 3 | ~~No encryption key rotation path~~ — **Fixed** | `EncryptionService` now tries the current master key then each key in `ENCRYPTION_MASTER_KEY_PREVIOUS` (decrypt-only) before giving up; `npm run reencrypt:keys` re-encrypts every stored secret under the current key. Files: `encryption.service.ts`, `config/configuration.ts`, `scripts/reencrypt-keys.ts`. Tests: `test/encryption-key-rotation.spec.ts` (4/4 pass). | Done — a rotation is now safe: old rows stay decryptable until re-encrypted, then the old key can be dropped |
| 4 | ~~Stripe billing tracked but never enforced~~ — **Fixed** | Webhook now handles `customer.subscription.updated/deleted` and `invoice.payment_failed`, updating `Subscription.status` by `stripeSubscriptionId`. A new `BillingService.assertEntitled(orgId)` blocks the gateway only for an org whose subscription exists and has lapsed — an org with **no** subscription row (every current beta org) is unaffected, by design, matching the beta policy. Files: `billing.service.ts`, `gateway.controller.ts`, `gateway.module.ts`. Tests: `test/billing-webhook.spec.ts` (17/17 pass). | Done — no behavior change for any current beta org; closes the gap for when billing goes live |
| 5 | **Agency/client attribution missing** | Confirmed via schema check: `Organization` → `Project` only, budgets live on `Project`. No `Client` entity exists — this is net-new modeling work, not a bug fix. | A `Client` entity (or equivalent) that a real agency can create, associate projects to, and get a reconciling cost report from (Phase 3 of the engineering roadmap) |
| 6 | **Budget admission-control correctness** | Audit found the Redis atomic-reservation and settlement path "unusually well engineered and well tested," no double-charge or overspend found. **Lower risk than its P0 label in the original roadmap suggests** — worth re-validating specifically under the new streaming lifecycle once that's built, but the existing non-streaming path is solid. | Reconfirm under the new `STREAM_STARTED`/`STREAMING` states once Phase 1 lands; no new work needed for the non-streaming path |
| 7 | ~~4 endpoints skip input validation~~ — **Fixed** | All four now use real `class-validator` DTOs (`audit.dto.ts`, `insights.dto.ts`, `notifications.dto.ts`), validated by the global `ValidationPipe`. `create`/`updateChannel` were left as plain interfaces on purpose — their `config` field is genuinely polymorphic per channel type, same justification as the gateway's chat-completion body. Tests: `test/untyped-endpoints-validation.spec.ts` (4/4 pass). | Done |
| 8 | **Provider and infrastructure validation incomplete** | Not re-verified this session (pricing-catalog freshness, BullMQ beyond the gateway settle path, live provider calls) — the dedicated Phase 0 pass for this was interrupted mid-task by a rate limit. | Live/controlled validation per provider; pricing-staleness detection confirmed against code, not just docs |
| 9 | **Deployment readiness** | Not re-verified this session (`DEPLOYMENT_CHECKLIST.md` exists but wasn't re-checked against actual compose/CI files this pass). | Staging deploy, backup/restore, rollback actually exercised, not just documented |

## Notes

- Items 1-2 are the two the consumer panel and the founder-board independently converged on as
  the top blockers to adoption — fix these first on product-value grounds, not just engineering
  hygiene.
- Items 1, 2 (partially), 3, 4 and 7 are now fixed and verified (tests listed inline above; full
  backend suite — 1106 tests, 991 passing, 1 pre-existing unrelated flaky timing test, 114 skipped
  — and a production build both pass after these changes). Items 1, 3-4 were not in the pasted
  roadmap's own blocker table; they surfaced from this session's direct code audit or were
  completed as this milestone's objective.
- What's genuinely still open: the cross-org IDOR test from item 2, item 5 (agency/client schema —
  net-new), item 6 (re-confirm budget admission control under the new streaming lifecycle — done
  via the financial-integrity test suite, but worth an explicit sign-off), live-provider and
  reverse-proxy verification for streaming (item 1), and items 8-9 (not re-verified this session).
- Item 5 is confirmed net-new schema/product work (Phase 3), not a hidden bug — the roadmap's
  instruction to "introduce a Client entity only if the existing schema cannot represent the
  relationship cleanly" is answered: it cannot; there's no intermediate layer today.
- Items 8-9 remain genuinely unverified this pass, not assumed-fine. Say so rather than silently
  carrying forward the roadmap's own blocker list unchanged.
