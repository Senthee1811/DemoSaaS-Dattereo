# Offers lens
Score: 4 | Vote: FUND IF

## What is strong
- The pain named is real and specific: teams calling multiple AI providers with no
  unified view of spend, risk, or forecast. That is a concrete, nameable problem, not
  a vague "AI for X."
- The feature stack (budget enforcement, cost attribution, anomaly detection,
  forecasting, alerting) is a genuine stack of solutions mapped to sub-problems a
  buyer would hit on the way to "AI spend under control" — not a single feature
  pretending to be an offer.
- BYOK during beta removes a trust objection (nobody hands over provider billing)
  while still letting the team prove the core promise before asking for money.
- Free, invitation-only beta is a reasonable way to generate the one thing this offer
  currently lacks: proof.

## What would kill it (the top 3, most dangerous first)
1. **The ask is "put us in the critical path of every AI call you make," and the
   product cannot yet do that safely.** Being a gateway between the app and the
   provider is the highest-effort, highest-risk thing you can ask a buyer to accept —
   it adds latency, a new point of failure, and vendor lock-in risk, for infrastructure
   calls that are often production-critical. The brief states SSE/streaming support is
   still in progress and security/audit hardening is unfinished. For any buyer whose
   app streams model output (increasingly the default UX), this is disqualifying today,
   not a minor gap. The value equation's "time delay" and "effort/sacrifice" terms are
   both working against this offer, and they are the two terms Offers says most deals
   die on.
2. **There is no evidence yet of likelihood ("why would they believe it works").**
   No case study, pilot result, or even a described design partner is mentioned —
   just a closed beta about to start. An offer this operationally invasive needs strong
   proof before a dev team will route production traffic through it. Until beta
   produces believable before/after numbers (e.g., "caught $X of runaway spend,"
   "reduced incident response time from Y to Z"), the offer is asking for maximum
   trust with minimum evidence.
3. **No pricing, no guarantee, no scarcity/urgency, and the free beta sets a $0
   anchor.** The brief says a paid tier is planned but hidden, with no price point
   defined. Offers says the goal is "so good they'd feel stupid saying no" — that
   requires a priced offer with a guarantee (e.g., "we find more savings than we cost,
   or it's free") and real urgency (limited beta seats, cohort-based onboarding).
   Right now there is nothing to say no to yet, and converting a free, invite-only
   beta user into a paying one is its own unproven step with no plan described.

## The questions I would ask the founder
- What result did your closed-beta users actually get — not what the product does,
  but what changed for them (dollars caught, incidents avoided, time saved)? If the
  beta hasn't run yet, what number would make this a clear win?
- Who exactly is "easy to find and reach" here — how do you plan to reach these buyers
  beyond invitation, and what does the first paying cohort look like?
- Given the SSE/streaming gap, what fraction of target customers' real traffic can
  you actually route through SpendGuard today versus on paper?
- What is the plan to move a BYOK, $0-cost beta user to a paid subscription — what
  does that pricing look like, and have you tested willingness to pay at any number?
- What guarantee could you offer (e.g., "we surface savings greater than the
  subscription cost or you don't pay") and what would it cost you to back it?
- Is a lower-effort, lower-risk version of this offer possible — e.g., passive
  usage/cost monitoring via provider API keys or logs, without requiring the gateway
  to sit in the live request path — as a lower-friction entry point before asking for
  full proxy adoption?

## If FUND IF: the conditions
- Ship SSE/streaming support and close the stated security/audit gaps before asking
  any beta user to route production traffic through the gateway, or offer a
  non-proxy (passive/log-based) integration mode as the default low-effort entry point.
- Convert at least a handful of beta users into documented proof points (specific
  dollars/time/risk avoided) before defining or revealing pricing.
- Define a real priced offer with a guarantee tied to the core promise (spend control/
  savings) before the Stripe billing path goes live, rather than flipping on
  subscriptions once the code is ready.
- Name the actual reach/distribution plan for the first paying cohort, not just
  "invitation-only" — Offers assumes you can find and reach the buyer; that channel
  is currently undefined in the brief.
