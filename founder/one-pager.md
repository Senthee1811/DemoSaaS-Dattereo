# SpendGuard AI — one-pager

**Verdict: Incomplete** (one check failed, three never ran — see below)

## The problem

AI-powered startups, dev agencies, and growing SaaS companies call multiple AI providers
(OpenAI, Anthropic, Gemini, Groq) with no unified way to see, control, or forecast that spend.
Agencies specifically can't accurately re-bill clients for AI usage without hand-rolled
spreadsheets.

## The customer

AI-powered startups, software development agencies, and growing SaaS companies. The board and
the research both point to **agencies and multi-tenant SaaS teams who re-bill clients for AI
usage** as the sharpest, most defensible first wedge — not the broader market.

## The offer and price

A gateway (BYOK — customer keeps their own provider keys) with per-project budget enforcement
(a pre-flight hold before the call goes out, not just after-the-fact reporting) and cost
attribution across providers. **Currently free, invitation-only beta — no price set.** Stripe
billing infrastructure exists but stays hidden until the product earns the right to charge.

## The numbers

| Check | Result |
|---|---|
| Unit earns money before fixed costs | **Not run** — no price exists yet to compute from |
| Year 1 operating profit | **Not run** — same reason |
| Break-even fits capacity | **Not run** — same reason |
| Simulated buyer panel buy rate | **✗ 4 of 20 (20%), under the 25% bar** |

No margin, break-even, or year-1 figures are reported here because none exist — producing them
would mean inventing a price and provider-cost assumptions, which this plan does not do.

## The evidence

- **Board verdict:** 3 fund-if, 0 fund, 0 pass (avg 4.3/10). Convergent #1 risk: the gateway sits
  in the critical path of every AI call, but streaming (SSE) isn't built and security/audit
  hardening is incomplete.
- **Competitor gap:** every researched direct competitor (Portkey, LiteLLM, TrueFoundry, Kong,
  Cloudflare, Vercel, OpenRouter) leads with provider breadth or observability, not hard
  per-client budget enforcement + re-billing attribution as the flagship feature. That's the
  open gap.
- **Buyer panel:** 4 of 20 bought. Of the 16 who passed, nearly all cited the same two things
  the board flagged, independently, in their own words: no streaming support, and unfinished
  security/audit hardening. No one objected on price or on competition.

## What the money (or the week) is for

Not fundraising — this is a pre-launch gut check on an already-built product. The ask is
engineering time: ship SSE/streaming support first (named most often by both the board and the
panel), then finish the security/audit hardening already in progress. Those two fixes address
the top two reasons every "no" gave.

## The one thing to do this week

Ship SSE/streaming support.

---
*Simulated buyers, not customers; projections, not a forecast. Confirm with real agencies before
committing money. Not financial, legal or tax advice.*
