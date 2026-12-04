# SpendGuard AI — Final Beta Pitch

## 1. Problem

Software agencies that build AI-powered features for multiple clients across OpenAI, Anthropic,
Gemini, and Groq have no reliable way to attribute AI spend per client, or to stop a client's
usage from exceeding what they've agreed to pay for before the provider bill arrives. Per
`founder/customer.json`, the real failure modes agencies report: "you get a Slack ping from a
client's finance team asking why their AI usage line item jumped," "you've sent a client an AI
usage invoice you weren't fully confident was accurate," and "you've had at least one provider key
leak... across a client project."

## 2. Target customer

Software agencies, 2-40 people, managing 3+ active client projects that call AI providers
directly. Strongest segment identified by simulated panel testing: mid-size agencies (10-40
people) with a dedicated AI/ML practice.

## 3. Existing alternatives

Per `founder/competitors.md`: self-hosted proxies (LiteLLM, free but an operational burden — 800+
open GitHub issues, memory leaks under load), managed gateways that treat cost/budget as one
feature among many rather than the flagship promise (Portkey, TrueFoundry, Kong, Cloudflare), or
pass-through routers with no hard budget enforcement (Vercel, OpenRouter). Most agencies today
simply reconcile provider dashboards by hand in a spreadsheet.

## 4. SpendGuard solution

A gateway agencies point client-project AI calls at instead of calling providers directly (BYOK —
you keep your own keys, SpendGuard never touches provider billing). Every request is attributed
to its project and, optionally, to an agency client — trusted server-side, never from a header the
caller can forge. A hard budget can be set per project, per gateway key, or per client, enforced
*before* the provider call goes out via an atomic Redis reservation, not reported after the fact.

## 5. Differentiator

Per-client budget enforcement **and** the re-billing evidence to invoice that client accurately,
as the flagship promise — not one feature in a broader gateway/governance pitch. `founder/
competitors.md`'s own research: nobody in the researched competitive set leads with this
combination. It's a narrow claim, deliberately — the board's Dec 2 verdict found the broader
"unified AI spend dashboard" framing was the weaker version of this business; the narrower
agency/client-attribution framing is the one that moved the simulated buy rate from 20% to 35%.

## 6. Product demonstration flow

1. Create an agency client, assign an existing project to it, set a $X/month cap.
2. Point that project's gateway key at a real (Gemini) model call.
3. Watch the request settle with real cost and the client's remaining budget update live.
4. Exceed the cap with a second concurrent request — watch it get rejected before any provider
   call, with a clear `client_budget_exceeded` reason, not a generic error.
5. Pull the per-client spend report and a CSV export filtered to that client — the invoicing
   evidence.
6. Optional: ask Claude Desktop (via MCP) "what's my current budget utilization?" and watch it
   call the same data live.

## 7. Security and reliability evidence

- Tenant isolation: repo-wide audit found no confirmed cross-org access defect; 16 automated
  regression tests plus live attacks against a running Docker container, all correctly rejected
  (`docs/security/TENANT_ISOLATION_VERIFICATION.md`).
- Financial integrity: atomic Redis reservation/settlement tested for concurrency races and
  idempotency against a real Redis instance, including the newer per-client budget scope
  (`test/budget-redis.spec.ts`).
- Audit immutability: database-level trigger blocks any update/delete on the audit log.
- Streaming: a real CRLF-framing bug found against the live Gemini API and fixed, with permanent
  regression tests.
- 1,000+ automated backend tests passing; both backend and frontend production builds pass.

## 8. Provider compatibility (honest matrix)

| Provider | Status |
|---|---|
| Gemini | Live-verified, Docker-verified, non-streaming and streaming (full gateway lifecycle: reservation, settlement, attribution) |
| Groq | **API-level verified (2026-12-04)** — authentication and a real completion succeed against Groq's own API. Gateway-level lifecycle (reservation/settlement/streaming/attribution) not yet independently verified — a narrower, genuine step forward from "mock-tested only," not equivalent to Gemini's full verification |
| OpenAI | Implemented, mock-tested only — live verification blocked on valid credentials |
| Anthropic | Implemented, mock-tested only — live verification blocked on valid credentials |

