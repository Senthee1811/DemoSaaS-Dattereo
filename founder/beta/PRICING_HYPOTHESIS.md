# Pricing Hypothesis

**This is a hypothesis, not a price.** `founder/business-plan.md`'s own summary is explicit: real
unit economics require either a real price point to test or real provider-cost-per-request data
from actual beta usage, and neither exists yet — the product is free during an invite-only beta,
and `van_westendorp.py` has not been run against the 20 panel price answers that do exist
(`founder/panel/` has the raw answers; the analysis step was never executed). Inventing a final
number here would violate the same rule the business plan already names. This document proposes a
reasoned starting hypothesis and states exactly what would need to be true to firm it up —
nothing more.

## What exists to reason from

- **Competitor price range** (`founder/competitors.md`): free/OSS at the low end (LiteLLM, and
  free tiers from nearly every direct competitor), a median first-paid-tier around **$49-79/mo**
  (Portkey $49/mo, Helicone Pro $79/mo), up to $799/mo (Helicone Team) before enterprise
  custom-quote tools. Several competitors monetize via a **percentage of token spend** instead of
  a flat fee (OpenRouter: 5.5-8%).
- **The customer's actual budget scale** (`founder/customer.json`): agency AI/LLM spend ranges
  from $100-2,000/mo (freelancers) to $3,000-20,000/mo (mid-size agencies with a dedicated AI/ML
  practice) — a flat SaaS fee needs to look small against that range, not against a consumer
  subscription price point.
- **The panel's price answers exist but are unanalyzed.** 20 simulated buyers gave all four
  Van Westendorp price-sensitivity answers; running that analysis (even against a simulated panel)
  would at least bound a hypothesis range, which this document has not done because it would be a
  new analysis step outside this engineering pass, not a hallucinated number.

## A reasoned hypothesis, not a commitment

Given the competitor median and the customer's spend scale, a **flat monthly SaaS fee in the
$49-149/mo range per organization** (not per client, not a percentage of token spend) is a
reasonable starting hypothesis to test — it sits inside the observed competitor range, and a flat
fee (rather than a percentage-of-spend model like OpenRouter's) better fits the product's actual
value proposition: the value is in budget *control* and *attribution evidence*, not routing, so
pricing on spend volume would misalign incentives (SpendGuard would earn more as the customer's
AI costs grow, which is the opposite of the "cost control" promise).

**Do not treat this as final.** It is bounded by competitor pricing and customer spend scale, not
by any real cost-to-serve or willingness-to-pay data specific to SpendGuard.

## What would firm this up

1. Run `van_westendorp.py` against the existing 20 simulated price answers — a cheap, already-
   available next step that was simply never executed.
2. Real provider-cost-per-request data from actual beta usage (once agencies are routing real
   traffic) — needed to understand SpendGuard's own infrastructure cost-to-serve (hosting,
   database, Redis, support burden) before setting a margin-aware floor.
3. The real agency validation conversations (`AGENCY_VALIDATION_PLAN.md`) should include the price
   question directly — real willingness-to-pay from real agencies outweighs any simulated number.
4. A decision on pricing unit: per-organization flat fee, per-client, or usage-tiered — the
   customer segments in `founder/customer.json` have wildly different client counts (2-15 active
   projects for small agencies vs. presumably more for mid-size ones with dedicated AI/ML
   practices), so a per-client fee could scale better with value delivered but needs validation
   that agencies would accept a cost structure that grows with their own client count.

## Guardrail from the business plan, restated

No price should be set, and the hidden Stripe billing infrastructure should not go live, until the
board's own condition is met: documented proof points from real beta users (dollars caught,
incidents avoided) exist to justify charging for it (`founder/board.md`'s merged checklist, item
3). This pricing hypothesis exists to have a number ready to test once that evidence exists — not
to recommend turning billing on now.
