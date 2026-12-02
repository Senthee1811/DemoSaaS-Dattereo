# SpendGuard AI · Business plan

**Verdict: Incomplete**

- ✗ 4 of 20 simulated buyers buy (20%, the bar is 25%).
- No numbers yet. Run /founder-cfo, then compile again.

## The idea

- What it is: "The Financial Control Plane for AI Infrastructure" — a unified AI gateway
  (OpenAI, Anthropic, Gemini, Groq) that sits between a dev team's app and the providers they
  call, giving them BYOK key management, project-level budget enforcement, usage/cost analytics,
  cost attribution, anomaly detection, forecasting, and alerting/governance across providers.
- Who it is for: AI-powered startups, software development agencies, and growing SaaS companies
  that call multiple AI providers and currently have no unified way to see, control, or forecast
  that spend.
- What it sells, at what price: currently unreleased/beta — no price set yet. Go-to-market is a
  free, invitation-only closed beta (BYOK: customer supplies their own provider keys and pays
  providers directly; SpendGuard charges nothing during beta). A commercial subscription tier is
  planned for later (Stripe billing infrastructure already exists in the codebase but is hidden
  from beta users).
- Where and how: online, SaaS, self-serve signup by invitation; customers integrate by pointing
  their app at SpendGuard's gateway instead of calling providers directly.
- Budget and constraints: the product is already substantially built (NestJS/Prisma/Postgres/
  Redis/BullMQ backend, Next.js frontend, Docker) by a solo/small team before this evaluation;
  this is a pre-beta-launch gut check, not a pre-build one. Known open engineering gaps per the
  team's own audit: streaming (SSE) support, full Stripe subscription lifecycle, and some
  security/audit hardening are still in progress.

## Summary

SpendGuard AI is a gateway that sits in front of OpenAI, Anthropic, Gemini and Groq: AI-powered
startups, dev agencies, and growing SaaS companies point their app at it instead of calling
providers directly, keep their own provider keys (BYOK), and get per-project budget enforcement
and cost attribution across providers.

**Verdict: Incomplete.** Not because a number failed — because the one number-based check that
could run (the buyer panel's buy rate) failed, and the other three checks (unit margin,
break-even, year-1 profit) never ran at all: there is no `founder/numbers.json` yet, because
there's no price. The product is free during an invite-only beta, so there is nothing real to
build unit economics from yet, and inventing a price to satisfy the check would violate the
pack's own rule against guessed numbers. The one check that did run: **4 of 20 simulated buyers
bought (20%), under the 25% bar.**

**Where the board and the panel agreed:** both, independently, converged on the same two
blockers. The board's Offers and Product lenses each named "the gateway sits in the critical
path of every AI call, but streaming (SSE) isn't built and security/audit hardening is
incomplete" as the #1 reason this fails today — and in the panel, nearly every one of the 16
buyers who passed cited one or both of exactly those two gaps, in their own words, unprompted.
That's real convergence, not just one source repeating itself.

