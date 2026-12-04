# MCP third-party client verification

Status as of 2026-12-04. This documents a **real** `@modelcontextprotocol/sdk` client
(`Client` + `StreamableHTTPClientTransport`) connecting over genuine HTTP to the actual
running Docker backend container (`spendguard-backend`, `localhost:4000`) — not a mocked
transport, not an in-process call. This is the same SDK a real third-party MCP client
(Claude Desktop, etc.) would use.

## What was tested and the result

| Check | Result |
|---|---|
| MCP initialization (`initialize`) | OK — real HTTP round trip, session established |
| Tool discovery (`tools/list`) | All 9 tools returned: `get_organization_overview`, `list_clients`, `get_client_spend`, `get_project_usage`, `get_budget_status`, `get_provider_breakdown`, `get_usage_trends`, `get_anomalies`, `get_cost_forecast` |
| Authenticated tool invocation | `get_organization_overview` returned real org data (budget/spend/request totals) for the authenticated org |
| Invalid-input handling | `get_client_spend({clientId: "not-a-real-uuid"})` → `isError: true`, `"MCP error -32602: Invalid uuid at clientId"` — DTO validation rejects malformed input before it reaches any service |
| Not-found / cross-tenant safety | `get_client_spend({clientId: "<valid-uuid-but-nonexistent-or-other-org>"})` → `isError: true`, `"Not found."` — no data leak, no stack trace, no distinction between "doesn't exist" and "belongs to another org" |
| Unauthorized request (garbage key) | Connection rejected at the transport layer: `401`-class `{"error":{"message":"Invalid or revoked MCP API key.","type":"authentication_error"}}` |
| Revoked-key rejection | Created a real key via `POST /api/v1/mcp/keys`, used it successfully, revoked it via `DELETE /api/v1/mcp/keys?id=`, then confirmed the same key is rejected identically to a garbage key |
| Organization isolation | `list_clients` returned only the authenticated org's data (empty, since this demo org has no clients) — consistent with the 2 existing automated cross-org IDOR regression tests in `test/tenant-isolation.spec.ts`, both passing in this session's full-suite run |
| Unintended write operations | All 9 tools are read-only by construction — each calls exactly one existing read-path service method (`OrganizationsService`/`ClientsService`/`AnalyticsService`/`AuditService`/`ForecastService`/`BudgetService`); none accepts a body that mutates state. No write was attempted or possible through MCP in this test. |

Test credential (`live-verification-test`, prefix `sg_mcp_88c7b15`) was created, exercised,
and revoked within this session — no MCP key was left behind.

## What this does NOT prove

- **Not a third-party client.** This used the same SDK a real client would use, over a real
  network call to a real running container, but it was still a script I wrote and ran myself,
  not an actual instance of Claude Desktop or another independent MCP client application
  connecting from a separate machine.
- **Not a non-localhost deployment.** The backend was reachable at `localhost:4000` (Docker
  port-mapped), not a publicly routable or staging host. A real external MCP client (e.g.
  Claude Desktop running on a different machine) would need a reachable, non-localhost
  endpoint — this does not exist yet (see Phase 7 staging readiness).
- **Metrics integration was not independently re-verified this session** — `McpModule` wiring
  into the existing metrics service was reviewed in the original MCP implementation PR but not
  re-exercised with a live assertion here.

## Exact procedure to repeat or extend this test

1. Ensure the Docker stack is up (`docker compose up -d backend postgres redis`) and the
   backend reports healthy.
2. Log in as a seeded user: `POST /auth/login` with the demo credentials in
   `server/prisma/seed.ts`.
3. Create an MCP key: `POST /api/v1/mcp/keys` with the resulting JWT, body `{"name": "..."}`.
   The response's `secret` is shown exactly once.
4. From `server/` (so Node resolves the already-installed `@modelcontextprotocol/sdk`), run a
   script that constructs `new StreamableHTTPClientTransport(new URL('http://localhost:4000/api/v1/mcp'), { requestInit: { headers: { Authorization: \`Bearer ${secret}\` } } })`,
   connects a `Client`, and calls `listTools()` / `callTool()`.
5. Revoke the key afterward: `DELETE /api/v1/mcp/keys?id=<id>`.

## To close the remaining gap (real external client, non-localhost)

Requires, in order:
1. A reachable (non-localhost) deployment target — see the Phase 7 staging checklist in
   `docs/release/BETA_READINESS_REPORT.md`. None exists today.
2. Once reachable: point an actual third-party MCP client (e.g. Claude Desktop's MCP config)
   at `https://<host>/api/v1/mcp` with a real org's MCP key and repeat the same checks above
   from an entirely separate process/machine.

This is an external/infrastructure dependency, not an engineering gap in the MCP
implementation itself — the implementation has now been exercised with the real SDK over
real HTTP against the real running service, including the negative/security paths.
