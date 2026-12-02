# SpendGuard AI — Product strategy (Phase 0 baseline)

**Status: working hypothesis, not a final brand decision** — per the revised roadmap's own framing.
This document exists to make that hypothesis explicit and checkable, not to declare it settled.

## Positioning

- **Previous:** "The Financial Control Plane for AI Infrastructure."
- **New working positioning:** AI Cost Control and Client Attribution for Software Agencies.
- **Suggested tagline:** "One gateway. Every client accounted for." (untested — no real customer
  has heard this; treat as a draft, not copy to ship.)
- **Core promise:** help software agencies control AI expenditure across client projects,
  attribute actual provider usage, enforce spending policies before requests are sent, and
  produce trustworthy usage evidence for client billing.

## Initial customer

- **Primary target:** software development agencies, AI automation agencies, software
  consultancies building AI-powered client applications.
- **Initial buyer:** agency founder, technical director, engineering lead, operations manager.
- **Daily users:** developers, technical project managers, operations teams.
- Secondary markets (AI startups, growing SaaS companies) remain possible but should not drive
  the first product experience.

## Differentiator

Compete on: (1) client-level attribution, (2) pre-flight budget admission control, (3)
financial usage reconciliation, (4) invoice-ready cost evidence.

Do not compete primarily on: number of supported providers, model marketplaces, intelligent
routing, MCP breadth, generic analytics dashboards, number of AI features.

## Beta commercial policy

Unchanged from the original beta model: free invitation-based access, BYOK as the default,
customers pay their own upstream provider bills, no SpendGuard subscription charges, billing/
pricing interfaces hidden, no managed inference or customer credit purchasing. Existing Stripe
and subscription infrastructure is preserved for later commercialisation (see
`docs/product/FEATURE_TRUTH_MATRIX.md` for what that infrastructure actually does today —
important caveat: it currently **tracks** subscription status but does not **enforce** it
anywhere, see finding 1 in the repo audit below).

## Why this pivot, not another one — the evidence behind it

This isn't a guess. Three independent sources converged on the same shape before this document
was written:

1. **`founder/board.md`** (three-lens board review: Offers/Hormozi, Monopoly/Thiel, Product/Jobs,
   average 4.3/10, all three "fund if"): its own "strongest version of this business" paragraph
   named almost exactly this positioning — narrow to agencies, lead with per-client attribution
   as the one thing done better than anyone, because the pain is sharper and the buyer is easier
   to find (agencies manage multiple clients by definition).
2. **`founder/competitors.md`** (7 direct + 2 indirect competitors researched from public
   sources): every researched competitor (Portkey, LiteLLM, TrueFoundry, Kong, Cloudflare,
   Vercel, OpenRouter) leads with provider breadth or observability, not hard per-client budget
   enforcement + re-billing attribution as the flagship feature — a real, evidenced gap, not an
   assumption.
3. **`founder/panel/results.md`** (20 simulated buyers, 4 bought / 20%): of the 16 who passed,
   objections clustered almost entirely on two product-readiness gaps (streaming, security/audit
   hardening) — not on positioning or price. Nobody objected "this isn't for me" or "too
   expensive." That's evidence the agency framing itself isn't the blocker; the product gaps are.

**What this strategy does NOT have yet:** a single real agency has validated any of this.
Everything above is simulated-buyer and desk research, explicitly flagged as such in its own
source documents. This is a hypothesis sharpened by evidence, not a hypothesis confirmed by
customers. Phase 7 (closed agency beta, 5-10 design partners) is the step that actually tests it.

## Open questions this document does not resolve

- The reported `spendguard.co` name collision (roadmap §11.3) — needs real brand/trademark
  research and legal advice, not resolved here.
- The reported Portkey/Palo Alto Networks acquisition claim (roadmap §11.2) — unconfirmed by any
  research done so far; treat as unknown, not as fact in either direction.
