import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { RedisService } from '@/modules/redis/redis.service';
import { utcMonthStart } from '@/common/billing-period';

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async getDashboardAnalytics(orgId: string, projectId?: string) {
    const cacheKey = `spendguard:analytics:${orgId}:${projectId || 'all'}`;
    const cached = await this.redisService.getCache(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (err: any) {
        this.logger.warn(`Failed to parse cached analytics: ${err.message}`);
      }
    }

    // Tenant scope: only requests belonging to the caller's organization
    const where: any = { project: { orgId } };
    if (projectId) where.projectId = projectId;

    const now = new Date();
    const firstDayOfMonth = utcMonthStart(now);

    // 1. Spend Summary
    const [monthAgg, anomalyCount, blockedCount, totalProjects, anomalyPendingCount, overrunAgg, freeRequestCount, paidRequestCount] = await Promise.all([
      this.prisma.request.aggregate({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false },
        _sum: { costEstimate: true, totalTokens: true },
        _count: { id: true },
        _avg: { latencyMs: true },
      }),
      this.prisma.request.count({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isAnomaly: true },
      }),
      this.prisma.request.count({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: true },
      }),
      this.prisma.project.findMany({
        where: projectId ? { id: projectId, orgId } : { orgId },
        select: { id: true, name: true, budgetMonthly: true, isBlocked: true },
      }),
      // Requests whose spike evaluation has not finished (or could not): NOT counted as clean
      this.prisma.request.count({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false, anomalyStatus: { in: ['PENDING', 'FAILED'] } },
      }),
      // Spend the reservation did not cover (cost above what was reserved), this month
      this.prisma.request.aggregate({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false, reservationOverrunUsd: { gt: 0 } },
        _sum: { reservationOverrunUsd: true },
        _count: { id: true },
      }),
      // Requests against a $0/$0 catalog model this month — see PricingService.isModelFree.
      this.prisma.request.count({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false, pricingStatus: 'FREE' },
      }),
      this.prisma.request.count({
        where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false, pricingStatus: 'PAID' },
      }),
    ]);

    const totalSpend = Number(monthAgg._sum.costEstimate || 0);
    const totalTokens = monthAgg._sum.totalTokens || 0;
    const totalRequests = monthAgg._count.id || 0;
    const avgLatency = Math.round(monthAgg._avg.latencyMs || 0);
    const totalBudget = totalProjects.reduce((sum, p) => sum + Number(p.budgetMonthly), 0);
    const budgetUtilizationPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpend / totalBudget) * 100)) : 0;

    // 2. Past 7-Day Velocity (Guaranteed continuous 7 data points)
    // UTC days, matching the toISOString() day buckets below
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const sevenDaysAgo = new Date(todayUtc - 6 * 86400_000);

    const pastRequests = await this.prisma.request.findMany({
      where: {
        ...where,
        createdAt: { gte: sevenDaysAgo },
        isBlocked: false,
      },
      select: { createdAt: true, costEstimate: true, totalTokens: true },
    });

    const dayMap: Record<string, { date: string; spend: number; tokens: number; requests: number }> = {};

    // Initialize 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayUtc - i * 86400_000);
      const dateStr = d.toISOString().slice(0, 10);
      dayMap[dateStr] = { date: dateStr, spend: 0, tokens: 0, requests: 0 };
    }

    pastRequests.forEach((r) => {
      const dateStr = r.createdAt.toISOString().slice(0, 10);
      if (dayMap[dateStr]) {
        dayMap[dateStr].spend += Number(r.costEstimate);
        dayMap[dateStr].tokens += r.totalTokens;
        dayMap[dateStr].requests += 1;
      }
    });

    const dailySpend = Object.values(dayMap).map((d) => ({
      ...d,
      spend: Number(d.spend.toFixed(4)),
    }));

    // 3. Model Breakdown (Guaranteed well-formed non-NaN array)
    const modelGroup = await this.prisma.request.groupBy({
      by: ['model', 'provider'],
      where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false },
      _sum: { costEstimate: true, totalTokens: true },
      _count: { id: true },
    });

    const modelBreakdown = modelGroup.map((m) => ({
      model: m.model,
      provider: m.provider,
      spend: Number(Number(m._sum.costEstimate || 0).toFixed(4)),
      tokens: m._sum.totalTokens || 0,
      requests: m._count.id || 0,
    })).sort((a, b) => b.spend - a.spend);

    // 4. Project Breakdown
    const projectGroup = await this.prisma.request.groupBy({
      by: ['projectId'],
      where: { ...where, createdAt: { gte: firstDayOfMonth }, isBlocked: false },
      _sum: { costEstimate: true, totalTokens: true },
      _count: { id: true },
    });

    const projectBreakdown = projectGroup.map((pg) => {
      const p = totalProjects.find((x) => x.id === pg.projectId);
      const spend = Number(Number(pg._sum.costEstimate || 0).toFixed(4));
      const budget = p ? Number(p.budgetMonthly) : 1000;
      return {
        projectId: pg.projectId,
        name: p?.name || pg.projectId,
        spend,
        budget,
        utilizationPct: budget > 0 ? Math.min(100, Math.round((spend / budget) * 100)) : 0,
        requests: pg._count.id || 0,
      };
    });

    // 5. Recent Requests (for telemetry table)
    const recentRequests = await this.prisma.request.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        project: { select: { name: true } },
        user: { select: { name: true } },
      },
    });

    const result = {
      summary: {
        totalSpend: Number(totalSpend.toFixed(4)),
        totalBudget,
        budgetUtilizationPct,
        totalTokens,
        totalRequests,
        avgLatency,
        anomalyCount,
        blockedCount,
        // Additive fields. anomalyCount = CONFIRMED anomalies only; these requests are not evaluated yet:
        anomalyPendingCount,
        reservationOverrunCount: overrunAgg._count.id || 0,
        reservationOverrunUsd: Number(Number(overrunAgg._sum.reservationOverrunUsd || 0).toFixed(6)),
        // Requests against a $0/$0 catalog model (not "cost happened to be $0"); NULL/pre-existing
        // rows are excluded from both counts, so they need not sum to totalRequests.
        freeRequestCount,
        paidRequestCount,
      },
      dailySpend,
      modelBreakdown,
      projectBreakdown,
      recentRequests: recentRequests.map((r) => ({
        id: r.id,
        project_id: r.projectId,
        project_name: r.project?.name || r.projectId,
        user_name: r.user?.name || 'API Client',
        provider: r.provider,
        model: r.model,
        tokens_in: r.tokensIn,
        tokens_out: r.tokensOut,
        total_tokens: r.totalTokens,
        cost_estimate: Number(r.costEstimate),
        latency_ms: r.latencyMs,
        status_code: r.statusCode,
        // true only for a CONFIRMED anomaly; read anomaly_status to tell "clear" from "not evaluated yet"
        is_anomaly: r.isAnomaly,
        anomaly_status: r.anomalyStatus,
        anomaly_reason: r.anomalyReason,
        reserved_cost: r.reservedCostUsd != null ? Number(r.reservedCostUsd) : null,
        reservation_overrun: Number(r.reservationOverrunUsd ?? 0),
        is_blocked: r.isBlocked,
        created_at: r.createdAt,
      })),
    };

    // Cache computed analytics in Redis for 15 seconds to prevent full DB scans
    await this.redisService.setCache(cacheKey, JSON.stringify(result), 15);

    return result;
  }
}
