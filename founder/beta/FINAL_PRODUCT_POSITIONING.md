# Final Product Positioning

## Current positioning

**"AI Cost Control and Client Attribution for Software Agencies."**
Differentiator under test: **"Trusted AI spending controls with reliable client-level cost
attribution."**

## Is it still defensible?

**Yes, narrowly — and only because of what changed since the Dec 2 board/panel verdict, not
despite it.**

`founder/competitors.md` found that every direct competitor (Portkey, LiteLLM, TrueFoundry, Kong,
Cloudflare, Vercel, OpenRouter) is strong on *breadth* (more providers, more gateway features —
guardrails, MCP, agent traffic) and comparatively thin on one specific thing: **a hard, pre-flight
budget ceiling enforced per client, with built-in cost attribution for re-billing that client.**
That research is from before this session's engineering work; the gap it found is exactly the gap
this session's work (agency/client attribution, Milestone 2A; markup/billable amounts, Milestone
2B; client-level hard budgets enforced in the same atomic Redis engine) now fills with real,
tested, Docker-verified code — not just a stated intention.

**What's genuinely new since the competitor research was written:**
- Per-client hard budgets are now real (Redis-atomic, tested for concurrency races, live-verified
  blocking a request batch at a real cap) — this was the gap `competitors.md` identified as
  unowned by anyone in the set.
- Per-client billable-amount reporting (markup over actual cost) is now real — directly answers
  the "re-billing" half of the gap.
- MCP integration is now implemented (read-only) — not a competitive differentiator yet (several
  competitors, e.g. TrueFoundry and Kong, already lead with MCP/agent-traffic support), but it
  closes a feature-parity gap that would otherwise have been a new objection.

**What has NOT changed, and is now the single biggest risk to the positioning:** the simulated
panel's `founder/panel/results.md` (Dec 3, 7/20 buy, 35%) shows the dominant objection, by a wide
margin, is **not** differentiation or competition — not one of the 13 "no" or 7 "yes" quotes
mentions a competitor by name. It's **trust in multi-provider claims**: 12 of 13 "no" reasons and
most "yes" reasons explicitly cite "only Gemini is live-verified" as the blocker or the caveat.
**The positioning itself is not what's being rejected — the unverified breadth behind "AI Cost
Control" (implying all four providers) is.**

## Recommendation

Keep the positioning. Narrow the *claim* inside it: lead with "per-client budget enforcement and
billing evidence, live-verified end-to-end" and be explicit that multi-provider support is
implemented-but-not-yet-independently-verified for 3 of 4 providers. The Dec 2→Dec 3 buy-rate
improvement (20%→35%) happened specifically *because* the pitch narrowed toward agency/client
attribution — don't re-widen it back toward "unified AI spend dashboard" territory, which is
exactly the crowded-breadth space `founder/competitors.md` found nobody wins by being broad.

**Not claimed:** that no competitor offers similar capabilities in general — several do (breadth).
What's claimed, and is evidenced by the competitor research: nobody in the researched set leads
with per-client budget enforcement + re-billing attribution as the flagship promise.
