import { buildMcpServer } from '../src/modules/mcp/mcp-tools';

/**
 * Real MCP protocol round trip: a genuine SDK Client talks JSON-RPC to a genuine SDK McpServer
 * over InMemoryTransport (no HTTP, no network — but the actual protocol layer, not a bypass of it).
 * This is what tells apart "the handler function works" (test/mcp-tools.spec.ts) from "a real MCP
 * client can connect, discover tools, and invoke them" (this file). A real HTTP round trip through
 * the actual NestJS route (the full Streamable HTTP transport, real key auth, real cross-org
 * attack) was additionally run manually against a running instance during development — see
 * docs/engineering/MCP_ARCHITECTURE.md's "Known limitations" for exactly what remains to be
 * automated (a third-party client like Claude Desktop, over a real network hop).
 *
 * Both the MCP SDK's Client and InMemoryTransport are loaded the same way mcp-tools.ts loads
 * McpServer — see that file's comment for why (ESM-only package, classic TS module resolution).
 */
async function loadClientAndTransport() {
  const clientSpecifier: string = '@modelcontextprotocol/sdk/client/index.js';
  const inMemorySpecifier: string = '@modelcontextprotocol/sdk/inMemory.js';
  const { Client } = await import(clientSpecifier);
  const { InMemoryTransport } = await import(inMemorySpecifier);
  return { Client, InMemoryTransport };
}

function fakeDeps(orgId: string): any {
  const clientsByOrg: Record<string, any[]> = {
    'org-a': [{ id: 'client-a', name: 'Acme', budgetMonthly: 100, isActive: true, projectCount: 1, requestCount: 3, currentMonthlySpend: 5, utilizationPct: 5 }],
    'org-b': [],
  };
  return {
    prisma: { project: { findFirst: async () => null } },
    organizations: {},
    clients: { listClients: async (id: string) => ({ clients: clientsByOrg[id] ?? [] }), getClientSpend: async () => ({}) },
    analytics: { getDashboardAnalytics: async () => ({ summary: { totalSpend: 0 }, dailySpend: [], modelBreakdown: [], projectBreakdown: [], recentRequests: [] }) },
    audit: { listLogs: async () => ({ logs: [], total: 0 }) },
    forecast: { forecast: async () => ({}) },
    budget: { checkBudgetGuardrail: async () => ({ budgetMonthly: 0, currentMonthlySpend: 0, utilizationPct: 0, isHardBlocked: false }) },
  };
}

describe('MCP real protocol round trip (SDK Client <-> SDK Server, InMemoryTransport)', () => {
  it('initializes, discovers all nine read-only tools, and lists_clients returns this org\'s own data', async () => {
    const { Client, InMemoryTransport } = await loadClientAndTransport();
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    const server = await buildMcpServer('org-a', fakeDeps('org-a'));
    await server.connect(serverTransport);

    const client = new Client({ name: 'test-client', version: '1.0.0' });
    await client.connect(clientTransport);

    const { tools } = await client.listTools();
    expect(tools.map((t: any) => t.name).sort()).toEqual(
      ['get_anomalies', 'get_budget_status', 'get_client_spend', 'get_cost_forecast', 'get_organization_overview', 'get_project_usage', 'get_provider_breakdown', 'get_usage_trends', 'list_clients'].sort(),
    );
    // Every tool is read-only by the protocol's own annotation, not just by convention.
    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.annotations?.destructiveHint).toBe(false);
    }

    const result: any = await client.callTool({ name: 'list_clients', arguments: {} });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.clients).toEqual([expect.objectContaining({ id: 'client-a', name: 'Acme' })]);

    await client.close();
    await server.close();
  });

  it('a real client calling list_clients against org-b\'s server never sees org-a\'s data', async () => {
    const { Client, InMemoryTransport } = await loadClientAndTransport();
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    const server = await buildMcpServer('org-b', fakeDeps('org-b'));
    await server.connect(serverTransport);
    const client = new Client({ name: 'test-client', version: '1.0.0' });
    await client.connect(clientTransport);

    const result: any = await client.callTool({ name: 'list_clients', arguments: {} });
    expect(JSON.parse(result.content[0].text).clients).toEqual([]);

    await client.close();
    await server.close();
  });

  it('calling a tool with invalid arguments (non-UUID clientId) is rejected by the protocol layer itself, before the handler runs', async () => {
    const { Client, InMemoryTransport } = await loadClientAndTransport();
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    const getClientSpendSpy = jest.fn();
    const deps = fakeDeps('org-a');
    deps.clients.getClientSpend = getClientSpendSpy;
    const server = await buildMcpServer('org-a', deps);
    await server.connect(serverTransport);
    const client = new Client({ name: 'test-client', version: '1.0.0' });
    await client.connect(clientTransport);

    // Invalid arguments surface as an MCP tool error result (isError: true), not a thrown
    // exception — that's correct MCP semantics (a protocol-level error would be the wrong shape
    // for "your arguments didn't validate"). Either way, the handler itself must never run.
    const result: any = await client.callTool({ name: 'get_client_spend', arguments: { clientId: 'not-a-uuid' } });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toMatch(/invalid/i);
    expect(getClientSpendSpy).not.toHaveBeenCalled();

    await client.close();
    await server.close();
  });
});
