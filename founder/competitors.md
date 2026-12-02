# Competitor map — SpendGuard AI (multi-provider AI gateway + spend governance)

Scope: online market (not local), researched via public sources only — vendor pricing/docs
pages, GitHub, G2, Product Hunt, and independent developer write-ups. Every fact below is
linked in `competitors.csv`'s `url`/`source_date` columns or inline here. Several exact current
homepage taglines could not be confirmed live (search tooling returned cached/indexed snapshots,
not a live page fetch) — those are marked "per cached snapshot" or "unconfirmed" rather than
stated as fact. No competitor, price, or review was invented.

## The table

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

## Price range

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

## The positioning map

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

## What their customers complain about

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

## The gap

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

## The threat — who could copy this fastest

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
