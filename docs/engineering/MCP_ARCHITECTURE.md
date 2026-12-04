# MCP Architecture (Phase 1)

## Summary

MCP is implemented as an additional HTTP endpoint on the existing NestJS backend
(`POST/GET/DELETE /api/v1/mcp`), using the official `@modelcontextprotocol/sdk` (`1.32.2`,
confirmed compatible with this repo's Node 24 / TypeScript 5.7). It is a thin, read-only
protocol adapter over existing application services — it introduces no new business logic,
no new financial code path, and no new tenant-isolation mechanism. It reuses the exact
`OrganizationsService` / `ClientsService` / `AnalyticsService` / `InsightsService` read methods
every dashboard page already calls.

## Transport decision: Streamable HTTP, stateless mode

MCP defines two standard transports: stdio (for a locally spawned child process) and Streamable
HTTP (for a remote, multi-tenant server). SpendGuard is a hosted multi-tenant web backend, not a
tool meant to be spawned per-user as a subprocess, so **stdio is not applicable** here — it has no
way to carry an organization-scoped credential or run behind the existing Docker/reverse-proxy
deployment. **Streamable HTTP is the only transport that fits the existing architecture.**

Within Streamable HTTP, the SDK offers *stateful* mode (a server-generated session ID, in-memory
per-session state) and *stateless* mode (`sessionIdGenerator: undefined`, a fresh transport/server
pair per request). **Stateless mode is used**, for the same reason the rest of this backend has no
sticky in-process session state: multiple backend replicas are a reasonable future deployment
shape, and a stateless design needs no sticky-session load balancing, no cross-replica session
store, and no new failure mode for "the pod holding your MCP session restarted." Every tool call is
already authenticated from scratch (one Bearer token header), so there is no meaningful latency or
functionality cost to statelessness here — unlike a long-lived agentic session with server-pushed
notifications, these are simple read queries.

## Authentication: a new, dedicated MCP API key

**Decision: MCP needs its own credential type.** Neither existing credential fits:

- The JWT access/refresh pair is short-lived (15m/7d) and tied to a browser session
  (`UserSession`) — unsuitable for a long-running external MCP client configuration.
- `GatewayApiKey` is *project*-scoped and carries gateway rate limits/budget fields that have
  nothing to do with reporting — reusing it would either leak gateway semantics into MCP or
  require awkward overloading of an unrelated model.

**New model**: `McpApiKey` (`orgId`, `name`, `keyPrefix`, `hashedSecret`, `isActive`,
`createdById`, `lastUsedAt`, `revokedAt`) — *organization*-scoped, not project-scoped, because MCP
tools report across an org's clients/projects. It reuses `EncryptionService.generateGatewaySecret()`
/`hashToken()` verbatim (just a new prefix, `sg_mcp_...`) — **no new cryptography was written**,
matching the "do not duplicate" rule in the mandate. A key is created/listed/revoked through a
small CRUD surface (`McpKeysController`, mirroring `KeysController`'s existing revoke-by-id
pattern), auditable the same way gateway-key creation already is (`AuditLog` row on
create/revoke, matching `key.gateway.created`/`key.gateway.revoked`).

**Request-time authentication**: the MCP endpoint is `@Public()` (bypasses the global JWT guard,
exactly like `GatewayController` already is) and does its own lookup: `Authorization: Bearer
sg_mcp_...` → `hashToken()` → `McpApiKey.findUnique({ hashedSecret })` → `orgId`. **`orgId` is
never taken from a tool argument or any other part of the request** — it is resolved once, before
any tool runs, and closed over by every tool handler for that single request. This is the same
non-negotiable rule the gateway controller already enforces for `projectId`.

## Organization context resolution

Because stateless mode constructs a fresh `McpServer` per HTTP request, the trusted `orgId` (and
the key's own id, for `lastUsedAt` bookkeeping) is resolved **before** the `McpServer` is
constructed, then captured by closure in every `registerTool` callback. No tool handler re-derives
or re-validates organization identity — there is exactly one place or lookup, verified in Phase 3's
tenant-isolation tests.

## Tool registration

Nine read-only tools (`get_organization_overview`, `list_clients`, `get_client_spend`,
`get_project_usage`, `get_budget_status`, `get_provider_breakdown`, `get_usage_trends`,
`get_anomalies`, `get_cost_forecast`) are registered via `McpServer.registerTool(name, { title,
description, inputSchema: <zod shape> }, handler)`. Every `inputSchema` is a Zod object — the SDK
validates arguments before the handler runs, so a handler never receives a malformed shape (e.g. a
non-UUID `clientId`). Every handler:

1. Calls exactly one existing service method (no new SQL, no new aggregation logic).
2. Catches any error and returns an MCP tool error result (`isError: true`) with a safe, generic
   message — never a raw Prisma/Postgres error or a stack trace.
3. Returns structured JSON as the tool's `content` (a single `text` block containing
   `JSON.stringify(result)`), which is the conventional MCP pattern for structured tool output
   this SDK version supports without also requiring a JSON-Schema `outputSchema` round-trip.

## Input validation

Argument shapes are minimal and intentionally narrow: UUIDs are validated with `z.string().uuid()`,
free-form strings bounded with `.max()`, numeric ranges (e.g. `days`) bounded with `.min()/.max()`.
This mirrors the existing `class-validator` discipline elsewhere in the codebase, just expressed in
Zod because that is the schema language the MCP SDK itself consumes.

## Error handling

| Failure | MCP-visible result |
|---|---|
| Missing/malformed Authorization header | JSON-RPC-level 401 from the HTTP layer (before any MCP message is parsed) |
| Invalid/revoked/unknown MCP key | 401, generic "Invalid or revoked MCP API key" |
| Valid key, tool resolves a foreign-org resource id | Tool returns "not found" — **identical response whether the id belongs to another org or doesn't exist at all**, so a caller cannot distinguish "exists but not yours" from "doesn't exist" (the same information-disclosure discipline already used by every existing `NotFoundException` in this codebase) |
| Invalid tool arguments | SDK-level schema validation error, before the handler runs |
| Unexpected internal error | Caught, logged server-side (no secrets, no stack trace to the client), generic tool error returned |

## Audit strategy

Every MCP tool invocation writes a lightweight `AuditLog` row (`actor` = the MCP key's id/name,
`action` = `mcp.tool.<name>`, `orgId`), reusing the existing `AuditLog` model and its DB-level
append-only trigger (`docs/security/TENANT_ISOLATION_VERIFICATION.md` / the
`audit_log_immutable` migration) — no new audit mechanism. `McpApiKey.lastUsedAt` is updated
fire-and-forget on each call, matching `GatewayApiKey`'s own `lastUsedAt` update pattern exactly.

## Rate limiting

Reuses the existing per-minute RPM pattern already implemented for gateway keys
(`gw:rpm:<keyId>:<minuteBucket>` in Redis, `client.incr` + `expire`) — ported to MCP keys as
`mcp:rpm:<keyId>:<minuteBucket>` with a conservative fixed cap (read-only reporting traffic does
not need the gateway's configurable-per-key limits). This is a direct copy of an existing,
already-tested pattern, not new rate-limiting logic.

## Deployment considerations

No new container, process, or port — the MCP endpoint is mounted on the existing backend's
existing Express app via a new NestJS controller, so it inherits the existing Docker health check,
TLS termination point (if any is added later), and horizontal-scaling story unchanged. The only new
requirement: an MCP client (Claude Desktop, another MCP-compatible assistant, etc.) must be
configured with the backend's base URL + `/api/v1/mcp` + a generated `sg_mcp_...` key, the same way
it would configure the gateway's OpenAI-compatible endpoint today.

## Threat model

| Threat | Mitigation |
|---|---|
| Stolen MCP key reads another org's data | Impossible by construction — the key's own row *is* the org scope; there is no argument that can override it |
| Caller passes another org's id as a tool argument (e.g. a guessed `clientId`) | Every tool's underlying service call is itself org-scoped (the same `ClientsService`/`AnalyticsService` methods the dashboard uses) — a foreign id resolves to "not found," not a leak |
| Key leaked in logs/version control | Keys are never logged (only `keyPrefix` is ever displayed after creation, same as gateway keys); the full secret is shown exactly once, at creation |
| Replay of a revoked key | `isActive`/`revokedAt` checked on every request before any tool call |
| Tool used to mutate financial data | Structurally impossible — no tool in this release calls a mutating service method; this is enforced by code review, not a runtime flag, in Phase 2 |
| Brute-forcing a key | Keys are 192 bits of randomness (`crypto.randomBytes(24)`, same as gateway keys) — not a realistic attack surface, and rate-limited regardless |
| MCP endpoint exploited to probe non-MCP backend internals | The endpoint only parses JSON-RPC MCP envelopes via the SDK; it does not expose a generic query/eval surface |

## Known limitations (be honest about these)

- Read-only in this release, by mandate — no "create a client," "assign a project," or "adjust a
  budget" tool exists yet. A future phase could add these following the exact same org-scoping
  discipline, with explicit mutation-audit requirements.
- No per-tool fine-grained permission scoping within an org (an MCP key can call any of the nine
  tools) — appropriate for a single-tenant-per-key design where the org itself is the trust
  boundary; revisit if a future requirement needs read-only-for-some-tools keys.
- Stateless mode means no server-initiated push notifications (e.g. "budget just got blocked") —
  out of scope for a reporting-only tool set.
- Verified so far: unit tests + an in-process integration test using the SDK's own
  `InMemoryTransport` pair (a conformant MCP client talking to a conformant MCP server, just
  without a real HTTP hop) and a live HTTP round-trip via `supertest` against the actual NestJS
  route. **Not yet verified**: a third-party MCP client application (e.g. Claude Desktop) connecting
  over the network to a running Docker container — flagged honestly in Phase 3, attempted there.
