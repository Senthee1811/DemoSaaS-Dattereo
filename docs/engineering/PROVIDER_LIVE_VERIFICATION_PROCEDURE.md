# Provider live-verification procedure (OpenAI, Anthropic, Groq)

Status as of 2026-12-04: **prepared, not executed** for OpenAI/Anthropic/Groq — `server/.env`'s
keys for all three are still rejected directly by each provider's own API (checked once this
session, not repeatedly retried, per instruction). Gemini remains the only provider that has
actually completed this procedure (see `RELEASE_BLOCKERS.md` item 1/8 and
`docs/engineering/PROVIDER_DEPLOYMENT_VERIFICATION.md`), and stays the regression baseline every
other provider is compared against.

This document exists so that the moment valid credentials are supplied, verification can run
immediately with no design decisions left to make — it reuses the existing, already-built test
infrastructure, no new harness.

## Step 0 — supply credentials (user action, outside chat)

Save valid keys into `server/.env` (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`) through
your own local editor or secret manager. Never paste a key into a chat message — nothing in this
procedure asks for that.

## Step 1 — adapter-level live contract test (existing harness, unmodified)

Covers: authentication, non-streaming execution, streaming execution, provider-reported usage
(not estimated), token accounting, rejected-key handling, unknown-model handling — per provider,
independently.

```
cd server
LIVE_PROVIDER_TESTS=1 \
  LIVE_OPENAI_API_KEY=<value from your own secret store, not pasted here> \
  LIVE_ANTHROPIC_API_KEY=<...> \
  LIVE_GROQ_API_KEY=<...> \
  npm run test:providers:live
```

Only set the variable for the provider(s) you have keys for right now — the harness reports any
other provider as `NOT RUN` (not a failure, not a pass; genuinely untested) rather than silently
skipping it. Read the printed `LIVE PROVIDER RESULTS` table at the end of the run; a `FAIL` row
includes the provider's own rejection reason with the key itself redacted.

This is the same harness (`server/test/live/providers.live.ts`) that already exists in the repo —
it was not written for this phase and nothing about it was changed. It talks to the real adapters
(`OpenAIAdapter`/`AnthropicAdapter`/`GroqAdapter`), not mocks, and spends a few real cents per
provider (bounded: at most 2 billable calls, ≤16 output tokens each).

## Step 2 — gateway-level smoke test (reservation, settlement, attribution)

The adapter test above does not go through `GatewayController`/`GatewayService`, so it cannot
prove budget reservation, settlement, release-on-failure, or client/project attribution — those
only exist at the gateway layer. Repeat, per provider, the same procedure already used to
live-verify Gemini (see `docs/engineering/PROVIDER_DEPLOYMENT_VERIFICATION.md` for the exact
commands used there):

1. Ensure the Docker backend is rebuilt with current code and healthy (`docker compose build
   backend && docker compose up -d backend`, then `GET /health/ready`).
2. Create a throwaway org/project/client/gateway key (or reuse a disposable test org) with a
   small, deliberate budget cap (e.g. `$0.01`) on the project.
3. Send one real non-streaming request through `POST /api/v1/chat/completions` naming the
   provider's model, using the real gateway key — confirm: the request settles with a real
   provider-reported cost, the project's spend updates by that exact amount, and the request
   record carries the correct `clientId`/`projectId` attribution.
4. Send one real streaming request (`stream: true`) the same way — confirm SSE chunks arrive and
   the stream settles exactly once.
5. Intentionally exceed the budget cap with a second request — confirm it is rejected **before**
   the provider call goes out (`budget_exceeded`-class error), not after.
6. Use an intentionally wrong provider key (temporarily swap the env var) — confirm the reserved
   amount is released, not left stuck, and the failure is recorded.
7. Delete the throwaway org/project/client/key afterward — never leave live-test data behind.

## What NOT to do

- Do not retry an already-confirmed-invalid key repeatedly across sessions — check once per
  session at most (this session checked once).
- Do not run Step 2 against a shared/production-adjacent org — always a disposable throwaway.
- Do not claim "multi-provider verified" from Step 1 alone — Step 2 is required to claim the
  financial/attribution behavior specifically, since that logic lives in the gateway, not the
  adapter.

## Acceptance

A provider is "live-verified" (not "implemented, mock-tested only") only once **both** steps pass
for it. Record the result in `RELEASE_BLOCKERS.md` item 1/8, `docs/release/BETA_READINESS_REPORT.md`,
and `founder/beta/FINAL_BETA_PITCH.md`'s provider table — all three, so the claim can't drift
between documents.
