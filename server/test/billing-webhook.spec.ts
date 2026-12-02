// Uses the real `stripe` library to sign payloads, so signature verification is genuinely exercised.
import { InternalServerErrorException } from '@nestjs/common';
import { BillingService } from '../src/modules/billing/billing.service';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const Stripe = require('stripe');

const SECRET = 'whsec_test_secret';
const KEY = 'sk_test_x';

const event = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  object: 'event',
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_1', customer: 'cus_1', subscription: 'sub_1', metadata: { orgId: 'org1', tier: 'growth' } } },
  ...over,
});

const sign = (payload: string, secret = SECRET) =>
  new Stripe(KEY).webhooks.generateTestHeaderString({ payload, secret });

/** In-memory prisma: a unique event table, an upsert spy, a materialized subscription table, and real rollback on throw. */
function fakePrisma() {
  const committed = new Set<string>();
  const upserts: any[] = [];
  const records: any[] = []; // committed subscription rows, by orgId
  let failUpsert = false;

  const prisma: any = {
    $transaction: async (cb: (tx: any) => Promise<void>) => {
      const pendingEvents: string[] = [];
      const pendingUpserts: any[] = [];
      const pendingStatusUpdates: { stripeSubscriptionId: string; status: string }[] = [];
      const tx = {
        processedWebhookEvent: {
          create: async ({ data }: any) => {
            if (committed.has(data.id) || pendingEvents.includes(data.id)) {
              throw Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
            }
            pendingEvents.push(data.id);
          },
        },
        subscription: {
          upsert: async (args: any) => {
            if (failUpsert) throw new Error('db down');
            pendingUpserts.push(args);
          },
          findUnique: async ({ where }: any) => {
            if (where.orgId) return records.find((r) => r.orgId === where.orgId) ?? null;
            return records.find((r) => r.stripeSubscriptionId === where.stripeSubscriptionId) ?? null;
          },
          update: async ({ where, data }: any) => {
            pendingStatusUpdates.push({ stripeSubscriptionId: where.stripeSubscriptionId, status: data.status });
          },
        },
      };
      await cb(tx); // throws → nothing below runs → nothing is committed
      pendingEvents.forEach((id) => committed.add(id));
      upserts.push(...pendingUpserts);
      for (const u of pendingUpserts) {
        const existing = records.find((r) => r.orgId === u.where.orgId);
        if (existing) Object.assign(existing, u.update);
        else records.push({ orgId: u.where.orgId, ...u.create });
      }
      for (const u of pendingStatusUpdates) {
        const existing = records.find((r) => r.stripeSubscriptionId === u.stripeSubscriptionId);
        if (existing) existing.status = u.status;
      }
    },
  };
  return { prisma, upserts, records, committed, setFail: (v: boolean) => (failUpsert = v) };
}

const service = (prisma: any) =>
  new BillingService(prisma, { get: (k: string) => ({ STRIPE_SECRET_KEY: KEY, STRIPE_WEBHOOK_SECRET: SECRET } as any)[k] } as any);

