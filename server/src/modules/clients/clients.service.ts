import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { utcMonthStart } from '@/common/billing-period';
import { CreateClientDto, UpdateClientDto } from './clients.dto';

export { CreateClientDto, UpdateClientDto };

/**
 * The billable/invoice amount an agency would charge a client: actual provider cost plus its
 * configured markup. Reporting-only — NEVER used by the budget/reservation engine, which always
 * reasons in actual provider cost (a client's own budget cap must track real spend, not what it
 * will be invoiced). Rounded to the same 6-decimal precision as `costEstimate` in the ledger.
 */
export function billableFor(actualCostUsd: number, markupPercent: number | null | undefined): number {
  const pct = markupPercent != null ? Number(markupPercent) : 0;
  return Number((actualCostUsd * (1 + pct / 100)).toFixed(6));
}

@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Org-scoped lookup an agent could easily get wrong: never `findUnique({ where: { id } })`
   * followed by an orgId comparison in application code — always fold orgId into the query itself,
   * matching the AND-safe pattern used everywhere else in this codebase.
   */
  private async clientOr404(orgId: string, id: string) {
    const client = await this.prisma.client.findFirst({ where: { id, orgId } });
    if (!client) throw new NotFoundException('Client not found');
    return client;
  }

  async listClients(orgId: string) {
    const clients = await this.prisma.client.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { projects: true, requests: true } } },
    });

    const now = new Date();
    const firstDayOfMonth = utcMonthStart(now);

    const enriched = await Promise.all(
      clients.map(async (c) => {
        // Spend attribution reads the REQUEST'S OWN captured clientId snapshot, never a live join
        // through the project's current assignment — see Request.clientId's schema comment.
        const monthlyAgg = await this.prisma.request.aggregate({
          where: { clientId: c.id, createdAt: { gte: firstDayOfMonth }, isBlocked: false },
          _sum: { costEstimate: true },
        });
        const currentMonthlySpend = Number(monthlyAgg._sum.costEstimate || 0);
        const budgetMonthly = c.budgetMonthly != null ? Number(c.budgetMonthly) : null;
        const utilizationPct = budgetMonthly && budgetMonthly > 0 ? Math.min(100, Math.round((currentMonthlySpend / budgetMonthly) * 100)) : null;
        const markupPercent = c.markupPercent != null ? Number(c.markupPercent) : null;

        return {
          id: c.id,
          name: c.name,
          slug: c.slug,
          budgetMonthly,
          markupPercent,
          isActive: c.isActive,
          projectCount: c._count.projects,
          requestCount: c._count.requests,
          currentMonthlySpend,
          currentMonthlyBillable: billableFor(currentMonthlySpend, markupPercent),
          utilizationPct,
          createdAt: c.createdAt,
        };
      }),
    );

    return { clients: enriched };
  }

  async getClient(orgId: string, id: string) {
    const c = await this.clientOr404(orgId, id);
    const projects = await this.prisma.project.findMany({
      where: { clientId: id, orgId },
      select: { id: true, name: true, slug: true },
    });
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      budgetMonthly: c.budgetMonthly != null ? Number(c.budgetMonthly) : null,
      markupPercent: c.markupPercent != null ? Number(c.markupPercent) : null,
      isActive: c.isActive,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      projects,
    };
  }

  private serializeClient(client: { budgetMonthly: any; markupPercent: any; [k: string]: any }) {
    return {
      ...client,
      budgetMonthly: client.budgetMonthly != null ? Number(client.budgetMonthly) : null,
      markupPercent: client.markupPercent != null ? Number(client.markupPercent) : null,
    };
  }

  async createClient(dto: CreateClientDto, orgId: string) {
    const name = dto.name.trim();
    const slug = (dto.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client';

    const clash = await this.prisma.client.findUnique({ where: { orgId_slug: { orgId, slug } } });
    if (clash) throw new ConflictException(`A client with slug '${slug}' already exists in this organization`);

    const client = await this.prisma.client.create({
      data: { orgId, name, slug, budgetMonthly: dto.budgetMonthly ?? null, markupPercent: dto.markupPercent ?? null },
    });
    return { client: this.serializeClient(client) };
  }

  async updateClient(dto: UpdateClientDto, orgId: string) {
    await this.clientOr404(orgId, dto.id);

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.budgetMonthly !== undefined) data.budgetMonthly = dto.budgetMonthly;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.markupPercent !== undefined) data.markupPercent = dto.markupPercent;

    const updated = await this.prisma.client.update({ where: { id: dto.id }, data });
    return { client: this.serializeClient(updated) };
  }

  /**
   * Assign/reassign/remove a project's client. Both the project and the (non-null) client must
   * belong to the caller's own organization — verified by query, not by trusting the caller.
   * Reassignment never touches already-persisted requests' captured clientId.
   */
  async assignProjectClient(projectId: string, clientId: string | null | undefined, orgId: string) {
    const project = await this.prisma.project.findFirst({ where: { id: projectId, orgId } });
    if (!project) throw new NotFoundException('Project not found');

    if (clientId) {
      const client = await this.prisma.client.findFirst({ where: { id: clientId, orgId } });
      if (!client) throw new BadRequestException('Client not found in this organization');
      if (!client.isActive) throw new BadRequestException('Cannot assign an archived client to a project');
    }

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: { clientId: clientId ?? null },
    });
    return { project: { id: updated.id, name: updated.name, clientId: updated.clientId } };
  }

  /**
   * Client spend report, scoped to the caller's org and filtered by the request's CAPTURED
   * clientId (never the project's current assignment) — so a project reassigned mid-period does
   * not rewrite which client earlier requests are attributed to. Aggregated in the database, not
   * loaded row-by-row into memory.
   */
  async getClientSpend(orgId: string, clientId: string, from?: Date, to?: Date) {
    const client = await this.clientOr404(orgId, clientId);
    const markupPercent = client.markupPercent != null ? Number(client.markupPercent) : null;

    const where: any = { clientId, project: { orgId } };
    if (from || to) where.createdAt = { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) };

    const [totals, byProvider, byProject] = await Promise.all([
      this.prisma.request.aggregate({
        where: { ...where, isBlocked: false },
        _sum: { costEstimate: true, tokensIn: true, tokensOut: true },
        _count: { id: true },
      }),
      this.prisma.request.groupBy({
        by: ['provider', 'model'],
        where: { ...where, isBlocked: false },
        _sum: { costEstimate: true, tokensIn: true, tokensOut: true },
        _count: { id: true },
      }),
      this.prisma.request.groupBy({
        by: ['projectId'],
        where: { ...where, isBlocked: false },
        _sum: { costEstimate: true },
        _count: { id: true },
      }),
    ]);

    const projectIds = byProject.map((p) => p.projectId);
    const projects = projectIds.length
      ? await this.prisma.project.findMany({ where: { id: { in: projectIds } }, select: { id: true, name: true } })
      : [];
    const projectNames = new Map(projects.map((p) => [p.id, p.name]));

    const estimatedCount = await this.prisma.request.count({ where: { ...where, isBlocked: false, usageStatus: 'ESTIMATED' } });
    // Requests against a $0/$0 catalog model (never a request whose cost merely happened to be $0) — see
    // PricingService.isModelFree. Still billed at markup if the agency has configured one on a free model.
    const freeRequestCount = await this.prisma.request.count({ where: { ...where, isBlocked: false, pricingStatus: 'FREE' } });

    const totalCostUsd = Number(totals._sum.costEstimate || 0);

    return {
      clientId,
      period: { from: from?.toISOString() ?? null, to: to?.toISOString() ?? null },
      // The agency's markup at the time this report was generated. Reports are always computed
      // live from the CURRENT markupPercent — unlike clientId attribution, a markup is a billing
      // policy, not a historical fact captured per-request, so a rate change applies retroactively
      // to how past usage is invoiced (there is no "billed" ledger separate from actual cost).
      markupPercent,
      totalRequests: totals._count.id,
      totalCostUsd,
      totalBillableUsd: billableFor(totalCostUsd, markupPercent),
      totalInputTokens: totals._sum.tokensIn || 0,
      totalOutputTokens: totals._sum.tokensOut || 0,
      // How many of the summed requests used an ESTIMATED (not provider-confirmed) usage figure —
      // visible, never silently folded into "actual" cost.
      estimatedUsageRequestCount: estimatedCount,
      freeRequestCount,
      byProviderModel: byProvider.map((r) => {
        const costUsd = Number(r._sum.costEstimate || 0);
        return {
          provider: r.provider,
          model: r.model,
          requests: r._count.id,
          costUsd,
          billableUsd: billableFor(costUsd, markupPercent),
          inputTokens: r._sum.tokensIn || 0,
          outputTokens: r._sum.tokensOut || 0,
        };
      }),
      byProject: byProject.map((r) => {
        const costUsd = Number(r._sum.costEstimate || 0);
        return {
          projectId: r.projectId,
          projectName: projectNames.get(r.projectId) ?? r.projectId,
          requests: r._count.id,
          costUsd,
          billableUsd: billableFor(costUsd, markupPercent),
        };
      }),
    };
  }
}
