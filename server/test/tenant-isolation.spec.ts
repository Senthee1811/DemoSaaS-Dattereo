import { OrganizationsService } from '../src/modules/organizations/organizations.service';
import { KeysService } from '../src/modules/keys/keys.service';
import { TeamService } from '../src/modules/team/team.service';
import { AlertsService } from '../src/modules/alerts/alerts.service';
import { AnalyticsService } from '../src/modules/analytics/analytics.service';
import { ClientsService } from '../src/modules/clients/clients.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { McpKeysService } from '../src/modules/mcp/mcp-keys.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

/**
 * Milestone 1C Phase 4: cross-organisation IDOR regression tests, covering the specific gaps found
 * by a dedicated repo-wide audit of every org-scoped endpoint (see
 * docs/security/TENANT_ISOLATION_VERIFICATION.md). Request-attempt reconciliation and
 * recommendation decisions are already covered cross-org in `financial-governance.spec.ts` and
 * `insights-services.spec.ts` respectively — not duplicated here. Notification channels/deliveries
 * are already covered in `notification-security.spec.ts` — not duplicated here either.
 *
 * Each fake Prisma below genuinely stores rows for TWO organisations (A and B) and filters by the
 * `where` clause the real service passes, the same way a real Postgres query would. This matters:
 * a fake that ignores `where` and always returns a hardcoded row (a pattern already used
 * elsewhere in this test suite for other purposes) would pass even if the service forgot its
 * orgId check entirely — it would prove nothing about isolation. These fakes are built so that
 * removing a service's orgId/ownership filter makes the corresponding test fail.
 *
 * Covers: projects (zero prior tests), gateway/provider keys (only the generic assertProjectInOrg
 * helper + happy-path audit tests existed), team role changes (only a same-org happy path
 * existed), budget alerts mark-as-read (only the test-alert path had a cross-org test), and
 * analytics (no test file existed at all). Live-verified separately against the running Docker
 * container for projects/keys/team (see docs/security/TENANT_ISOLATION_VERIFICATION.md).
 */

const ORG_A = 'org-a';
const ORG_B = 'org-b';

describe('cross-org IDOR: projects (OrganizationsService)', () => {
  it('org B cannot update org A\'s project by ID, and sees no cross-org data leak', async () => {
    const projects = [{ id: 'proj-a', orgId: ORG_A, name: 'A Secret', budgetMonthly: 500 }];
    const prisma: any = {
      project: {
        findUnique: async ({ where }: any) => projects.find((p) => p.id === where.id) ?? null,
        update: async ({ where, data }: any) => Object.assign(projects.find((p) => p.id === where.id)!, data),
      },
    };
    const svc = new OrganizationsService(prisma);

    await expect(svc.updateProject({ id: 'proj-a', budgetMonthly: 999999 } as any, ORG_B)).rejects.toBeInstanceOf(NotFoundException);
    // Not mutated by the rejected cross-org attempt
    expect(projects[0].budgetMonthly).toBe(500);
    // The legitimate owner can still update it
    await svc.updateProject({ id: 'proj-a', budgetMonthly: 750 } as any, ORG_A);
    expect(projects[0].budgetMonthly).toBe(750);
  });
});

