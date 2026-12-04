# Competitor Reassessment

Updates `founder/competitors.md` (unchanged, preserved as the base research) against what this
engineering phase actually shipped. Nothing below replaces that file's research — it layers this
session's evidence on top.

## What changed in SpendGuard since the competitor research was written

| Capability | Was (per competitors.md) | Now |
|---|---|---|
| Per-client budget enforcement | Positioning intent only ("budget *reservations*... per `founder/idea.md`") | **Real**: a client-level bucket in the same atomic Redis Lua reservation as project/key budgets, tested for concurrency races against a real Redis instance, live-verified blocking a real request batch at a $0.0001 cap before any upstream provider call |
| Cost attribution for re-billing | Not yet built (no `Client` entity existed) | **Real**: `Organization → Client → Project → Request`, with an immutable admission-time attribution snapshot (reassigning a project never rewrites historical client attribution) |
| Billable amount (markup) for invoicing | Not addressed | **Real**: optional per-client markup percent, applied only in reporting, structurally separated from the budget engine (a client's own cap always tracks actual cost, never the marked-up amount) |
| MCP / agent-traffic support | Gap vs. TrueFoundry/Kong (both already lead with this) | **Real, read-only**: 9 tools, org-scoped, tenant-isolation-tested. Narrows but does not fully close this gap — no mutation tools, not yet tested with a real third-party client |
| Streaming | Not addressed in competitor research | **Real**: SSE, live-verified against Gemini, a real CRLF-framing bug found and fixed |
| Tenant isolation | Not addressed in competitor research | **Real**: repo-wide audit, 16 regression tests, live cross-org attacks against a running container, all rejected |

## Does this change the competitive map?

`competitors.md`'s positioning map (enforces-in-path vs. observes-only, self-hosted vs.
fully-managed SaaS) still holds — SpendGuard remains top-right (enforces in path, fully-managed).
What's new is that SpendGuard can now **substantiate** the claim that put it there, where before it
was aspirational. The identified gap — "nobody leads with per-client budget ceiling + re-billing
attribution as the flagship promise" — is now something SpendGuard can demonstrate with real,
tested code, not just describe.

## The threat assessment is unchanged, and still the real risk

`competitors.md` named Portkey and Vercel AI Gateway as the fastest-follow risks — both already
have the distribution and the technical base to add a per-client budget ceiling as "a product
feature away, not a new sales motion." Nothing in this engineering phase reduces that risk; if
anything, having now built and proven the feature confirms it's buildable by a well-resourced
competitor in a comparable timeframe. **This is still the Monopoly-lens risk the board flagged on
Dec 2 (4/10, no named differentiator beyond feature count) and it remains unresolved** — the
defensibility, if any, has to come from being first to agencies with proof (live-verified
multi-provider + a real track record), not from the feature being hard to copy.

## What's still not researched (say so, don't guess)

- No update to review-volume findings (still thin across the category, per the original research).
- No check on whether Portkey's reported Palo Alto Networks acquisition rumor (flagged
  "unconfirmed" in the original research) has been clarified — still unconfirmed.
- No new competitor search run this session — if a new entrant has shipped client-attribution
  specifically since the original research date, this reassessment would not catch it. Re-running
  `/founder-competitors` is a reasonable next step once the beta scope is finalized, not done here
  per the mandate's own instruction not to re-run research redundantly within one engineering pass.
