import { billableFor, ClientsService } from '../src/modules/clients/clients.service';
import { UpdateClientDto } from '../src/modules/clients/clients.dto';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

/**
 * Milestone 2B: agency markup / billable amount.
 *
 * Reporting-only: a markup is applied when SpendGuard reports what the agency would invoice a
 * client, never when deciding whether that client's own budget cap is exceeded (the budget engine
 * — see test/budget-redis.spec.ts's client-budget suite — always reasons in actual provider cost,
 * unaffected by any markup). These tests verify the calculation itself and that it never leaks
 * into the financial-admission path.
 */
describe('billableFor (pure markup calculation)', () => {
  it('no markup (null or 0) bills at exactly actual cost', () => {
    expect(billableFor(10, null)).toBe(10);
    expect(billableFor(10, undefined)).toBe(10);
    expect(billableFor(10, 0)).toBe(10);
  });

  it('applies a percentage markup over actual cost', () => {
    expect(billableFor(100, 20)).toBe(120);
    expect(billableFor(1.5, 50)).toBe(2.25);
  });

  it('rounds to 6 decimal places, matching the ledger\'s own cost precision', () => {
    expect(billableFor(1.1234567, 10)).toBe(1.235802); // 1.1234567 * 1.1 = 1.23580237 -> 6dp
  });

  it('zero actual cost bills at zero regardless of markup', () => {
    expect(billableFor(0, 500)).toBe(0);
  });
});

describe('ClientsService: markup is a reporting figure, never a budget input', () => {
  it('getClientSpend returns both the actual cost and the billable (marked-up) amount', async () => {
    const requests = [
      { provider: 'OPENAI', model: 'gpt-4o', projectId: 'proj-a', costEstimate: 10, tokensIn: 100, tokensOut: 50 },
    ];
    const prisma: any = {
      client: { findFirst: async () => ({ id: 'client-a', orgId: 'org-a', markupPercent: 25 }) },
      request: {
        aggregate: async () => ({ _sum: { costEstimate: 10, tokensIn: 100, tokensOut: 50 }, _count: { id: 1 } }),
        groupBy: async ({ by }: any) =>
          by[0] === 'provider'
            ? [{ provider: 'OPENAI', model: 'gpt-4o', _sum: { costEstimate: 10, tokensIn: 100, tokensOut: 50 }, _count: { id: 1 } }]
            : [{ projectId: 'proj-a', _sum: { costEstimate: 10 }, _count: { id: 1 } }],
        count: async () => 0,
      },
      project: { findMany: async () => [{ id: 'proj-a', name: 'Proj A' }] },
    };
    const svc = new ClientsService(prisma);

    const report = await svc.getClientSpend('org-a', 'client-a');

    expect(report.totalCostUsd).toBe(10);
    expect(report.totalBillableUsd).toBe(12.5); // +25%
    expect(report.markupPercent).toBe(25);
    expect(report.byProviderModel[0]).toMatchObject({ costUsd: 10, billableUsd: 12.5 });
    expect(report.byProject[0]).toMatchObject({ costUsd: 10, billableUsd: 12.5 });
  });

  it('a client with no markup reports the billable amount identical to actual cost', async () => {
    const prisma: any = {
      client: { findFirst: async () => ({ id: 'client-a', orgId: 'org-a', markupPercent: null }) },
      request: {
        aggregate: async () => ({ _sum: { costEstimate: 5, tokensIn: 10, tokensOut: 5 }, _count: { id: 1 } }),
        groupBy: async () => [],
        count: async () => 0,
      },
      project: { findMany: async () => [] },
    };
    const svc = new ClientsService(prisma);
    const report = await svc.getClientSpend('org-a', 'client-a');
    expect(report.totalCostUsd).toBe(5);
    expect(report.totalBillableUsd).toBe(5);
  });

  it('UpdateClientDto rejects a negative or absurd markup, and accepts null (removes markup) or a sane value', async () => {
    const check = async (markupPercent: unknown) => {
      const dto = plainToInstance(UpdateClientDto, { id: 'e6991e60-8d96-46bb-8214-6b11e3687210', markupPercent });
      return validate(dto);
    };
    expect((await check(-5)).length).toBeGreaterThan(0);
    expect((await check(100000)).length).toBeGreaterThan(0); // far above MAX_MARKUP_PERCENT
    expect(await check(25)).toHaveLength(0);
    expect(await check(null)).toHaveLength(0);
    expect(await check(undefined)).toHaveLength(0);
  });
});
