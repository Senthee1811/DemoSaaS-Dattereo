# Beta Readiness Report

Evidence-based, as of 2026-12-04 (updated to fold in Phase 4.5 — Agent-Assisted Setup & Zero-Cost
Usage; the 2026-12-03 verdict and every row below it are otherwise unchanged and re-confirmed, not
re-litigated). Classifications: **Verified** / **Partially verified** / **Implemented but
unverified** / **Blocked** / **Not implemented** / **Not applicable**.

| Area | Status | Evidence |
|---|---|---|
| Gateway (non-streaming + streaming request lifecycle) | **Verified** | Automated suite (`test/gateway-financial.spec.ts`, `test/gateway-streaming.spec.ts`), live-verified end-to-end through a rebuilt Docker container with a real Gemini call (Milestones 1A-1C) |
| MCP | **Partially verified** | Real protocol round trip (SDK Client↔Server), real HTTP smoke test, Docker-verified against the real container. **Not** verified: a genuine third-party client (Claude Desktop) over a real network |
| Authentication | **Verified** | JWT guard + role guard, session revocation tests (`test/security.spec.ts`), gateway-key and MCP-key authentication both tested |
| Tenant isolation | **Verified** | Repo-wide audit found no confirmed IDOR; 16 cross-org regression tests across projects, keys, team, alerts, analytics, clients, MCP keys, and CSV export (`test/tenant-isolation.spec.ts`), plus live cross-org attacks against a real running container (all correctly rejected) |
| Financial engine (reservation/settlement/release) | **Verified** | Real-Redis concurrency/idempotency tests (`test/budget-redis.spec.ts`), including the newer client-level budget bucket; live-verified through a real gateway request with real settlement numbers |
| Client attribution | **Verified** | Immutable admission-time snapshot (`Request.clientId`), proven not to change on project reassignment both by code inspection and by a unit test using a prisma stub with no `request` model at all |
| Client budgets | **Verified (real Redis)** | Project+key+client buckets tested together in the same atomic reservation, archived-client bypass tested, live-verified blocking a real concurrent request batch at a $0.0001 cap |
| Streaming | **Verified** | SSE framing, CRLF handling (a real bug found and fixed against the real Gemini API), end-of-stream flush, cancellation — all tested and live-verified |
| Providers | **Partially verified** | Gemini: live + Docker-verified. OpenAI/Anthropic/Groq: implemented and mock-tested only — credentials in `server/.env` remain expired/rejected after being checked in four separate sessions |
| Reporting (analytics, insights, client spend) | **Verified** | DB-aggregated queries, tested, used identically by the dashboard and by MCP tools (same code path) |
| CSV export | **Verified** | Backward-compatibility contract test pins exact column order; `clientId` filter added as an appended column, tested cross-org |
| Observability | **Partially verified** | Health endpoints, structured logs, request correlation IDs, audit logging (including MCP tool calls) all present and tested. No dedicated MCP metrics counter wired in; `npm audit` not run this session |
| Docker | **Verified (local Compose only)** | All four services rebuilt/restarted and healthy multiple times across milestones, including this session's MCP rebuild. **Never a staging or production deployment** — that distinction is not blurred anywhere in this report |
| Documentation | **Verified** | `RELEASE_BLOCKERS.md` and `docs/product/FEATURE_TRUTH_MATRIX.md` are current through this session; architecture/integration docs exist for streaming, agency/client attribution, MCP, agent-assisted setup, and zero-cost pricing |
| Agent-assisted setup (guided wizard) | **Verified** | Existing onboarding wizard audited first (already covered 7 of 9 required steps); the one real gap — client creation/assignment for agencies — closed and tested. No autonomous AI agent introduced anywhere; a confirmation-gated form wizard throughout, per `docs/product/AGENT_ASSISTED_SETUP.md`. Frontend typecheck/lint/build pass; the client→project sequence live-verified against the rebuilt Docker container |
| Zero-cost / free-tier pricing | **Verified** | `Request.pricingStatus` (FREE/PAID) derived from the existing price snapshot — no second financial engine, pre-existing fail-closed unpriced-model rejection re-confirmed unweakened. 5 dedicated tests + full-suite regression (1,038/0/120) pass; `pricing_status` column and the new reporting fields confirmed live in the rebuilt Docker container. Quota intelligence, free→paid fallback, and self-hosted cost profiles were investigated and explicitly not implemented (see `docs/product/FREE_TIER_AND_ZERO_COST_USAGE.md`) — not a gap, a deliberate, documented scope decision |
| Free Model Strategy (catalogue + saved preferences) | **Verified** | Internal-AI audit found zero LLM usage anywhere in the codebase — no fabricated migration. Catalog-level FREE/PAID/CREDIT_SUBSIDIZED/UNKNOWN classification and saved org/project model preferences (advisory-only, never read by the gateway's own request handling) both implemented, tenant-isolated, and tested (14 tests). Live-verified end-to-end (catalog fields, status lookup, preference precedence) against the rebuilt Docker container. See `docs/product/FREE_MODEL_STRATEGY.md` |

## Beta release gates

1. **No known critical security defect.** True — repo-wide tenant-isolation audit found none.
2. **No known cross-tenant access defect.** True — 16 regression tests + live attacks, all blocked.
3. **No unresolved critical financial accounting defect.** True — reservation/settlement engine
   extensively tested including the newer client-budget scope; no double-charge/under-charge path
   found.
4. **Gateway request lifecycle verified.** True, for the implemented providers.
5. **MCP access controls verified.** True for tenant isolation and read-only enforcement; **not**
   verified against a real third-party client over a network — a meaningful but narrower gap.
6. **Provider limitations clearly documented.** True — every doc updated this session says plainly
   that only Gemini is live-verified.
7. **Client attribution verified.** True.
8. **Client budget enforcement verified.** True, against real Redis.
9. **Deployment and rollback considerations documented.** Partial — Docker Compose is documented
   and exercised; staging/production deployment, backup/restore, and rollback are **not**
   documented or exercised, because no staging/production environment exists.
10. **Onboarding documentation ready.** True, strengthened this phase — the guided setup wizard
    (`app/onboarding`) now covers all 9 of this phase's required setup steps including client
    creation/assignment for agencies, plus `docs/integrations/MCP_INTEGRATION.md` and the existing
    SDK guide for gateway + MCP. The remaining gap is narrower than before: there is still no
    single consolidated "how an agency gets started end to end" written guide beyond the in-app
    wizard itself — the wizard supersedes the need for one for first-run setup, but a written
    agency-onboarding doc for sales/support use is not written.
11. **Known limitations disclosed.** True, consistently, across every doc this session touched.
12. **Zero-cost/free-tier usage correctly classified and governed.** True — a $0/$0-priced model is
    labeled FREE in reporting but still goes through the same budget/attribution/audit pipeline as
    any paid request; an unpriced model is still rejected outright, never silently treated as free.

## Recommended beta scope

A **limited beta**, restricted to:

- **Gemini as the only live-provider-verified option.** OpenAI/Anthropic/Groq can be offered as
  "implemented, BYOK, not yet independently verified by us" — honest, not a false multi-provider
  claim.
- **Software agencies specifically** (the product's own positioning), using the agency/client
  attribution and per-client budgets as the core differentiator — this is the one capability
  Milestone 2A/2B's own research (`founder/status-update-2026-12-03.md`) found converges with both
  the simulated board's and simulated panel's independent recommendations.
- **MCP as an opt-in, documented feature**, not a headline claim — it works and is tested, but
  "verified with Claude Desktop" cannot honestly be claimed yet.
- **Local Docker Compose or an equivalent self-hosted deployment** — there is no SpendGuard-hosted
  staging/production environment to offer a beta user today. A true hosted beta needs that built
  first (infrastructure work, not covered by this mandate).

## Final verdict

**CONDITIONAL GO** — ready for a limited, design-partner-style beta with the restrictions above
explicitly stated to every participant, not a general-availability or unrestricted-multi-provider
claim. The engineering foundation (gateway, financial integrity, tenant isolation, agency
attribution, MCP, agent-assisted setup, zero-cost pricing) is solid and evidenced. What blocks a
broader GO is entirely about scope honesty and external dependencies (credentials, a hosting
environment, real customer validation), not a code defect. Phase 4.5 did not change this verdict —
it closed two concrete, previously-undocumented gaps (a client step in onboarding; honest free-tier
classification) without introducing any new blocker. Phase 4.6 (Free Model Strategy) likewise did
not change this verdict — it added a customer-facing free-model catalogue and advisory saved
preferences without touching the gateway's trust boundary, and confirmed (rather than introduced)
that no internal AI usage exists to migrate or separate financially.
