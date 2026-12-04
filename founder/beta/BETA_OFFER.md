# Beta Offer

## Target customer

Software agencies (2-40 people) building AI-powered features for multiple clients across OpenAI,
Anthropic, Gemini, and/or Groq, who currently attribute and bill client AI usage manually (a
spreadsheet, or not at all) and have no pre-flight way to stop a client's usage from exceeding
what they've agreed to pay for.

## Beta scope — stated honestly, matching `docs/release/BETA_READINESS_REPORT.md`

**What's included and live-verified:**
- The gateway, for **Gemini** — non-streaming and streaming, real cost/settlement numbers, Docker-
  verified.
- Per-project and per-client budget enforcement (atomic Redis reservation, tested for concurrency,
  live-verified blocking real requests at a real cap).
- Agency/client hierarchy: create clients, assign projects, get per-client spend reports, export a
  client-filtered CSV for invoicing evidence.
- Optional per-client markup for billable-amount reporting (actual cost vs. what you'd invoice).
- MCP integration (read-only): query org/client/project spend, budget status, and forecasts from
  Claude Desktop or another MCP-compatible assistant.
- Tenant isolation, independently audited and regression-tested (16 cross-org tests, live attacks
  against a running container, all rejected).

**What's included but NOT yet independently live-verified:**
- OpenAI, Anthropic, and Groq support — implemented, adapter-tested against mocked provider
  responses, but credentials to verify them against the real providers have not been available.
  **Do not route production client traffic through these three providers expecting the same
  verification level as Gemini.**

**What's explicitly NOT included in this beta:**
- Agency billing/markup is reporting-only — SpendGuard does not generate invoices or integrate
  with accounting software.
- No client-facing portal or client logins — the agency is the only user; clients are a data
  dimension, not accounts.
- No managed inference, no SpendGuard credits — this remains BYOK; you pay providers directly.
- No SpendGuard-hosted staging/production environment — this beta runs on your own Docker Compose
  deployment, not a SpendGuard-hosted instance.

## Pricing

Free during this beta. See `PRICING_HYPOTHESIS.md` for the (unset, provisional) hypothesis for
when a paid tier eventually launches — no price will be set or billed during this beta.

## Feedback expectations

Beta participants are asked to:
1. Report any tenant-isolation or financial-accounting discrepancy immediately — these are the two
   categories this product cannot responsibly launch widely with any unresolved defect.
2. Confirm or disconfirm, with real usage, whether per-client budget enforcement and spend
   reporting actually reduce the billing-accuracy pain `AGENCY_VALIDATION_PLAN.md` is built to
   test.
3. Participate in one structured conversation (per `AGENCY_VALIDATION_PLAN.md`) about pricing,
   provider mix, and whether MCP is something they'd actually use day to day.

## Onboarding

1. Deploy via the existing Docker Compose stack (postgres, redis, backend, frontend) — see the
   repo's `docker-compose.yml` and `docs/engineering/AGENCY_CLIENT_ATTRIBUTION.md`.
2. Register an organization, connect provider keys (BYOK).
3. Create clients, assign existing or new projects to them, optionally set per-client budgets
   and markup.
4. Point client-project AI calls at the gateway URL instead of calling providers directly.
5. Optional: create an MCP API key (`docs/integrations/MCP_INTEGRATION.md`) and connect an
   MCP-compatible assistant for spend/budget queries.

## Exit criteria for this beta phase

- At least one real agency (from `AGENCY_VALIDATION_PLAN.md`) running real client traffic through
  Gemini for a sustained period with no billing or isolation incident.
- OpenAI and/or Anthropic credentials obtained and live-verified, closing the dominant objection
  the simulated panel identified (12 of 13 "no" reasons cite exactly this gap).
- A pricing hypothesis tested against real willingness-to-pay data, not just the simulated panel.

Meeting these moves the product from "limited design-partner beta" toward a broader, priced beta —
not meeting them means staying in this phase, not force-advancing past them.