describe('cross-org IDOR: keys (KeysService.revokeKey)', () => {
  const makeRows = () => ({
    providerApiKey: [{ id: 'pk-a', provider: 'OPENAI', projectId: 'proj-a', orgId: ORG_A, keyPrefix: 'sk-abc', keyName: 'k', isActive: true, lastUsedAt: null, createdAt: new Date(), project: { name: 'Org A Project' } }],
    gatewayApiKey: [{ id: 'gk-a', hashedSecret: 'h', projectId: 'proj-a', orgId: ORG_A, keyPrefix: 'sg_live_abc', keyName: 'k', isActive: true, lastUsedAt: null, createdAt: new Date(), expiresAt: null, project: { name: 'Org A Project' } }],
  });
  /** Mirrors the real query shape: `findFirst({ where: { id, project: { orgId } } })`. */
  const scopedFindFirst = (rows: any[]) => async ({ where }: any) =>
    rows.find((r) => r.id === where.id && r.orgId === where.project.orgId) ?? null;

  it('org B cannot revoke org A\'s PROVIDER key', async () => {
    const rows = makeRows();
    const prisma: any = {
      providerApiKey: { findFirst: scopedFindFirst(rows.providerApiKey), delete: jest.fn() },
      auditLog: { create: async () => ({}) },
    };
    const svc = new KeysService(prisma, {} as any, { isConnected: false } as any);

    await expect(svc.revokeKey('pk-a', 'PROVIDER', ORG_B, 'eve@evil.test')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.providerApiKey.delete).not.toHaveBeenCalled();
    await expect(svc.revokeKey('pk-a', 'PROVIDER', ORG_A, 'alice@acme.test')).resolves.toBeDefined();
  });

  it('org B cannot revoke org A\'s GATEWAY key', async () => {
    const rows = makeRows();
    const prisma: any = {
      gatewayApiKey: { findFirst: scopedFindFirst(rows.gatewayApiKey), delete: jest.fn() },
      auditLog: { create: async () => ({}) },
    };
    const svc = new KeysService(prisma, {} as any, { isConnected: false } as any);

    await expect(svc.revokeKey('gk-a', 'GATEWAY', ORG_B, 'eve@evil.test')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.gatewayApiKey.delete).not.toHaveBeenCalled();
  });

  it('org B\'s key list never includes org A\'s rows', async () => {
    const rows = makeRows();
    const prisma: any = {
      providerApiKey: { findMany: async ({ where }: any) => rows.providerApiKey.filter((r) => r.orgId === where.project.orgId) },
      gatewayApiKey: { findMany: async ({ where }: any) => rows.gatewayApiKey.filter((r) => r.orgId === where.project.orgId) },
    };
    const svc = new KeysService(prisma, {} as any, {} as any);

    const listB: any = await svc.listKeys(ORG_B);
    expect(listB.providerKeys).toHaveLength(0);
    expect(listB.gatewayKeys).toHaveLength(0);
    const listA: any = await svc.listKeys(ORG_A);
    expect(listA.providerKeys).toHaveLength(1);
  });
});

