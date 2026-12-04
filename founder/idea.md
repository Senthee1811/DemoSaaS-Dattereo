# SpendGuard AI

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
  this is a pre-beta-launch gut check, not a pre-build one.
- Engineering status as of 2026-12-03 (update from the 2026-12-02 board/panel run): streaming
  (SSE) is now implemented and Gemini-live-verified; tenant isolation and security are verified;
  client management/attribution, client-level hard budgets, and CSV client reporting are
  implemented and live-verified; Docker deployment is verified. Remaining blocker: OpenAI,
  Anthropic and Groq credentials still need replacing and live verification (only Gemini has
  been verified through the real Docker gateway so far). Stripe billing foundation exists but
  full subscription lifecycle/pricing is still unbuilt. The product positioning has also
  narrowed, matching the board's "strongest version" note below: it is now explicitly pitched as
  agency-focused financial control (trusted client attribution + pre-flight budget reservation +
  financial evidence for client billing), not a generic "unified AI spend dashboard."
