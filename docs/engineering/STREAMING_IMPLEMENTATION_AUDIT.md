# Streaming Implementation Audit (Phase 0, Milestone 1A)

> **Status update (this session): implemented and locally verified.** The Phase 0 audit below
> (originally read-only) is kept as the design record; the plan it describes has since been built
> exactly as proposed, with no architectural deviation. Evidence:
> - `gateway.controller.ts`: the `stream_unsupported` 400 rejection described in "Current streaming
>   blockers" item 1 is gone; the handler branches on `gatewayRequest.stream` and calls
>   `gatewayService.processChatCompletionStream(gatewayRequest, res)`.
> - `gateway.service.ts`: `processChatCompletionStream` exists, reuses `reserveCapacity`/
>   `settleHold`/`releaseHold`/`logSuccessfulRequest` verbatim via the shared `finalizeCompletion`
>   helper (also used by non-streaming `processChatCompletion`), and funnels success, provider
>   error, partial-content, and client-disconnect termination paths into that one finalize call.
> - All four adapters implement `executeStream` (fetch + `ReadableStream` parsing, no SDK):
>   `openai.adapter.ts:32`, `groq.adapter.ts:39`, `gemini.adapter.ts:169`, `anthropic.adapter.ts:192`.
> - `gateway/sse-writer.ts` provides `writeSseHeaders`/`writeSseDelta`/`writeSseDone`/`writeSseError`
>   with correct `data: ...\n\n` framing and the `[DONE]` terminal marker.
> - Tests: `test/gateway-streaming.spec.ts` and `test/provider-streaming-contracts.spec.ts` (48
>   tests, all passing — controller/protocol, per-provider adapter, and financial-integrity cases:
>   reservation-before-upstream, exactly-once settlement, disconnect/error partial-usage settlement,
>   overrun recording, idempotent duplicate-termination handling). Full backend suite: 991 passed /
>   1 pre-existing unrelated flaky timing test (`provider-errors.spec.ts`, passes in isolation, not
>   touched by this work) / 114 skipped, out of 1106. Production build (`npm run build`) succeeds.
> - Not independently re-verified this session: live calls against real provider endpoints
>   (OpenAI/Anthropic/Gemini/Groq) and a real reverse-proxy deployment — both remain
>   automated-test-verified only, consistent with the honesty requirement in the milestone spec.
>
> Everything below this line is the original Phase 0 audit, unmodified.

Read-only audit. No code changed. Every claim below is grounded in a file:line citation from
this session's direct reading of the current (post-security-milestone) working tree.

## Relevant files and responsibilities

| File | Responsibility |
|---|---|
| `gateway/gateway.controller.ts` | Auth (gateway key or dashboard session), attribution, billing entitlement, pricing pre-check, calls `GatewayService`, writes the HTTP response via `@Res()` |
| `gateway/gateway.service.ts` | `processChatCompletion`: the entire financial lifecycle — reservation, adapter dispatch, settlement, ledger write, anomaly enqueue |
| `gateway/adapters/*.adapter.ts` | One per provider (OpenAI, Anthropic, Gemini, Groq), each `execute()`s a single non-streaming HTTP call and returns `AdapterExecutionResult` |
| `gateway/adapters/provider-http.ts` | Shared `postProviderJson` (fetch + AbortController timeout + error normalization) used by all four adapters |
| `gateway/adapters/openai-compatible.ts` | Shared OpenAI-compatible body builder/response parser (OpenAI + Groq both use it) |
| `gateway/adapters/provider.adapter.interface.ts` | `GatewayChatRequest`/`AdapterExecutionResult` shapes; `stream?: boolean` already exists on the request type but is never set true |
| `budget/budget.service.ts` | `reserveCapacity` / `settleHold` / `releaseHold` / `markPendingPersist` / `clearPendingPersist` — the financial state machine wrapping Redis |
| `redis/redis.service.ts` | Lua-atomic `reserveHold`/`settleHold`/`releaseHold`, each keyed by request ID with a `finalizedKey` idempotency marker |
| `gateway/request-ledger.queue.ts` + processor | Durable retry queue so a DB write failure after settlement never loses the charge |
| `pricing/pricing.service.ts` | `resolveProvider`, `isModelPriced`, `requireModelPrice`, `estimateReservationTokens`, `computeCost`/`computeMaxCost` |

