import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { PricingService } from '@/modules/pricing/pricing.service';
import { assertProjectInOrg } from '@/common/tenant';
import { SetModelPreferenceDto } from './model-preferences.dto';

/**
 * Saved default models (Workstream C). Purely advisory, consumed only by the dashboard/SDK docs
 * to pre-select a model — never read by the gateway's own request handling (GatewayService still
 * only ever uses the `model` the caller explicitly sent). See docs/product/FREE_MODEL_STRATEGY.md
 * for why: auto-applying a saved preference server-side would be a silent behavior change the
 * mandate explicitly prohibits ("never silently fall back"), and would duplicate trust decisions
 * the gateway already makes from the request body alone.
 */
@Injectable()
export class ModelPreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingService,
  ) {}

  /** Project scope wins over org scope when both exist for the same org. */
  async getEffective(orgId: string, projectId?: string) {
    if (projectId) {
      await assertProjectInOrg(this.prisma, projectId, orgId);
      const projectPref = await (this.prisma as any).modelPreference.findFirst({ where: { orgId, projectId } });
      if (projectPref) return this.serialize(projectPref, 'PROJECT');
    }
    const orgPref = await (this.prisma as any).modelPreference.findFirst({ where: { orgId, projectId: null } });
    if (orgPref) return this.serialize(orgPref, 'ORG');
    return null;
  }

  async listAll(orgId: string) {
    const rows = await (this.prisma as any).modelPreference.findMany({ where: { orgId }, orderBy: { updatedAt: 'desc' } });
    return rows.map((r: any) => this.serialize(r, r.projectId ? 'PROJECT' : 'ORG'));
  }

  /**
   * Never saves a model the catalog doesn't recognize or can't price (UNKNOWN) — a saved
   * preference that silently pointed at an unpriced model would just fail the first time anything
   * tried to use it, and "never treat unknown as free" extends naturally to "never let a user
   * save an unknown model as if it were a real choice."
   */
  async setPreference(orgId: string, dto: SetModelPreferenceDto) {
    if (dto.scope === 'PROJECT' && !dto.projectId) {
      throw new BadRequestException('projectId is required when scope is PROJECT.');
    }
    if (dto.scope === 'ORG' && dto.projectId) {
      throw new BadRequestException('projectId must be omitted when scope is ORG.');
    }
    if (dto.scope === 'PROJECT') {
      await assertProjectInOrg(this.prisma, dto.projectId, orgId);
    }

    const { status, config } = this.pricing.getCatalogStatus(dto.model);
    if (status === 'UNKNOWN' || !config) {
      throw new BadRequestException(`'${dto.model}' has no known price in the SpendGuard catalog, so it cannot be saved as a preference.`);
    }

    const projectId = dto.scope === 'PROJECT' ? dto.projectId! : null;
    const data = {
      orgId,
      projectId,
      provider: config.provider,
      model: dto.model,
      pricingStatusAtSelection: status,
      selectedAt: new Date(),
    };

    const existing = await (this.prisma as any).modelPreference.findFirst({ where: { orgId, projectId } });
    const row = existing
      ? await (this.prisma as any).modelPreference.update({ where: { id: existing.id }, data })
      : await (this.prisma as any).modelPreference.create({ data }).catch(async (err: any) => {
          // Partial unique index race: another request created the same-scope row first.
          if (err?.code === 'P2002') {
            const retryExisting = await (this.prisma as any).modelPreference.findFirst({ where: { orgId, projectId } });
            if (retryExisting) return (this.prisma as any).modelPreference.update({ where: { id: retryExisting.id }, data });
          }
          throw err;
        });

    return this.serialize(row, dto.scope);
  }

  async deletePreference(orgId: string, id: string) {
    const existing = await (this.prisma as any).modelPreference.findFirst({ where: { id, orgId } });
    if (!existing) throw new NotFoundException('Model preference not found');
    await (this.prisma as any).modelPreference.delete({ where: { id } });
    return { deleted: true };
  }

  private serialize(row: any, scope: 'ORG' | 'PROJECT') {
    // Live status, looked up fresh for display only — the saved pricingStatusAtSelection itself is
    // never rewritten by this; a mismatch just means the UI can show "status changed since saved."
    const live = this.pricing.getCatalogStatus(row.model);
    return {
      id: row.id,
      scope,
      projectId: row.projectId,
      provider: row.provider,
      model: row.model,
      pricingStatusAtSelection: row.pricingStatusAtSelection,
      currentPricingStatus: live.status,
      isStale: live.status !== row.pricingStatusAtSelection,
      selectedAt: row.selectedAt,
      updatedAt: row.updatedAt,
    };
  }
}
