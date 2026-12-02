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
  this is a pre-beta-launch gut check, not a pre-build one. Known open engineering gaps per the
  team's own audit: streaming (SSE) support, full Stripe subscription lifecycle, and some
  security/audit hardening are still in progress.
