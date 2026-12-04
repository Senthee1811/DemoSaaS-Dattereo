# MCP Integration Guide

SpendGuard AI exposes a read-only [Model Context Protocol](https://modelcontextprotocol.io) server
so AI assistants (Claude Desktop, or any MCP-compatible client) can query your organization's spend,
budgets, clients, and forecasts directly. For the design rationale and security model, see
`docs/engineering/MCP_ARCHITECTURE.md`.

## 1. Create an MCP API key

In the dashboard (or directly via the API, as an OWNER/ADMIN):

```
POST /api/v1/mcp/keys
Authorization: Bearer <your dashboard session token>
Content-Type: application/json

{ "name": "Claude Desktop" }
```

Response (the `secret` is shown **exactly once** — store it now, it cannot be retrieved again):

```json
{
  "id": "…",
  "name": "Claude Desktop",
  "keyPrefix": "sg_mcp_a1b2c3d",
  "secret": "sg_mcp_a1b2c3d4e5f6...",
  "createdAt": "2026-12-03T00:00:00.000Z"
}
```

List or revoke keys:

```
GET    /api/v1/mcp/keys
DELETE /api/v1/mcp/keys?id=<key-id>
```

A revoked key is rejected immediately on its next request.

## 2. Connect an MCP client

The endpoint is `POST/GET/DELETE <your backend URL>/api/v1/mcp`, using the Streamable HTTP
transport (stateless — no session to manage). Authenticate with:

```
Authorization: Bearer sg_mcp_...
```

Example Claude Desktop config (`claude_desktop_config.json`), using the official
`mcp-remote` bridge since Claude Desktop currently connects to remote HTTP servers through it:

```json
{
  "mcpServers": {
    "spendguard": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://your-spendguard-host/api/v1/mcp", "--header", "Authorization: Bearer sg_mcp_YOUR_KEY_HERE"]
    }
  }
}
```

Any MCP client that supports the Streamable HTTP transport with a custom `Authorization` header
can connect directly without a bridge.

## 3. Supported tools

All nine tools are **read-only** (declared with `readOnlyHint: true` at the protocol level, not
just by convention) and scoped to your organization automatically — no tool takes an organization
ID as an argument, because the key itself determines it.

| Tool | Arguments | Returns |
|---|---|---|
| `get_organization_overview` | none | Org-wide spend, budget utilization, token usage, model/project breakdown, recent requests |
| `list_clients` | none | Every agency client, with monthly spend/budget utilization |
| `get_client_spend` | `clientId` (required), `from`, `to` (optional ISO dates) | Detailed spend by provider/model and by project for one client |
| `get_project_usage` | `projectId` (required) | Spend/budget/usage for one project |
| `get_budget_status` | `projectId` (required) | Current utilization, remaining capacity, hard-block status |
| `get_provider_breakdown` | `projectId` (optional) | Spend/tokens grouped by provider and model |
| `get_usage_trends` | `projectId` (optional) | Daily spend/token/request trend, past 7 days |
| `get_anomalies` | `projectId`, `limit` (optional, 1-100) | Recent confirmed spend anomalies |
| `get_cost_forecast` | `projectId` (optional) | Existing deterministic forecast result |

### Example: asking Claude

> "What's my current budget utilization, and are there any anomalies this week?"

Claude will call `get_organization_overview` and `get_anomalies` and summarize the results — no
manual API calls needed.

## 4. Errors you may see

| Situation | Response |
|---|---|
| No `Authorization` header | 401, "Missing MCP API key" |
| Invalid or revoked key | 401, "Invalid or revoked MCP API key" |
| More than 300 requests/minute on one key | 429, rate limit exceeded |
| A `clientId`/`projectId` that doesn't belong to your organization | The tool returns "Not found." (identical to a genuinely nonexistent id — this is intentional, so a key can never be used to probe whether an id exists in another organization) |
| Malformed arguments (e.g. a non-UUID `clientId`) | Rejected by the protocol layer before any SpendGuard code runs |

## 5. Security notes

- Your MCP key only ever sees **your own organization's** data — there is no argument or header
  that can change this.
- No tool can create, modify, archive, or delete anything. This release is read-only.
- Every tool call is audit-logged (`mcp.tool.<name>`), visible in your organization's audit trail.
- Treat an MCP key like a password — anyone with it can read your organization's financial data
  for as long as the key is active. Revoke it immediately if it's ever exposed.

## 6. Troubleshooting

- **"Missing MCP API key"**: check your client config actually sends the `Authorization: Bearer
  sg_mcp_...` header — some MCP clients need a bridge (like `mcp-remote` above) to add custom
  headers to a remote HTTP connection.
- **Tool calls return "Not found" for an id you're sure exists**: double-check the id belongs to
  the same organization the MCP key was created in — keys are organization-scoped, not shared
  across an agency's sub-accounts (there is no sub-account concept in SpendGuard today).
- **Connection works but `tools/list` is empty**: this would indicate a server-side bug (it never
  has been empty in testing); check the backend's own logs rather than assume a client
  misconfiguration.

## 7. Known limitations

- Read-only in this release — no mutation tools (create/update/delete) exist yet.
- No per-tool permission scoping within a key — a key can call any of the nine tools.
- Verified so far: unit tests, an in-process real-protocol round trip (genuine MCP SDK Client
  talking to a genuine MCP SDK Server), and a manual live HTTP smoke test (key creation, real tool
  calls, a real cross-organization attack attempt, and revocation) against a running instance.
  **Not yet verified**: a third-party MCP client application (e.g. the actual Claude Desktop app)
  connecting over a real network to a deployed instance — this is the next verification step once
  a reachable staging/production URL exists.
