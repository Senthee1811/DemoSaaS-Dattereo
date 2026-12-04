import { buildMcpServer } from '../src/modules/mcp/mcp-tools';
import { NotFoundException } from '@nestjs/common';

/**
 * Milestone (MCP Phase 2/3): unit tests for the read-only MCP tool set, in the same style as the
 * rest of this test suite — a fake Prisma/service layer, no real server/transport. Real-protocol
 * behavior (initialize, tools/list, a genuine Client<->Server round trip) is covered separately in
 * test/mcp-protocol.spec.ts; a live HTTP smoke test (real key creation, real cross-org attack,
 * real revocation) was additionally run manually against a running instance — see
 * docs/engineering/MCP_ARCHITECTURE.md's "Known limitations" for what that did and didn't cover.
 */
/**
 * Reaches into the SDK's private `_registeredTools`/`.handler` (confirmed at runtime by reading
 * node_modules/@modelcontextprotocol/sdk/dist/cjs/server/mcp.js) to call a tool's handler directly,
 * bypassing the JSON-RPC envelope — a fast unit-test layer. The real protocol path (initialize,
 * tools/list, a genuine Client<->Server round trip over InMemoryTransport) is covered separately in
 * test/mcp-protocol.spec.ts, and was additionally exercised live over real HTTP during this
 * feature's development (see docs/engineering/MCP_ARCHITECTURE.md).
 */
async function callTool(server: any, name: string, args: Record<string, unknown> = {}) {
  const tool = (server as any)._registeredTools[name];
  if (!tool) throw new Error(`tool ${name} not registered`);
  return tool.handler(args, {});
}

function fakeDeps(overrides: any = {}): any {
  return {
    prisma: {
      project: { findFirst: async ({ where }: any) => (where.id === 'proj-a' && where.orgId === 'org-a' ? { id: 'proj-a', orgId: 'org-a' } : null) },
      ...overrides.prisma,
    },
    organizations: {},
    clients: {
      listClients: async (orgId: string) => ({ clients: orgId === 'org-a' ? [{ id: 'client-a', name: 'Acme' }] : [] }),
      getClientSpend: async (orgId: string, clientId: string) => {
        if (orgId !== 'org-a' || clientId !== 'client-a') throw new NotFoundException('Client not found');
        return { clientId, totalCostUsd: 42 };
      },
      ...overrides.clients,
    },
    analytics: {
      getDashboardAnalytics: async (orgId: string, projectId?: string) => ({ summary: { totalSpend: orgId === 'org-a' ? 10 : 0 }, dailySpend: [], modelBreakdown: [{ provider: 'OPENAI', model: 'gpt-4o' }], projectBreakdown: [], recentRequests: [] }),
      ...overrides.analytics,
    },
    audit: {
      listLogs: async (params: any) => ({ logs: params.orgId === 'org-a' ? [{ id: 'r1' }] : [], total: params.orgId === 'org-a' ? 1 : 0 }),
      ...overrides.audit,
    },
    forecast: {
      forecast: async (orgId: string) => ({ orgId, projectedSpend: 100 }),
      ...overrides.forecast,
    },
    budget: {
      checkBudgetGuardrail: async () => ({ budgetMonthly: 500, currentMonthlySpend: 10, utilizationPct: 2, isHardBlocked: false, canProceed: true, isHardBlocked2: undefined }),
      ...overrides.budget,
    },
  };
}

describe('MCP tools: tenant isolation (same discipline as every other service in this codebase)', () => {
  it('list_clients never returns another org\'s clients', async () => {
    const serverA = await buildMcpServer('org-a', fakeDeps());
    const serverB = await buildMcpServer('org-b', fakeDeps());
    const outA = await callTool(serverA, 'list_clients');
    const outB = await callTool(serverB, 'list_clients');
    expect(JSON.parse(outA.content[0].text).clients).toHaveLength(1);
    expect(JSON.parse(outB.content[0].text).clients).toHaveLength(0);
  });

  it('get_client_spend on a foreign org\'s real clientId returns a safe "not found", not the data or a stack trace', async () => {
    const serverB = await buildMcpServer('org-b', fakeDeps());
    const out = await callTool(serverB, 'get_client_spend', { clientId: 'client-a' });
    expect(out.isError).toBe(true);
    expect(out.content[0].text).toBe('Not found.');
    expect(out.content[0].text).not.toMatch(/42|Acme|prisma|Error:/i);
  });

  it('get_project_usage on a foreign org\'s real projectId is rejected before any analytics call', async () => {
    const analyticsSpy = jest.fn();
    const serverB = await buildMcpServer('org-b', fakeDeps({ analytics: { getDashboardAnalytics: analyticsSpy } }));
    const out = await callTool(serverB, 'get_project_usage', { projectId: 'proj-a' });
    expect(out.isError).toBe(true);
    expect(analyticsSpy).not.toHaveBeenCalled();
  });

  it('get_budget_status on a foreign org\'s real projectId is rejected before any budget call', async () => {
    const budgetSpy = jest.fn();
    const serverB = await buildMcpServer('org-b', fakeDeps({ budget: { checkBudgetGuardrail: budgetSpy } }));
    const out = await callTool(serverB, 'get_budget_status', { projectId: 'proj-a' });
    expect(out.isError).toBe(true);
    expect(budgetSpy).not.toHaveBeenCalled();
  });

  it('every tool call fires the onToolCall hook with the exact tool name (used for audit logging)', async () => {
    const calls: string[] = [];
    const server = await buildMcpServer('org-a', fakeDeps(), (name) => calls.push(name));
    await callTool(server, 'list_clients');
    await callTool(server, 'get_organization_overview');
    expect(calls).toEqual(['list_clients', 'get_organization_overview']);
  });

  it('an unexpected internal error never leaks a raw message to the MCP client', async () => {
    const server = await buildMcpServer('org-a', fakeDeps({ clients: { listClients: async () => { throw new Error('ECONNREFUSED 10.0.0.5:5432 password=hunter2'); } } }));
    const out = await callTool(server, 'list_clients');
    expect(out.isError).toBe(true);
    expect(out.content[0].text).not.toMatch(/ECONNREFUSED|hunter2|10\.0\.0\.5/);
  });

  it('get_organization_overview and get_provider_breakdown/get_usage_trends reuse the SAME analytics call, not new SQL', async () => {
    const analyticsSpy = jest.fn(async () => ({ summary: {}, dailySpend: ['x'], modelBreakdown: ['y'], projectBreakdown: [], recentRequests: [] }));
    const server = await buildMcpServer('org-a', fakeDeps({ analytics: { getDashboardAnalytics: analyticsSpy } }));
    await callTool(server, 'get_provider_breakdown');
    await callTool(server, 'get_usage_trends');
    expect(analyticsSpy).toHaveBeenCalledTimes(2);
    expect(analyticsSpy).toHaveBeenCalledWith('org-a', undefined);
  });

  it('registers exactly the nine mandated read-only tools, no mutation tool', () => {
    return buildMcpServer('org-a', fakeDeps()).then((server) => {
      const names = Object.keys((server as any)._registeredTools).sort();
      expect(names).toEqual(
        ['get_anomalies', 'get_budget_status', 'get_client_spend', 'get_cost_forecast', 'get_organization_overview', 'get_project_usage', 'get_provider_breakdown', 'get_usage_trends', 'list_clients'].sort(),
      );
    });
  });
});
