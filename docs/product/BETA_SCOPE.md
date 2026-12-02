# Agency beta — scope

## In scope for the agency closed beta

- Authentication, organizations, teams (existing).
- Projects, gateway, BYOK provider key management (existing, verified solid — see
  `docs/product/FEATURE_TRUTH_MATRIX.md`).
- OpenAI, Anthropic, Gemini, Groq — non-streaming today; streaming is Phase 1 and gates wider
  agency rollout (it was the #1 reason the simulated buyer panel passed).
- Budget enforcement (pre-flight reservation) at the project level today; client-level scopes
  are Phase 3 net-new work.
- Request monitoring, cost analytics, cost attribution (project-level, existing).
- **New for this positioning:** client entity, client↔project association, client-level budget
  admission control, client cost reports with CSV export (Phase 3).
- Notifications/alerts (existing).

## Explicitly out of scope for the initial agency beta

- Pricing pages, subscription selection, upgrade controls — billing stays hidden (unchanged
  policy). Note: this is currently *easy* to keep hidden because nothing enforces subscription
  status anyway (see `RELEASE_BLOCKERS.md` #4) — hiding the UI is necessary but not sufficient;
  don't let "billing is hidden" stand in for "billing is safe to turn on later" without closing
  that gap first.
- Managed inference, customer credit purchasing.
- Intelligent model routing, automatic provider fallback.
- Full accounting integrations, invoice issuance.
- MCP write operations.
- Large UI redesign or gateway architecture replacement.

## Recruitment target (Phase 7, not yet started)

5-10 design-partner agencies: already using multiple AI providers, building AI features for
clients, re-billing AI usage, or who've been burned by a surprise provider bill. Founder-led
outreach, not paid marketing. This is a testing target, not a market-size claim.