describe('Stripe webhook', () => {
  it('verifies the signature over the raw bytes and applies the plan change', async () => {
    const { prisma, upserts } = fakePrisma();
    const raw = Buffer.from(JSON.stringify(event('evt_1')));

    const res: any = await service(prisma).handleWebhook(raw, sign(raw.toString()));

    expect(res).toMatchObject({ received: true, duplicate: false });
    expect(upserts).toHaveLength(1);
    expect(upserts[0].where).toEqual({ orgId: 'org1' });
    expect(upserts[0].create).toMatchObject({ orgId: 'org1', tier: 'growth', status: 'active', stripeCustomerId: 'cus_1', stripeSubscriptionId: 'sub_1' });
  });

  it('two identical event payloads: applied once, second acknowledged as a duplicate', async () => {
    const { prisma, upserts } = fakePrisma();
    const svc = service(prisma);
    const raw = JSON.stringify(event('evt_dup'));
    const header = sign(raw);

    const first: any = await svc.handleWebhook(raw, header);
    const second: any = await svc.handleWebhook(raw, header);

    expect(first.duplicate).toBe(false);
    expect(second).toMatchObject({ received: true, duplicate: true });
    expect(upserts).toHaveLength(1);
  });

  it('different event IDs are each applied', async () => {
    const { prisma, upserts } = fakePrisma();
    const svc = service(prisma);
    for (const id of ['evt_a', 'evt_b']) {
      const raw = JSON.stringify(event(id));
      await svc.handleWebhook(raw, sign(raw));
    }
    expect(upserts).toHaveLength(2);
  });

  it('a bad signature is rejected and nothing is applied or recorded', async () => {
    const { prisma, upserts, committed } = fakePrisma();
    const raw = JSON.stringify(event('evt_bad'));

    const res: any = await service(prisma).handleWebhook(raw, sign(raw, 'whsec_someone_else'));

    expect(res.received).toBe(false);
    expect(upserts).toHaveLength(0);
    expect(committed.size).toBe(0);
  });

  it('a payload altered after signing is rejected', async () => {
    const { prisma, upserts } = fakePrisma();
    const raw = JSON.stringify(event('evt_tamper'));
    const header = sign(raw);
    const tampered = raw.replace('"growth"', '"enterprise"');

    const res: any = await service(prisma).handleWebhook(tampered, header);

    expect(res.received).toBe(false);
    expect(upserts).toHaveLength(0);
  });

  it('a processing failure throws (5xx so Stripe retries) and is NOT recorded, so the retry applies it', async () => {
    const { prisma, upserts, committed, setFail } = fakePrisma();
    const svc = service(prisma);
    const raw = JSON.stringify(event('evt_retry'));
    const header = sign(raw);

    setFail(true);
    await expect(svc.handleWebhook(raw, header)).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(committed.has('evt_retry')).toBe(false);
    expect(upserts).toHaveLength(0);

    setFail(false);
    const retry: any = await svc.handleWebhook(raw, header);
    expect(retry).toMatchObject({ received: true, duplicate: false });
    expect(upserts).toHaveLength(1);
  });

  it('a checkout without orgId metadata is recorded but changes nothing', async () => {
    const { prisma, upserts, committed } = fakePrisma();
    const raw = JSON.stringify(event('evt_nometa', { data: { object: { id: 'cs_2', metadata: {} } } }));

    const res: any = await service(prisma).handleWebhook(raw, sign(raw));

    expect(res.received).toBe(true);
    expect(upserts).toHaveLength(0);
    expect(committed.has('evt_nometa')).toBe(true);
  });

  it('unrelated event types are recorded and acknowledged without effects', async () => {
    const { prisma, upserts } = fakePrisma();
    const raw = JSON.stringify(event('evt_other', { type: 'invoice.created' }));
    const res: any = await service(prisma).handleWebhook(raw, sign(raw));
    expect(res.received).toBe(true);
    expect(upserts).toHaveLength(0);
  });

  it('a missing signature is rejected when Stripe is live', async () => {
    const { prisma } = fakePrisma();
    const res: any = await service(prisma).handleWebhook(JSON.stringify(event('evt_nosig')), undefined as any);
    expect(res.received).toBe(false);
  });

  it('customer.subscription.updated updates status on the matching local row', async () => {
    const { prisma, records } = fakePrisma();
    const checkout = JSON.stringify(event('evt_checkout'));
    await service(prisma).handleWebhook(checkout, sign(checkout));
    expect(records[0]).toMatchObject({ stripeSubscriptionId: 'sub_1', status: 'active' });

    const raw = JSON.stringify(
      event('evt_updated', { type: 'customer.subscription.updated', data: { object: { id: 'sub_1', status: 'past_due' } } }),
    );
    const res: any = await service(prisma).handleWebhook(raw, sign(raw));

    expect(res.received).toBe(true);
    expect(records[0]).toMatchObject({ stripeSubscriptionId: 'sub_1', status: 'past_due' });
  });

  it('customer.subscription.deleted sets status to canceled regardless of the payload status field', async () => {
    const { prisma, records } = fakePrisma();
    const checkout = JSON.stringify(event('evt_checkout2'));
    await service(prisma).handleWebhook(checkout, sign(checkout));

    const raw = JSON.stringify(
      event('evt_deleted', { type: 'customer.subscription.deleted', data: { object: { id: 'sub_1', status: 'incomplete_expired' } } }),
    );
    await service(prisma).handleWebhook(raw, sign(raw));

    expect(records[0]).toMatchObject({ stripeSubscriptionId: 'sub_1', status: 'canceled' });
  });

  it('invoice.payment_failed sets status to past_due by looking up the subscription id on the invoice', async () => {
    const { prisma, records } = fakePrisma();
    const checkout = JSON.stringify(event('evt_checkout3'));
    await service(prisma).handleWebhook(checkout, sign(checkout));

    const raw = JSON.stringify(event('evt_invoice_failed', { type: 'invoice.payment_failed', data: { object: { subscription: 'sub_1' } } }));
    await service(prisma).handleWebhook(raw, sign(raw));

    expect(records[0]).toMatchObject({ stripeSubscriptionId: 'sub_1', status: 'past_due' });
  });

  it('a subscription-status event for an unknown subscription id is acknowledged and changes nothing', async () => {
    const { prisma, records } = fakePrisma();
    const raw = JSON.stringify(
      event('evt_unknown', { type: 'customer.subscription.updated', data: { object: { id: 'sub_missing', status: 'past_due' } } }),
    );
    const res: any = await service(prisma).handleWebhook(raw, sign(raw));
    expect(res.received).toBe(true);
    expect(records).toHaveLength(0);
  });
});

describe('BillingService.assertEntitled', () => {
  const findUnique = (sub: any) => ({ subscription: { findUnique: async () => sub } });

  it('allows an org with no subscription row (the free beta default)', async () => {
    const svc = new BillingService(findUnique(null) as any, { get: () => undefined } as any);
    await expect(svc.assertEntitled('org1')).resolves.toBeUndefined();
  });

  it('allows an org with an active subscription', async () => {
    const svc = new BillingService(findUnique({ status: 'active' }) as any, { get: () => undefined } as any);
    await expect(svc.assertEntitled('org1')).resolves.toBeUndefined();
  });

  it('blocks an org whose subscription has lapsed', async () => {
    const svc = new BillingService(findUnique({ status: 'past_due' }) as any, { get: () => undefined } as any);
    await expect(svc.assertEntitled('org1')).rejects.toMatchObject({ status: 402 });
  });

  it('blocks a canceled subscription', async () => {
    const svc = new BillingService(findUnique({ status: 'canceled' }) as any, { get: () => undefined } as any);
    await expect(svc.assertEntitled('org1')).rejects.toMatchObject({ status: 402 });
  });
});
