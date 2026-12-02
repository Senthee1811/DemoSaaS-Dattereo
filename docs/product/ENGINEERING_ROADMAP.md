# Engineering roadmap (Phase 0 summary)

Source of truth for the full detail: the "SpendGuard AI — Revised Implementation Roadmap"
pasted into this project's working session. This document is a concise index into it plus
Phase 0's findings — not a replacement. **Status: Phase 0 (this document) done; Phases 1-8 not
started.**

| Phase | Objective | Exit gate | Status |
|---|---|---|---|
| 0 | Consolidate founder-pack evidence + repo audit into one baseline | Every P0 issue has evidence, an owner, a scope, an acceptance test | **Done** — see `RELEASE_BLOCKERS.md`, `docs/product/FEATURE_TRUTH_MATRIX.md` |
| 1 | SSE streaming + streaming financial settlement, all 4 providers | Non-streaming stays intact; streaming + interrupted-stream reconciliation tests pass | Not started. Confirmed missing (`gateway.controller.ts:111-116`) |
| 2 | Security, audit integrity, tenant isolation | Security tests pass; audit records demonstrably protected; security overview published | Not started. Confirmed gaps: audit immutability, key rotation, audit coverage, IDOR test |
| 3 | Agency/client/project hierarchy, trusted attribution, client budgets, cost reports | An agency can create a client, route real requests, enforce budget, generate a reconciling report | Not started. Confirmed: no `Client` entity exists in schema today |
| 4 | Agency-first product experience (nav, overview, client workspace, UX cleanup) | New agency user understands clients/projects/budgets/reports without help | Not started |
| 5 | Developer docs matching the agency-focused product | A developer can integrate using docs alone | Not started |
| 6 | Full agency-workflow testing (backend, frontend, real infra, browser E2E, CI) | Beta-critical tests pass in the intended deployment config | Not started |
| 7 | Closed agency beta (5-10 design-partner agencies) | Real agencies have used it with verified attribution and reviewed reports | Not started |
| 8 | Commercial SaaS prep (Stripe lifecycle, entitlements) — **P2, after beta evidence** | — | Not started; note finding that entitlement enforcement doesn't exist at all today, not just "incomplete" |

Parallel track (not gating the beta): pricing research (`/founder-pricing` on the 20 panel price
answers), competitive verification (confirm or refute the Portkey/Palo Alto claim), brand/name
validation (`spendguard.co` collision, trademark).

## What changed between the pasted roadmap and this Phase 0 pass

- Two blockers not in the roadmap's own table were found and added to `RELEASE_BLOCKERS.md`:
  encryption key rotation (missing entirely) and Stripe entitlement enforcement (tracked but
  never read/enforced anywhere).
- The roadmap's Phase 6.1 instruction ("introduce a Client entity only if the existing schema
  cannot represent the relationship cleanly") is now answered: it cannot. `Organization` →
  `Project` is flat today; Phase 3 is confirmed net-new modeling work, not a reshuffle.
- Budget admission-control correctness (listed P0 in the original priorities table) is in
  noticeably better shape than the roadmap assumed — the audit found no double-charge or
  overspend in the existing non-streaming path. It still needs re-validation once the streaming
  lifecycle (Phase 1) exists, but it is not starting from a weak position.

## Not done this pass

Full pricing-catalog/BullMQ/provider-live-call re-verification, and the fuller evidence-to-decision
matrix originally planned — the dedicated fork doing that work was interrupted mid-task by an
account-wide rate limit (resets 12:50pm Asia/Colombo) and can be resumed rather than redone.