## The current non-streaming request lifecycle (exact trace)

```
Incoming Request
  → gateway.controller.ts:89 createChatCompletion (body shape check, stream rejection at :111-116)
  → Authentication: gateway.controller.ts:138-195 (sg_ key) or :197-226 (dashboard session JWT)
  → Validation: body.model/messages shape check :98-109; isModelPriced :236-238
  → Entitlement: billingService.assertEntitled(resolvedOrgId) :232 (added this session, pre-reservation)
  → Attribution: resolveAttribution(...) :244-251
  → Provider Resolution: pricingService.resolveProvider(req.model) — gateway.service.ts:58
  → Cost Estimation: requireModelPrice + estimateReservationTokens + computeMaxCost — gateway.service.ts:64-70
  → Budget Reservation: budgetService.reserveCapacity(...) — gateway.service.ts:99-104 (throws 429/503 before any provider call if rejected)
  → Provider Call: one of four adapters' execute() — gateway.service.ts:166-175
  → Usage Capture: computeCost(priceRow, adapterResult.promptTokens, adapterResult.completionTokens, {...}) — gateway.service.ts:191-194
  → Settlement: budgetService.markPendingPersist then settleHold(hold, costEstimate) — gateway.service.ts:217-219
  → Persistence: logSuccessfulRequest → prisma.request.create, durable-queued on failure — gateway.service.ts:233, :430-530
  → Response: gateway.controller.ts:268-275 (res.setHeader + res.status(200).json(payload))
```

On a provider error, the path diverges at the adapter call: `releaseHold` + `recordFailedAttempt`
(gateway.service.ts:176-185), never reaching settlement.

## Existing financial lifecycle — idempotency (THE key finding)

**Settlement is already idempotent per request ID, and this predates streaming entirely.**
`redis.service.ts:220-259`: `settleHold` and `releaseHold` both consult a `finalizedKey(requestId)`
marker set atomically inside the same Lua script (`SETTLE_HOLD_LUA`/`RELEASE_HOLD_LUA`,
`budget-holds.lua`), with a `FINALIZED_MARKER_TTL_SEC` TTL. The service-layer docstring states it
plainly: *"Idempotent per request ID: a second settle (or a settle after release) changes
nothing."* (`budget.service.ts`, directly above `settleHold`). `gateway.service.ts:221` already
counts `spendguard_duplicate_settlement_attempts_total` when a second settle attempt is detected
— i.e. the system was already built expecting multiple termination paths to race, and streaming
only adds more of them (client disconnect, provider stream error, timeout). **No new idempotency
mechanism is needed. Reuse `budgetService.settleHold`/`releaseHold` exactly as they exist.**

The one new requirement: the **persistence** step (`logSuccessfulRequest` → `prisma.request.create`)
is not itself guarded by a unique constraint visible in this audit beyond the `id: reqId` primary
key, which already makes a duplicate `create` fail loudly (P2002) rather than double-write — so a
streaming code path that accidentally calls `logSuccessfulRequest` twice for one `reqId` will
throw, not silently duplicate. That's a safe failure mode, but the implementation must still
ensure finalization (settle + persist) is reached from exactly one code path per stream, not
guarded only by this safety net.

## Provider adapter capabilities

All four adapters use **raw `fetch`**, not an official provider SDK — confirmed via
`provider-http.ts` and each adapter file; `server/package.json` has no `openai`, `@anthropic-ai/sdk`,
or `@google/generative-ai` dependency (grep found none). This simplifies the milestone
considerably: there is no SDK streaming/cancellation API to reverse-engineer, because none is
used. Streaming is a matter of reading `fetch`'s own `Response.body` as a `ReadableStream` and
parsing each provider's SSE text format by hand; cancellation is the same `AbortController`
already used for the non-streaming timeout (`provider-http.ts:197-198`).

