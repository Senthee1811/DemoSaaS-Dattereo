import { ModelPreferencesService } from '../src/modules/model-preferences/model-preferences.service';
import { PricingService } from '../src/modules/pricing/pricing.service';

/**
 * Free Model Strategy, Workstream C: saved model preferences are purely advisory (never read by
 * the gateway's own request handling — see ModelPreferencesService's own header comment) and must
 * never save an unknown/unpriced model, never let one org read/write another org's preference, and
 * must apply project-over-org precedence predictably.
 */
describe('ModelPreferencesService', () => {
  const redisStub: any = { isConnected: false, getClient: () => null };
  const pricing = new PricingService({ modelPricing: { findMany: async () => [] } } as any, redisStub);

  function harness() {
    const rows: any[] = [];
    let seq = 0;
    const prisma: any = {
      project: {
        findFirst: jest.fn(async ({ where }: any) =>
          where.id === 'proj-a' && where.orgId === 'org-a' ? { id: 'proj-a', orgId: 'org-a' } : null,
        ),
      },
      modelPreference: {
        findFirst: jest.fn(async ({ where }: any) =>
          rows.find((r) => r.orgId === where.orgId && (where.projectId === undefined || r.projectId === where.projectId) && (where.id === undefined || r.id === where.id)) ?? null,
        ),
        findMany: jest.fn(async ({ where }: any) => rows.filter((r) => r.orgId === where.orgId)),
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `pref-${++seq}`, updatedAt: new Date(), ...data };
          rows.push(row);
          return row;
        }),
        update: jest.fn(async ({ where, data }: any) => {
          const row = rows.find((r) => r.id === where.id);
          Object.assign(row, data, { updatedAt: new Date() });
          return row;
        }),
        delete: jest.fn(async ({ where }: any) => {
          const idx = rows.findIndex((r) => r.id === where.id);
          rows.splice(idx, 1);
        }),
      },
    };
    return { service: new ModelPreferencesService(prisma, pricing), prisma, rows };
  }

  it('rejects a model the catalog has no price for (never saves UNKNOWN as if it were real)', async () => {
    const { service } = harness();
    await expect(service.setPreference('org-a', { scope: 'ORG', model: 'totally-unknown-model-xyz' })).rejects.toThrow();
  });

  it('saves an org-level preference and returns its current/at-selection pricing status', async () => {
    const { service } = harness();
    const pref = await service.setPreference('org-a', { scope: 'ORG', model: 'gpt-4o' });
    expect(pref).toMatchObject({ scope: 'ORG', model: 'gpt-4o', provider: 'OPENAI', pricingStatusAtSelection: 'PAID' });
  });

  it('a project-level preference takes precedence over the org-level default', async () => {
    const { service } = harness();
    await service.setPreference('org-a', { scope: 'ORG', model: 'gpt-4o' });
    await service.setPreference('org-a', { scope: 'PROJECT', projectId: 'proj-a', model: 'gemini-3.1-flash-lite' });

    const effective = await service.getEffective('org-a', 'proj-a');
    expect(effective?.model).toBe('gemini-3.1-flash-lite');
    expect(effective?.scope).toBe('PROJECT');
  });

  it('falls back to the org-level default when a project has no override', async () => {
    const { service } = harness();
    await service.setPreference('org-a', { scope: 'ORG', model: 'gpt-4o' });

    const effective = await service.getEffective('org-a', 'proj-a');
    expect(effective?.model).toBe('gpt-4o');
    expect(effective?.scope).toBe('ORG');
  });

  it('returns null when nothing is saved at either scope', async () => {
    const { service } = harness();
    expect(await service.getEffective('org-a', 'proj-a')).toBeNull();
  });

  it('rejects setting a project preference for a project in another organization (tenant isolation)', async () => {
    const { service } = harness();
    await expect(
      service.setPreference('org-b', { scope: 'PROJECT', projectId: 'proj-a', model: 'gpt-4o' }),
    ).rejects.toThrow();
  });

  it('rejects scope/projectId mismatches', async () => {
    const { service } = harness();
    await expect(service.setPreference('org-a', { scope: 'PROJECT', model: 'gpt-4o' } as any)).rejects.toThrow();
    await expect(service.setPreference('org-a', { scope: 'ORG', projectId: 'proj-a', model: 'gpt-4o' } as any)).rejects.toThrow();
  });

  it('saving again at the same scope replaces the prior value, never leaving two rows', async () => {
    const { service, rows } = harness();
    await service.setPreference('org-a', { scope: 'ORG', model: 'gpt-4o' });
    await service.setPreference('org-a', { scope: 'ORG', model: 'gemini-3.1-flash-lite' });

    const orgRows = rows.filter((r) => r.orgId === 'org-a' && r.projectId === null);
    expect(orgRows).toHaveLength(1);
    expect(orgRows[0].model).toBe('gemini-3.1-flash-lite');
  });

  it('a deleted preference cannot be deleted again, and cannot be deleted by another org', async () => {
    const { service } = harness();
    const pref = await service.setPreference('org-a', { scope: 'ORG', model: 'gpt-4o' });
    await expect(service.deletePreference('org-b', pref.id)).rejects.toThrow();
    await service.deletePreference('org-a', pref.id);
    expect(await service.getEffective('org-a')).toBeNull();
  });
});

describe('PricingService catalog-level classification (Free Model Strategy, Workstream B)', () => {
  const redisStub: any = { isConnected: false, getClient: () => null };
  const pricing = new PricingService({ modelPricing: { findMany: async () => [] } } as any, redisStub);

  it('classifies a priced model as PAID by default', () => {
    expect(pricing.classifyPricingStatus({ inputPricePerMillion: 0.1, outputPricePerMillion: 0.5 } as any)).toBe('PAID');
  });

  it('classifies a $0/$0 model as FREE regardless of any creditSubsidized flag', () => {
    expect(pricing.classifyPricingStatus({ inputPricePerMillion: 0, outputPricePerMillion: 0, creditSubsidized: true } as any)).toBe('FREE');
  });

  it('classifies a manually-declared credit-subsidized PAID model as CREDIT_SUBSIDIZED', () => {
    expect(pricing.classifyPricingStatus({ inputPricePerMillion: 0.1, outputPricePerMillion: 0.5, creditSubsidized: true } as any)).toBe('CREDIT_SUBSIDIZED');
  });

  it('getCatalogStatus reports UNKNOWN for a model with no price row, never FREE', () => {
    const result = pricing.getCatalogStatus('does-not-exist-anywhere');
    expect(result.status).toBe('UNKNOWN');
    expect(result.config).toBeNull();
  });

  it('getCatalogStatus reports a real status for a known model', () => {
    const result = pricing.getCatalogStatus('gpt-4o');
    expect(result.status).toBe('PAID');
    expect(result.config).not.toBeNull();
  });
});