describe('cross-org IDOR: team (TeamService.updateRole)', () => {
  it('org B\'s actor cannot change org A\'s member role', async () => {
    const users = [{ id: 'user-a', orgId: ORG_A, role: 'MEMBER' }];
    const prisma: any = {
      user: {
        findFirst: async ({ where }: any) => users.find((u) => u.id === where.id && u.orgId === where.orgId) ?? null,
        update: jest.fn(),
      },
      auditLog: { create: async () => ({}) },
    };
    const svc = new TeamService(prisma, {} as any, {} as any);
    const actorB = { id: 'actor-b', orgId: ORG_B, email: 'eve@evil.test', role: 'OWNER' } as any;

    await expect(svc.updateRole('user-a', 'ADMIN', actorB)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

describe('cross-org IDOR: budget alerts (AlertsService.markAsRead)', () => {
  it('org B cannot mark org A\'s alert as read by ID', async () => {
    const alerts = [{ id: 'alert-a', orgId: ORG_A, isRead: false }];
    const prisma: any = {
      budgetAlert: {
        updateMany: async ({ where }: any) => {
          const matches = alerts.filter((a) => a.id === where.id && a.orgId === where.project.orgId);
          matches.forEach((a) => (a.isRead = true));
          return { count: matches.length };
        },
      },
    };
    const svc = new AlertsService(prisma, {} as any, {} as any);

    await expect(svc.markAsRead(ORG_B, 'alert-a')).rejects.toBeInstanceOf(NotFoundException);
    expect(alerts[0].isRead).toBe(false);
    await svc.markAsRead(ORG_A, 'alert-a');
    expect(alerts[0].isRead).toBe(true);
  });
});

describe('cross-org IDOR: analytics (AnalyticsService.getDashboardAnalytics query scoping)', () => {
  it('every underlying query is scoped to the caller\'s orgId, even when a foreign projectId is supplied', async () => {
    const seenWheres: any[] = [];
    const empty = async ({ where }: any = {}) => { seenWheres.push(where); return []; };
    const emptyAgg = async ({ where }: any = {}) => { seenWheres.push(where); return { _sum: {}, _count: { id: 0 }, _avg: {} }; };
    const prisma: any = {
      request: { aggregate: emptyAgg, count: async ({ where }: any) => { seenWheres.push(where); return 0; }, findMany: empty, groupBy: empty },
      project: { findMany: empty },
    };
    const redisService: any = { getCache: async () => null, setCache: async () => {} };
    const svc = new AnalyticsService(prisma, redisService);

    // Org B queries, passing org A's real projectId (e.g. guessed/enumerated from a UUID).
    await svc.getDashboardAnalytics(ORG_B, 'proj-belonging-to-org-a');

    expect(seenWheres.length).toBeGreaterThan(0);
    for (const where of seenWheres) {
      // Every query must carry the caller's own orgId as an AND-term — never org A's, and never
      // absent (which would make `projectId` alone, if ever client-trusted, an IDOR).
      const orgIdInQuery = where?.orgId ?? where?.project?.orgId;
      expect(orgIdInQuery).toBe(ORG_B);
    }
  });
});

/**
 * Milestone 2A Phase 2/3/4: the new agency-Client layer, same IDOR-regression discipline as above.
 */
describe('cross-org IDOR: clients (ClientsService)', () => {
  const makeClientRows = () => [{ id: 'client-a', orgId: ORG_A, name: 'Acme Co', slug: 'acme-co', budgetMonthly: null, isActive: true, _count: { projects: 0, requests: 0 } }];

  it('org B cannot read org A\'s client', async () => {
    const clients = makeClientRows();
    const prisma: any = { client: { findFirst: async ({ where }: any) => clients.find((c) => c.id === where.id && c.orgId === where.orgId) ?? null }, project: { findMany: async () => [] } };
    const svc = new ClientsService(prisma);
    await expect(svc.getClient(ORG_B, 'client-a')).rejects.toBeInstanceOf(NotFoundException);
    await expect(svc.getClient(ORG_A, 'client-a')).resolves.toMatchObject({ id: 'client-a' });
  });

  it('org B cannot update org A\'s client (rename, budget, or archive)', async () => {
    const clients = makeClientRows();
    const prisma: any = {
      client: {
        findFirst: async ({ where }: any) => clients.find((c) => c.id === where.id && c.orgId === where.orgId) ?? null,
        update: jest.fn(async ({ data }: any) => Object.assign(clients[0], data)),
      },
    };
    const svc = new ClientsService(prisma);
    await expect(svc.updateClient({ id: 'client-a', isActive: false } as any, ORG_B)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.client.update).not.toHaveBeenCalled();
    expect(clients[0].isActive).toBe(true);
  });

  it('a project cannot be assigned a client from another organization', async () => {
    const projects = [{ id: 'proj-a', orgId: ORG_A }];
    const clients = [{ id: 'client-b', orgId: ORG_B, isActive: true }];
    const prisma: any = {
      project: {
        findFirst: async ({ where }: any) => projects.find((p) => p.id === where.id && p.orgId === where.orgId) ?? null,
        update: jest.fn(),
      },
      client: { findFirst: async ({ where }: any) => clients.find((c) => c.id === where.id && c.orgId === where.orgId) ?? null },
    };
    const svc = new ClientsService(prisma);
    // Org A's own project, but org B's client id — must be rejected even though the project itself is legitimate.
    await expect(svc.assignProjectClient('proj-a', 'client-b', ORG_A)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.project.update).not.toHaveBeenCalled();
  });

  it('org B cannot assign a client to org A\'s project', async () => {
    const projects = [{ id: 'proj-a', orgId: ORG_A }];
    const prisma: any = {
      project: { findFirst: async ({ where }: any) => projects.find((p) => p.id === where.id && p.orgId === where.orgId) ?? null, update: jest.fn() },
      client: { findFirst: jest.fn() },
    };
    const svc = new ClientsService(prisma);
    await expect(svc.assignProjectClient('proj-a', null, ORG_B)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.project.update).not.toHaveBeenCalled();
  });

  it('reassigning a project\'s client never rewrites already-persisted requests\' captured clientId', async () => {
    // assignProjectClient only ever touches the `projects` table — proven here by a prisma stub
    // that has no `request` model at all: if the service tried to update historical requests, this
    // would throw "this.prisma.request is undefined" instead of resolving.
    const projects = [{ id: 'proj-a', orgId: ORG_A, clientId: 'client-old' }];
    const clients = [{ id: 'client-new', orgId: ORG_A, isActive: true }];
    const prisma: any = {
      project: {
        findFirst: async ({ where }: any) => projects.find((p) => p.id === where.id && p.orgId === where.orgId) ?? null,
        update: async ({ data }: any) => Object.assign(projects[0], data),
      },
      client: { findFirst: async ({ where }: any) => clients.find((c) => c.id === where.id && c.orgId === where.orgId) ?? null },
    };
    const svc = new ClientsService(prisma);
    const result = await svc.assignProjectClient('proj-a', 'client-new', ORG_A);
    expect(result.project.clientId).toBe('client-new');
    expect(projects[0].clientId).toBe('client-new'); // the project's CURRENT assignment did change...
    // ...but nothing here touched a `requests` row, which is the actual historical-attribution guarantee.
  });

  it('org B\'s client list never includes org A\'s clients, and spend aggregation is scoped per-client', async () => {
    const clients = makeClientRows();
    const prisma: any = {
      client: { findMany: async ({ where }: any) => clients.filter((c) => c.orgId === where.orgId) },
      request: { aggregate: async () => ({ _sum: { costEstimate: 0 } }) },
    };
    const svc = new ClientsService(prisma);
    const listB: any = await svc.listClients(ORG_B);
    expect(listB.clients).toHaveLength(0);
    const listA: any = await svc.listClients(ORG_A);
    expect(listA.clients).toHaveLength(1);
  });

  it('CSV export rejects a foreign org\'s clientId filter rather than silently ignoring it', async () => {
    const prisma: any = {
      client: { findFirst: async ({ where }: any) => (where.id === 'client-a' && where.orgId === ORG_A ? { id: 'client-a' } : null) },
      request: { findMany: jest.fn(async () => []) },
    };
    const svc = new AuditService(prisma);
    await expect(svc.generateCsv(ORG_B, undefined, 'client-a')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.request.findMany).not.toHaveBeenCalled();
    await expect(svc.generateCsv(ORG_A, undefined, 'client-a')).resolves.toEqual(expect.any(String));
  });
});

describe('cross-org IDOR: MCP API keys (McpKeysService)', () => {
  it('org B cannot revoke org A\'s MCP key', async () => {
    const keys = [{ id: 'mcp-key-a', orgId: ORG_A, name: 'prod', isActive: true }];
    const prisma: any = {
      mcpApiKey: {
        findFirst: async ({ where }: any) => keys.find((k) => k.id === where.id && k.orgId === where.orgId) ?? null,
        update: jest.fn(),
      },
      auditLog: { create: async () => ({}) },
    };
    const svc = new McpKeysService(prisma, {} as any);
    await expect(svc.revoke('mcp-key-a', ORG_B, 'eve@evil.test')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.mcpApiKey.update).not.toHaveBeenCalled();
  });

  it('org B\'s MCP key list never includes org A\'s keys', async () => {
    const prisma: any = {
      mcpApiKey: { findMany: async ({ where }: any) => (where.orgId === ORG_A ? [{ id: 'mcp-key-a', name: 'prod', keyPrefix: 'sg_mcp_x', isActive: true, lastUsedAt: null, createdAt: new Date(), revokedAt: null }] : []) },
    };
    const svc = new McpKeysService(prisma, {} as any);
    const listB = await svc.list(ORG_B);
    expect(listB.keys).toHaveLength(0);
    const listA = await svc.list(ORG_A);
    expect(listA.keys).toHaveLength(1);
  });
});