| Provider | Streaming available | Request shape change | Response format | Usage in final event? | Cancellation |
|---|---|---|---|---|---|
| OpenAI | Yes — `stream: true` in the existing `/chat/completions` body | add `stream: true`, optionally `stream_options: {include_usage: true}` | `data: {...}\n\n` chunks, `choices[0].delta.content`; terminal `data: [DONE]` | Only if `stream_options.include_usage` is set, in a final chunk with empty `choices` | `AbortController.abort()` on the same signal already passed to `fetch` |
| Groq | Yes — identical to OpenAI (confirmed: `groq.adapter.ts` reuses `openai-compatible.ts` verbatim for the non-streaming case) | same as OpenAI | same as OpenAI | Same `stream_options` mechanism (Groq's API is OpenAI-compatible) | same |
| Anthropic | Yes — `stream: true` in the existing `/messages` body | add `stream: true` | named SSE events: `event: message_start`, `content_block_delta` (`delta.text`), `message_delta` (carries `usage.output_tokens`), `message_stop`; no `[DONE]` marker | `message_start` has initial `usage.input_tokens`; `message_delta.usage.output_tokens` is the running/final output count | same `AbortController` |
| Gemini | Yes — but a **different endpoint**: `:streamGenerateContent?alt=sse` instead of `:generateContent` | change URL suffix, no body field change | `data: {...}\n\n` chunks shaped like the non-streaming body (`candidates[0].content.parts`); Google does not send a `[DONE]` marker, the stream simply ends | `usageMetadata` typically only appears on the last chunk | same `AbortController` |

Source of truth for the above: each provider's publicly documented API contract (this session did
not make a live call to verify against real traffic — flagged honestly as **not live-verified**,
consistent with the milestone's own Phase 7E requirement not to claim integration/live verification
that wasn't actually run).

## Current streaming blockers

1. `gateway.controller.ts:111-116` — hard 400 `stream_unsupported` rejection, before any other
   processing. This is the only code-level blocker; everything downstream (budget reservation,
   settlement, persistence) already has the right shape to be reused.
2. No adapter has any SSE parsing code — `execute()` always awaits the full non-streaming JSON body.
3. The `@Res()` response in the controller is already manual (`res.status(200).json(payload)` at
   :275), which is actually an *enabler*, not a blocker: there's no Nest response interceptor to
   fight, so writing raw SSE bytes to the same `res` object for the streaming branch is a natural
   extension of the existing pattern, not a new one.
4. Test fixtures: the existing `res` mock in `gateway-financial.spec.ts:238` only stubs
   `setHeader`/`status`/`json` — a streaming test will need `write`/`end`/`writeHead`/`on('close')`
   added to that mock shape.

## Proposed integration points (smallest diff shape)

- **Controller** (`gateway.controller.ts`): after the existing entitlement/pricing checks (same
  line, ~:232-238, unchanged), branch once on `body.stream`:
  - `false`/absent (today's only path): unchanged, calls `processChatCompletion` exactly as now.
  - `true`: call a new `gatewayService.processChatCompletionStream(req, res)` that takes the
    Express `res` directly (already available via `@Res()`) and writes SSE itself, returning
    `void` (the method owns the response lifecycle instead of returning a JSON payload for the
    controller to serialize). The same input-construction code (attribution, gatewayKeyLimits,
    resolvedOrgId/ProjectId) is reused unchanged for both branches — no duplication there.
- **Service** (`gateway.service.ts`): add `processChatCompletionStream`, structured as the same
  numbered steps `processChatCompletion` already follows (1a/1b reservation unchanged, verbatim
  reuse of `budgetService.reserveCapacity`), branching only at step 3 (provider dispatch) into a
  new adapter method, and converging back onto the *exact same* `markPendingPersist` →
  `settleHold` → `logSuccessfulRequest` → `enqueueAnomalyCheck` sequence used today — called from
  one finalization function reached from every termination path (success, provider error, client
  disconnect, timeout), each reached via its own listener but funneling into one `finalize()`
  closure so settlement/persistence genuinely happens only once per request regardless of which
  event fires first.
- **Adapters**: each gets a new `executeStream()` alongside the existing `execute()` (not a
  replacement — non-streaming must keep working unchanged, per the milestone's own requirement).
  `executeStream()` returns an async generator or an object exposing `{ chunks: AsyncIterable<...>,
  abort(): void }` so the service can iterate without the adapter knowing anything about Express.
  A new shared `provider-http.ts` helper (`postProviderStream`, sibling to `postProviderJson`)
  handles the fetch/AbortController/non-2xx-before-streaming-starts logic identically to today,
  diverging only after `resp.ok` is confirmed, where it returns the raw body stream instead of
  buffering+parsing JSON.
- **SSE writing**: a small new module (e.g. `gateway/sse-writer.ts`) wrapping `res.write()` with
  correct `data: ...\n\n` framing, headers (`Content-Type: text/event-stream`, `Cache-Control:
  no-cache`, `Connection: keep-alive`, and `X-Accel-Buffering: no` since no nginx config exists in
  this repo to set it at the proxy level — see Risks below), and the terminal `[DONE]` + final
  `res.end()`.

## Risks and mitigation

1. **Multiple termination paths racing** (client disconnect fires while a provider chunk is
   in-flight; provider errors mid-stream after some chunks already billed). *Mitigation*: exactly
   one `finalize(outcome)` closure per request, idempotent by construction (only ever called once
   via a local boolean guard) on top of the already-idempotent `settleHold`/`releaseHold` — belt
   and suspenders, not a new mechanism.
2. **Missing final usage event** (if a client disconnects before the provider's usage-bearing
   chunk arrives, or a provider omits it). *Mitigation*: reuse the existing
   `usageEstimated`/`ESTIMATED` vs `CONFIRMED` distinction already modeled end-to-end
   (`adapterResult.usageEstimated`, `Request.usageStatus` — `gateway.service.ts:468`); settle with
   the best available estimate via the existing token estimator (`estimateChatTokens`,
   already imported in `gateway.service.ts:20`), exactly the same path non-streaming already
   takes when a provider omits usage.
3. **No reverse-proxy config exists in this repo** (no nginx, no docker-compose buffering
   directives found). *Mitigation*: do not invent proxy config for an infrastructure layer that
   isn't part of this repo. Document the requirement (`X-Accel-Buffering: no`-equivalent, disabled
   response buffering, if a proxy is added later) rather than guessing at settings for infra that
   doesn't exist here.
4. **Gemini's different URL shape** (`:streamGenerateContent?alt=sse` vs `:generateContent`) is
   easy to miss if the streaming path is built provider-agnostically first. *Mitigation*: keep the
   per-provider URL/body construction inside each adapter (already the pattern), only the SSE
   forwarding/finalization logic is shared.
5. **Test mock gap**: existing `res` test doubles don't support `write`/`on('close')`.
   *Mitigation*: extend the shared test helper, don't invent a parallel one.

## Files expected to change for the real implementation

- `gateway/gateway.controller.ts` (branch on `body.stream`, remove the 400 rejection)
- `gateway/gateway.service.ts` (new `processChatCompletionStream`)
- `gateway/adapters/provider.adapter.interface.ts` (extend `ProviderAdapter` with an optional
  streaming method; `AdapterExecutionResult`'s shape is reused for the final usage summary)
- `gateway/adapters/provider-http.ts` (new `postProviderStream`)
- `gateway/adapters/openai-compatible.ts` (new SSE chunk parser, shared by OpenAI + Groq)
- `gateway/adapters/anthropic.adapter.ts`, `gemini.adapter.ts`, `groq.adapter.ts`,
  `openai.adapter.ts` (each gets `executeStream`)
- New: `gateway/sse-writer.ts`
- `RELEASE_BLOCKERS.md`, `docs/product/FEATURE_TRUTH_MATRIX.md` (status updates once implemented)
- Tests: new spec file(s) for streaming controller/adapter/financial-integrity behavior; the
  existing `res` mock shape extended in `test/gateway-financial.spec.ts`-adjacent helpers

No architectural blocker requiring a decision before implementation was found — the existing
reservation/settlement engine is already shaped for exactly this (idempotent, estimate-vs-actual
aware), and the one real design choice (how finalization funnels every termination path into one
idempotent call) is a known, bounded pattern, not an open question.