**Where they disagreed:** the board's sharpest concern (Monopoly lens, 4/10) was *strategic* —
no named differentiator, no distribution plan beyond the invite list, easy for a funded
competitor to copy. The panel's simulated buyers never raised competition or moat as an
objection; their objections were entirely about product readiness (trust, streaming, "I already
have a spreadsheet for this"). Read together: the strategic risk is real but isn't what's
blocking adoption *right now* — the product gaps are blocking it first, and the strategic risk
only starts to matter once those are fixed and buyers are actually comparing options.

**The biggest risk and what will be done about it:** shipping production traffic through an
unproven gateway with no streaming support and unfinished security hardening. The revised
engineering roadmap (`SpendGuard_Final_Build_Document.md`'s successor, see the pasted roadmap
in this conversation) puts SSE streaming and security/audit hardening as the two P0 phases
before any beta expansion — directly addressing the top two cited reasons for "no."

**What the founder needs to start:** real unit economics require either (a) a real price point
to test (even a placeholder for a future paid tier), from which `/founder-pricing` can turn the
20 panel price answers into a range, or (b) real provider-cost-per-request data from actual beta
usage once it exists. Until one of those exists, `/founder-cfo` would be guessing, which the
pack doesn't do.

**The one thing to do this week:** ship SSE/streaming support. It's the single fix named most
often across both the board and the panel, and it's the one blocker that, once removed, makes
the security/audit-hardening blocker (also in progress) the only remaining gate before a wider
agency-focused beta.

*The panel is simulated buyers, not customers, and these numbers are projections, not a
forecast — confirm the big calls with real agencies before committing money. This is not
financial, legal or tax advice.*

## What the board said

**Vote: 3 fund if, 0 fund, 0 pass | Average score: 4.3/10** (Offers 4, Monopoly 4, Product 5)

All three members independently landed on the same shape: a real, nameable problem and a
working product, but not yet one they'd put production traffic or money behind.

### The risks more than one member raised

1. **The gateway sits in the critical path of every AI call the customer makes, and two things
   that matter most for a critical-path product aren't done yet: streaming (SSE) support and
   security/audit hardening.** The Offers lens and the Product lens each named this, independently,
   as their #1 killer. For any customer whose app streams model output — increasingly the default —
   the brief doesn't even say what happens today: silent failure, fallback, or just broken. A
   product whose entire pitch is "trust us with your API keys and your live traffic" cannot have
   an undefined failure mode at the one moment that matters most.
2. **There's no real distribution or reach plan beyond the invite-only beta list.** The Monopoly
   lens called this out directly (no visible distribution motion), and the Offers lens arrived at
   the same gap from its own angle (no stated channel for "the first 100 customers," no definition
   of what moving a $0 BYOK beta user to a paying one actually looks like). "Invitation-only" answers
   how the first handful arrive, not the next thousand.

### Merged conditions (the checklist the rest of the pack should test)

- [ ] Ship SSE/streaming support, or at minimum define and surface honest, specific behavior for
      streaming customers, before expanding beta past testers who don't need it.
- [ ] Complete the stated security/audit hardening before any customer — even BYOK, zero-dollar —
      routes production traffic through the gateway.
- [ ] Produce documented proof points from beta users (dollars caught, incidents avoided, time
      saved) before revealing or setting any price. *(Answered by `/founder-consumer`, `/founder-pricing`.)*
- [ ] Define a real priced offer with a guarantee tied to the core promise, before the existing
      Stripe billing path goes live. *(Answered by `/founder-offer`, `/founder-pricing`.)*
- [ ] Name and validate an actual, costed distribution channel for life after the invite list —
      not just "invitation-only." *(Answered by `/founder-marketing`.)*
- [ ] Get a real answer to "who else sells this, and what's the 10x" — a describable feature set
      with no named differentiator is easy for a funded competitor to copy. *(Answered by `/founder-competitors`.)*
- [ ] State, in one sentence, the single capability this product must do better than anything
      else, and visibly deprioritize the rest of the feature list until that one thing is proven.

### The strongest version of this business

Not "a unified dashboard for all your AI spend" — that's a feature list, not a product. The
strongest version is the narrowest one: the gateway that a dev agency or multi-client SaaS team
trusts with production traffic *because* it is provably the safest and most reliable one to put
in that critical path — streaming handled correctly, security hardened, audit-grade — with cost
attribution *per client or per project* as the one feature it does better than anyone, sold first
to teams who bill their own clients for AI usage and need that attribution to invoice correctly.
That's a narrower market than "AI-powered startups and SaaS companies" broadly, but it's one
where the pain is sharper, the buyer easier to find (agencies, by definition, manage multiple
clients), and where "safe enough to trust with production traffic" is a real, demonstrable edge
rather than a feature count. The board's shared instinct: prove the plumbing is trustworthy and
pick one underserved buyer before building outward again.

---
**Next step suggested by the pack:** `/founder-competitors` (there's no competitive picture at all
yet — the board's biggest shared "we don't know" is who else is already selling this) or
`/founder-consumer` to pressure-test the agency-attribution angle against 100 simulated buyers.

## The competition

Scope: online market (not local), researched via public sources only — vendor pricing/docs
pages, GitHub, G2, Product Hunt, and independent developer write-ups. Every fact below is
linked in `competitors.csv`'s `url`/`source_date` columns or inline here. Several exact current
homepage taglines could not be confirmed live (search tooling returned cached/indexed snapshots,
not a live page fetch) — those are marked "per cached snapshot" or "unconfirmed" rather than
stated as fact. No competitor, price, or review was invented.

### The table

Sorted most → least directly competing (full detail: `competitors.csv`).

| Name | Type | What it sells | Price (comparable tier) |
|---|---|---|---|
| [Portkey](https://portkey.ai) | Direct | Multi-provider AI gateway, budget/cost tracking across 35+ providers | $49/mo + overage; Enterprise custom |
| [LiteLLM](https://www.litellm.ai) | Direct | Self-hosted OpenAI-compatible proxy, 100+ providers, budget routing | Free (OSS); Enterprise custom |
| [TrueFoundry AI Gateway](https://www.truefoundry.com/ai-gateway) | Direct | Enterprise LLM/MCP/agent gateway, governance + guardrails | Free ≤3 users; Enterprise custom |
| [Kong AI Gateway](https://konghq.com/products/kong-ai-gateway) | Direct | Enterprise API gateway extended to LLM/MCP/agent traffic + AI Cost Management | Custom quote only |
| [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway) | Direct | Edge proxy, estimated cost tracking, real-time spend-limit alerts | Core free; log export billed |
| [Vercel AI Gateway](https://vercel.com/ai-gateway) | Direct | Pass-through multi-provider gateway, zero markup | No platform fee; pay provider rate |
| [OpenRouter](https://openrouter.ai) | Direct | Unified routing API, auto-failover, published per-model pricing | Free tier; 5.5–8% platform fee on paid tiers |
| [Helicone](https://helicone.ai) | Indirect | LLM observability/logging (+ an added gateway mode), estimated cost from OSS pricing repo | Free; Pro $79/mo; Team $799/mo |
| [Langfuse](https://langfuse.com) | Indirect | OSS LLM tracing/eval platform, per-trace cost via overridable pricing tables | Free self-host; hosted tiers reported ~$29–199/mo (unverified) |
| Generic cloud FinOps ([Vantage](https://www.vantage.sh), [CloudZero](https://www.cloudzero.com)) | Substitute | Cloud-cost platforms repurposed to also ingest LLM API spend | Not published; contact sales |
| Provider dashboards + spreadsheets | Substitute | [OpenAI usage](https://platform.openai.com/usage) / [Anthropic console](https://console.anthropic.com), reconciled by hand | $0 (time cost only) |

### Price range

- **Lowest:** $0 — nearly every direct competitor has a free or open-source self-hosted tier
  (LiteLLM is free full-stop; Portkey, TrueFoundry, Helicone, Langfuse, Cloudflare, Vercel, and
  OpenRouter all have a no-cost entry point).
- **Median (first paid tier among dedicated SaaS products):** roughly **$49–79/mo**
  (Portkey Production $49/mo; Helicone Pro $79/mo; a third-party source reports Langfuse Core at
  $29/mo and Pro at $199/mo, unverified against Langfuse's live pricing page).
- **Highest disclosed:** **$799/mo** (Helicone Team tier). Above that, Kong, TrueFoundry
  Enterprise, and the generic FinOps tools (Vantage, CloudZero) are all custom-quoted — no
  public ceiling.
- Several (Vercel, OpenRouter, Cloudflare) don't charge a SaaS subscription at all; they take a
  **percentage of token spend** (OpenRouter: 5.5–8%) or **nothing on top of provider list price**
  (Vercel), recovering margin elsewhere (volume discounts, enterprise deals, fallback billing).

### The positioning map

Two axes that matter to this buyer: **(1) does it sit in the live request path and enforce
budgets, or only observe after the fact**, and **(2) is it open-source/self-hosted-first or
fully-managed SaaS-first.**

```
                 ENFORCES IN THE REQUEST PATH
                             |
     LiteLLM                |                Portkey
   (OSS, self-host)          |              TrueFoundry
                             |              Kong AI Gateway
                             |              Cloudflare AI GW
  ---------------------------+--------------------------------
  SELF-HOSTED / OSS-FIRST    |          FULLY-MANAGED SaaS-FIRST
                             |
     Langfuse                |              Vercel AI Gateway
   (OSS observability)       |              OpenRouter (routes,
                             |               doesn't hard-cap)
                             |              Helicone (observability-
                             |               first; gateway is newer)
                             |              Vantage / CloudZero
                             |             (cost-visibility only,
                             |              never in the request path)
                 OBSERVES / REPORTS ONLY
```

SpendGuard's own positioning (per `founder/idea.md`: budget *reservations*, i.e. a hard
pre-flight hold before the call goes out) sits in the top-right quadrant alongside Portkey,
TrueFoundry, Kong, and Cloudflare — but none of those four lead with **budget enforcement as the
flagship feature**; they lead with gateway/governance breadth (guardrails, MCP, agent traffic)
and treat cost tracking as one feature among many.

### What their customers complain about

Public review volume in this category is thin — G2/Capterra review culture hasn't caught up to
how fast this market is moving, so most of what buyers say in public lives in developer blogs and
GitHub issues rather than star ratings. Noted as a finding in its own right below.

1. **Self-hosting an AI gateway is an operational burden, and it breaks under real load (LiteLLM, many sources, high severity).**
   Independent developer write-ups (not official reviews, since LiteLLM has no public review-site
   presence) describe gradual performance degradation, memory leaks requiring worker recycling
   every ~10K requests, a logging-database bottleneck past 1M+ logs, and a late-2025 release that
   caused out-of-memory errors on Kubernetes. The GitHub repo had 800+ open issues as of early 2026.
   [GitHub issues](https://issues.ecosyste.ms/hosts/GitHub/repositories/berriai%2Flitellm-proxy/issues) ·
   [production pitfalls write-up](https://dev.to/debmckinney/youre-probably-going-to-hit-these-litellm-issues-in-production-59bg) ·
   [LiteLLM's own stability post](https://docs.litellm.ai/blog/tags/stability) (acknowledges a
   two-week push fixing 134 issues, i.e. the vendor itself confirms the volume of problems).
2. **Missing analytics/export and UI bugs (Portkey, G2, 18 reviews — thin sample).**
   [G2 reviews](https://www.g2.com/products/portkey/reviews) show an average of 4.6/5 but recurring
   dislikes: advanced analytics/data export "still missing compared to older, enterprise-level
   tools," general software bugs, an overwhelming feature set for newcomers, and limited control
   over last-mile routing destinations.
3. **Review volume itself is too thin to trust (Helicone, and most of this list).**
   [Helicone's G2 page](https://www.g2.com/products/helicone/reviews) has 2 reviews and G2 states
   outright there aren't enough to provide buying insight; Kong AI Gateway, Cloudflare AI Gateway,
   Vercel AI Gateway, Langfuse, and TrueFoundry all returned no usable public rating in this search.
   Marked **thin** per the skill's own rule (fewer than three reviews). This is itself informative:
   decision-makers in this category are buying on docs/demos/trials, not public reputation.
4. **Claimed capabilities don't always match reality (Vantage, one third-party source, unconfirmed).**
   A third-party guide says Vantage "does not track costs from third-party LLM APIs like OpenAI or
   Anthropic," which conflicts with Vantage's own marketing claim of native OpenAI/Anthropic cost
   support. [Vantage's claim](https://www.vantage.sh) vs. [the conflicting third-party note](https://vantage.sh/blog/best-finops-tools-ai) — unresolved, flagged rather than asserted either way.

### The gap

Every researched direct competitor is strong on **breadth** (more providers, more gateway
features — guardrails, MCP, agent traffic, prompt management) and comparatively thin on **one
specific thing**: a **hard, pre-flight budget ceiling, enforced per project or per client, with
built-in cost attribution for re-billing a client.** Concretely:
- OpenRouter, Vercel, and Cloudflare AI Gateway **track/estimate** cost but don't foreground a
  hard pre-commit budget reservation — they're pass-through pricing layers, not governance tools.
- Portkey, TrueFoundry, and Kong **do** offer cost/budget features, but as one line item in a much
  broader enterprise gateway/governance pitch (guardrails, MCP, multi-agent) — none leads with
  "this is a FinOps control plane first."
- Helicone, Langfuse, and the generic FinOps tools (Vantage, CloudZero) are **observability**
  products: they tell you what happened, not what's allowed to happen next, and none sits in the
  live request path to actually stop an overrun before it's billed.
- LiteLLM gives the most budget-routing control of any of them, for free — at the cost of the
  buyer now operating three production systems (proxy, Postgres, Redis) themselves.

**The gap SpendGuard can own:** nobody in this set leads with *"per-client/per-project budget as
an enforced ceiling, plus the cost attribution to re-bill that client accurately"* as the single
flagship promise, aimed specifically at agencies and multi-tenant SaaS teams who need to invoice
their own clients for AI usage. That matches what the founder-board's three lenses independently
converged on as the strongest version of this business (see `founder/board.md`) — this research
is the evidence for that instinct, not a new conclusion.

### The threat — who could copy this fastest

1. **Portkey** is the closest shape already (managed SaaS gateway + per-provider budget tracking,
   broad provider coverage, enterprise traction). One search result surfaced an unverified claim
   that Palo Alto Networks acquired Portkey and it's being folded into "PRISMA AIRS AI Gateway" —
   **unconfirmed by this research, but if true, it means Portkey would gain enterprise
   distribution and security-compliance credibility almost overnight**, which is exactly the kind
   of thing that narrows a differentiation window. Worth confirming directly before relying on
   either the fact or its absence.
2. **Vercel AI Gateway** is the other fast-follow risk: it already has the developer relationship
   (every Vercel/Next.js app "points its app at the gateway") and the billing relationship. Adding
   a per-project budget ceiling with client-attribution reporting is a product feature away, not
   a new sales motion — Vercel would be extending something developers already use rather than
   asking them to adopt a new vendor.

## The buyer panel

**4 buy · 16 pass** (20% buy) out of 20 simulated buyers. Seed 27012, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

### By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Software development agency (builds AI features for multiple clients) | 6 | 33%  (thin) |
| Growing SaaS company (adding AI features to an existing product) | 6 | 17%  (thin) |
| AI-powered startup (product built around LLM calls) | 8 | 12% |

### By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Already burned once | 4 | 50%  (thin) |
| Hands-off adopter | 2 | 50%  (thin) |
| Agency re-biller | 2 | 50%  (thin) |
| Compliance-driven | 3 | 0%  (thin) |
| DIY tinkerer | 4 | 0%  (thin) |
| Security-first skeptic | 3 | 0%  (thin) |
| Scaling faster than headcount | 2 | 0%  (thin) |

### By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| $5,000 to $7,000 | 6 | 33%  (thin) |
| under $5,000 | 6 | 17%  (thin) |
| $7,000 and up | 8 | 12% |

### Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| trust | 6 | "I like the idea of per-project budget caps and invoiceable usage, but this is an invite-only beta with no track record and no case study showing it actually saves money, so I'm not plugging my production AI traffic into it yet." (P001) · "The whole reason I'd even look at this is the audit trail for our SOC2 and client security questionnaires, and the pitch itself says that work isn't done yet, so right now it solves a problem I don't have (cost attribution) and skips the one I do (proving to auditors who touched what)." (P002) |
| need | 5 | "The whole reason I'd pay for this is the audit trail for SOC2 and client security questionnaires, and you're telling me that part isn't done yet. A cost-tracking gateway without a finished audit trail is just another spreadsheet with extra steps." (P005) · "My app streams responses to users, and you're telling me straight up that streaming isn't supported yet, so this would break the exact UX I can't afford to break. BYOK and per-project budget caps sound great on paper, but if I can't actually route my production traffic through it, there's nothing to buy yet." (P006) |
| quality | 3 | "My app streams responses to every client — that's basically the whole product — and you're telling me streaming isn't supported yet. That's not a minor gap, that's the thing I'd actually need it for, so right now this just doesn't fit how I ship." (P003) · "The second I read 'streaming responses aren't supported yet' I'm out — my app streams every AI response to users, so pointing my calls at this gateway today would just break the UX my customers already expect." (P013) |
| habit | 1 | "I already hacked together a wrapper script that tags every call with the client project and tells me the cost breakdown, so a gateway that does the same thing isn't solving a problem I still have." (P007) |
| timing | 1 | "My app streams responses to users and they straight up say SSE isn't supported yet, so this would break the one thing my product depends on. Pair that with 'security hardening still in progress' and there's no way I'm pointing production provider keys at it right now." (P010) |

### Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |
| need | 4 | "Finance pings me every month about why the OpenAI or Anthropic bill jumped, and this is literally built to stop that before it happens, not just report it after the fact. It's free right now, so trying it on one project costs me nothing but time." (P004) · "I'm literally already hand-rolling a spreadsheet to split API costs across clients, so per-project attribution and budget caps solve a real pain, and it's free beta invite so there's no real cost to trying it." (P015) |

### What would flip a no

- A finished SOC2-ready audit trail, a couple of real customer case studies with actual dollar savings, and streaming support so it works with our real traffic.
- A finished, documented audit trail (who called what, when, with which key) that I could actually hand to an auditor or a client's security team, plus streaming support so I'm not blocked from pointing production traffic at it.
- Shipping streaming support and finishing the audit trail — once it can actually sit in front of my production app without breaking the UX, I'd try it.
- Ship the completed, documented audit trail (and SSE support, since my app streams) and let me see it pass an actual SOC2-style review before I point real traffic at it.
- Ship streaming support (and finish the audit/security hardening) so I can point my actual production calls at it without degrading the UX.
- Ship streaming support and a finished audit trail, then show me it catches something my own script misses — otherwise it's just my spreadsheet with a prettier UI.
- If it supported streaming and a client actually disputed one of my invoices because my own tracking was wrong, I'd reconsider — until then my spreadsheet is good enough.
- A finished, independently verified security and audit hardening pass, plus a track record of other agencies running real client traffic through it without incident for a few months.
- Ship streaming support and finish (and publish) the security/audit hardening with some real track record behind it, then I'd pilot it on a non-critical project first.
- If it supported SSE streaming and had the audit/security work finished, plus one of our clients actually disputed an invoice because my spreadsheet split was wrong — that would make the pain real enough to switch.
- A finished, documented security/audit story (how keys are stored and isolated, who can see them, a completed audit trail) plus SSE streaming support, since our product streams AI responses and this can't touch that traffic today anyway.
- Ship SSE/streaming support (and finish the security/audit hardening, since I invoice clients and need a clean trail) — then I'd actually try routing a project through it.

Buyers say they would buy **1.0 times** in the first month on average.

20 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.

## Not done yet

- Pricing: run /founder-pricing
- The offer: run /founder-offer
- The numbers: run /founder-cfo
- Marketing: run /founder-marketing
- Brand: run /founder-brand
- Operations: run /founder-ops
- Launch plan: run /founder-launch

_The panel is simulated buyers and the numbers are projections from your inputs. Confirm demand with real customers and costs with real quotes before you spend. Not financial, legal or tax advice._
