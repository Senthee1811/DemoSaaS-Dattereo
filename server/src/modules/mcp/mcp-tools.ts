import { z } from 'zod';
import { PrismaService } from '@/prisma/prisma.service';
import { OrganizationsService } from '@/modules/organizations/organizations.service';
import { ClientsService } from '@/modules/clients/clients.service';
import { AnalyticsService } from '@/modules/analytics/analytics.service';
import { AuditService } from '@/modules/audit/audit.service';
import { ForecastService } from '@/modules/insights/forecast.service';
import { BudgetService } from '@/modules/budget/budget.service';
import { assertProjectInOrg } from '@/common/tenant';

export interface McpToolDeps {
  prisma: PrismaService;
  organizations: OrganizationsService;
  clients: ClientsService;
  analytics: AnalyticsService;
  audit: AuditService;
  forecast: ForecastService;
  budget: BudgetService;
}

/** Declared on every tool below (never overridden): protocol-level proof this release is
 * read-only, not just a code-review convention. See docs/engineering/MCP_ARCHITECTURE.md. */
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const uuid = () => z.string().uuid();
const isoDate = () => z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'must be an ISO 8601 date');

function json(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function toolError(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

/**
 * The MCP SDK ships as an ESM-only package ("type": "module"), while this backend compiles as
 * CommonJS with classic/node10 module resolution (unchanged project-wide, on purpose — switching
 * the whole codebase to node16/bundler resolution to accommodate one new dependency is far riskier
 * than this one scoped workaround). A plain `import` of a deep subpath like
 * "@modelcontextprotocol/sdk/server/mcp.js" fails to resolve under classic resolution (confirmed:
 * TS2307). A *computed* dynamic import (the specifier typed as a widened `string`, not a literal)
 * is not statically resolved by TypeScript at all, so it compiles cleanly and resolves correctly at
 * runtime via Node's own ESM-aware module loader. This file is the only place that needs it.
 */
let McpServerCtor: any;
async function loadMcpServerCtor(): Promise<any> {
  if (!McpServerCtor) {
    const specifier: string = '@modelcontextprotocol/sdk/server/mcp.js';
    McpServerCtor = (await import(specifier)).McpServer;
  }
  return McpServerCtor;
}

/**
 * Builds a fresh McpServer for ONE request, with every tool closed over the already-authenticated,
 * already-trusted `orgId` (see McpController/mcp.service.ts for how that's resolved). No tool
 * handler below accepts an orgId argument or trusts anything the caller sends for tenant scope —
 * see docs/engineering/MCP_ARCHITECTURE.md. Every tool is READ-ONLY: each calls exactly one
 * existing service method also used by the dashboard, never raw Prisma, never a mutation.
 */
export async function buildMcpServer(orgId: string, deps: McpToolDeps, onToolCall?: (name: string) => void): Promise<any> {
  const McpServer = await loadMcpServerCtor();
  const server = new McpServer({ name: 'spendguard-ai', version: '1.0.0' }, { capabilities: { tools: {} } });

  const safely = async (name: string, fn: () => Promise<unknown>) => {
    onToolCall?.(name);
    try {
      return json(await fn());
    } catch (err: any) {
      // Never forward a raw Prisma/HTTP error or stack trace to an MCP client.
      if (err?.status === 404 || err?.response?.statusCode === 404) return toolError('Not found.');
      return toolError('SpendGuard could not complete this request.');
    }
  };

  server.registerTool(
    'get_organization_overview',
    { description: "Spend, budget utilization, token usage, and recent-request summary for the caller's organization (org-wide, not scoped to one project).", annotations: READ_ONLY },
    async () => safely('get_organization_overview', () => deps.analytics.getDashboardAnalytics(orgId)),
  );

  server.registerTool(
    'list_clients',
    { description: "List the agency clients belonging to the caller's organization, with monthly spend/budget utilization.", annotations: READ_ONLY },
    async () => safely('list_clients', () => deps.clients.listClients(orgId)),
  );

  server.registerTool(
    'get_client_spend',
    {
      description: 'Detailed spend report for one client (by provider/model and by project), using each request\'s own captured client attribution.',
      inputSchema: { clientId: uuid(), from: isoDate().optional(), to: isoDate().optional() },
      annotations: READ_ONLY,
    },
    async ({ clientId, from, to }: any) => safely('get_client_spend', () => deps.clients.getClientSpend(orgId, clientId, from ? new Date(from) : undefined, to ? new Date(to) : undefined)),
  );

  server.registerTool(
    'get_project_usage',
    { description: 'Spend, budget utilization, token usage, and recent requests for one specific project.', inputSchema: { projectId: uuid() }, annotations: READ_ONLY },
    async ({ projectId }: any) => safely('get_project_usage', async () => {
      await assertProjectInOrg(deps.prisma, projectId, orgId);
      return deps.analytics.getDashboardAnalytics(orgId, projectId);
    }),
  );

  server.registerTool(
    'get_budget_status',
    { description: "A project's current budget utilization, remaining capacity, and whether it is currently hard-blocked.", inputSchema: { projectId: uuid() }, annotations: READ_ONLY },
    async ({ projectId }: any) => safely('get_budget_status', async () => {
      await assertProjectInOrg(deps.prisma, projectId, orgId);
      const g = await deps.budget.checkBudgetGuardrail(projectId);
      return {
        projectId,
        budgetMonthly: g.budgetMonthly,
        currentMonthlySpend: g.currentMonthlySpend,
        utilizationPct: g.utilizationPct,
        isHardBlocked: g.isHardBlocked,
        blockReason: g.blockReason ?? null,
      };
    }),
  );

  server.registerTool(
    'get_provider_breakdown',
    { description: 'Spend and token usage grouped by provider and model, org-wide or for one project.', inputSchema: { projectId: uuid().optional() }, annotations: READ_ONLY },
    async ({ projectId }: any) => safely('get_provider_breakdown', async () => {
      if (projectId) await assertProjectInOrg(deps.prisma, projectId, orgId);
      const a = await deps.analytics.getDashboardAnalytics(orgId, projectId);
      return { byModel: a.modelBreakdown };
    }),
  );

  server.registerTool(
    'get_usage_trends',
    { description: 'Daily spend/token/request trend for the past 7 days, org-wide or for one project.', inputSchema: { projectId: uuid().optional() }, annotations: READ_ONLY },
    async ({ projectId }: any) => safely('get_usage_trends', async () => {
      if (projectId) await assertProjectInOrg(deps.prisma, projectId, orgId);
      const a = await deps.analytics.getDashboardAnalytics(orgId, projectId);
      return { dailySpend: a.dailySpend };
    }),
  );

  server.registerTool(
    'get_anomalies',
    {
      description: 'Recent requests flagged as spend anomalies (confirmed, not merely pending evaluation).',
      inputSchema: { projectId: uuid().optional(), limit: z.number().int().min(1).max(100).optional() },
      annotations: READ_ONLY,
    },
    async ({ projectId, limit }: any) => safely('get_anomalies', () => deps.audit.listLogs({ orgId, projectId, anomalyOnly: true, limit: limit ?? 20, offset: 0 })),
  );

  server.registerTool(
    'get_cost_forecast',
    { description: "The existing deterministic cost-forecast result for the organization or one project (end-of-period projected spend vs. budget)." , inputSchema: { projectId: uuid().optional() }, annotations: READ_ONLY },
    async ({ projectId }: any) => safely('get_cost_forecast', async () => {
      if (projectId) await assertProjectInOrg(deps.prisma, projectId, orgId);
      return deps.forecast.forecast(orgId, projectId);
    }),
  );

  return server;
}
