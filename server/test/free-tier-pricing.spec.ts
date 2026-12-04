import 'reflect-metadata';
import { harness, request, pricing } from './helpers/gateway-harness';
import { ModelPricingConfig } from '../src/modules/pricing/pricing.service';

/**
 * Phase 4.5 / Part B: a model priced at $0/$0 in the catalog is classified FREE, a normally
 * priced model is PAID, and in both cases the request still goes through the SAME budget
 * reservation/settlement/attribution path — no second financial engine, no silent free-by-default
 * for an unpriced model (that is covered separately: PricingService.requireModelPrice fails closed
 * before a request reaches this point at all).
 */
describe('free-tier / zero-cost pricing classification', () => {
  const original = (pricing as any).memoryCache.get('gpt-4o') as ModelPricingConfig;
  afterEach(() => {
    (pricing as any).memoryCache.set('gpt-4o', original);
  });

  it('a $0/$0 catalog model persists pricingStatus: FREE', async () => {
    (pricing as any).memoryCache.set('gpt-4o', { ...original, inputPricePerMillion: 0, outputPricePerMillion: 0 });
    const h = harness();
    await h.service.processChatCompletion(request({ clientId: 'client-x' }));
    expect(h.prisma.request.create.mock.calls[0][0].data).toMatchObject({ pricingStatus: 'FREE', clientId: 'client-x' });
    // Still a real reservation/settlement, same as any other request — zero-cost is not a bypass.
    expect(h.budget.reserveCapacity).toHaveBeenCalled();
    expect(h.calls).toContain('settle');
  });

  it('a normally priced catalog model persists pricingStatus: PAID', async () => {
    const h = harness();
    await h.service.processChatCompletion(request({ clientId: 'client-x' }));
    expect(h.prisma.request.create.mock.calls[0][0].data).toMatchObject({ pricingStatus: 'PAID' });
  });

  it('a model priced free on input only (not both) is still PAID', async () => {
    (pricing as any).memoryCache.set('gpt-4o', { ...original, inputPricePerMillion: 0, outputPricePerMillion: 0.5 });
    const h = harness();
    await h.service.processChatCompletion(request({ clientId: 'client-x' }));
    expect(h.prisma.request.create.mock.calls[0][0].data).toMatchObject({ pricingStatus: 'PAID' });
  });

  it('PricingService.isModelFree reflects the catalog price, not a request-level $0 cost', () => {
    expect(pricing.isModelFree({ inputPricePerMillion: 0, outputPricePerMillion: 0 } as ModelPricingConfig)).toBe(true);
    expect(pricing.isModelFree({ inputPricePerMillion: 0, outputPricePerMillion: 0.5 } as ModelPricingConfig)).toBe(false);
    expect(pricing.isModelFree({ inputPricePerMillion: 0.1, outputPricePerMillion: 0 } as ModelPricingConfig)).toBe(false);
  });

  it('an unpriced model is still rejected before any reservation — never silently FREE', () => {
    expect(pricing.isModelPriced('totally-unknown-model-xyz')).toBe(false);
    expect(() => pricing.requireModelPrice('totally-unknown-model-xyz')).toThrow();
  });
});