This is the single most-cited objection in simulated buyer testing and is stated here exactly as
plainly as in every internal engineering doc — no multi-provider claim is made beyond these exact
distinctions. "API-level verified" and "live-verified" are deliberately different terms for
different evidence; Groq earns the former, not yet the latter.

## 8a. Free model strategy

A catalog-level classification (FREE / PAID / CREDIT_SUBSIDIZED / UNKNOWN) distinguishes a
genuinely free-tier model from a promotional credit or an unverified price — never silently
treated as zero-cost. Agencies can browse this catalog, save a preferred model per organization
or per project (project overrides org, both advisory-only — never read by the gateway's actual
request handling, so a saved preference can't silently redirect a client's traffic), and see the
distinction in the Test Bench UI. Separately: an audit of every internal "AI-powered" feature
(recommendations, anomaly explanations, forecasting) found **none currently call an LLM** — all
are deterministic/statistical today — so there is no internal-AI-vs-customer-usage billing
question to solve yet; this is disclosed rather than glossed over. See
`docs/product/FREE_MODEL_STRATEGY.md`.

## 9. Beta offer

See `founder/beta/BETA_OFFER.md` for full scope, onboarding, and exit criteria. Summary: free,
self-hosted (your own Docker Compose deployment), Gemini-verified with the other three providers
available but unverified, agency/client attribution and MCP as the core new capabilities.

## 10. Known limitations

- 2 of 4 providers (OpenAI, Anthropic) not independently verified at all (credential-blocked, not
  a code defect). Groq is API-level verified but not yet gateway-lifecycle verified (2026-12-04).
- No SpendGuard-hosted staging/production environment — self-hosted only, for now.
- MCP verified with a real MCP SDK client (initialize, tool discovery, authenticated calls,
  invalid-input rejection, cross-tenant safety, revoked-key rejection) over real HTTP against the
  live Docker container — but still localhost, not yet a genuinely separate third-party client
  (e.g. Claude Desktop) reaching a non-localhost deployment (`docs/engineering/MCP_CLIENT_VERIFICATION.md`).
- No real customer validation yet — `founder/panel/results.md`'s 35% buy rate is a **simulated**
  panel, not real agencies; `AGENCY_VALIDATION_PLAN.md` is the plan to get the real version.
- No price set; `PRICING_HYPOTHESIS.md` is a reasoned starting range, not a commitment.

## 11. Pricing hypothesis

A flat monthly fee in the $49-149/mo range per organization is a reasoned hypothesis (bounded by
competitor pricing and the customer segment's actual spend scale), not yet validated against real
willingness-to-pay. Free during this beta regardless.

## 12. Onboarding

Self-hosted via the existing Docker Compose stack; see `founder/beta/BETA_OFFER.md` step-by-step
and `docs/integrations/MCP_INTEGRATION.md` for the optional MCP connection.

## 13. Feedback and success metrics

- Zero tenant-isolation or financial-accounting incidents during the beta (non-negotiable).
- At least one real agency running sustained real traffic through Gemini without incident.
- A clear signal from real conversations (`AGENCY_VALIDATION_PLAN.md`) on whether the per-client
  attribution pain is as sharp in reality as the simulated panel suggests.

## 14. Next steps

1. Run `AGENCY_VALIDATION_PLAN.md`'s real conversations (5-10 agencies).
2. Obtain and live-verify at least one more provider (OpenAI or Anthropic), directly addressing
   the dominant objection in both real and simulated feedback.
3. Begin `DISTRIBUTION_PLAN.md`'s direct outreach once the first real design partner exists.
4. Revisit pricing only once real usage data or real willingness-to-pay evidence exists.
