import 'reflect-metadata';
import { harness, request } from './helpers/gateway-harness';

/**
 * Milestone 2A, Phase 4: trusted, immutable request-level client attribution.
 *
 * GatewayController resolves `clientId` server-side from the trusted gateway-key/session -> project
 * chain (see gateway.controller.ts) and puts it on GatewayChatRequest; these tests start from that
 * already-resolved value (the harness's `request()` helper), because the controller's own resolution
 * is out of GatewayService's scope — what matters here is that, once resolved, the service: (a) never
 * re-derives it, (b) passes it into the SAME atomic reservation as everything else, and (c) persists
 * it on every ledger row the request can produce (success, blocked, failed).
 */
describe('client attribution flows through the financial lifecycle unchanged', () => {
  it('a successful request passes clientId into reserveCapacity and persists it on the ledger row', async () => {
    const h = harness();
    await h.service.processChatCompletion(request({ clientId: 'client-x' }));
    expect(h.budget.reserveCapacity).toHaveBeenCalledWith('proj-a', expect.any(String), expect.any(Number), expect.anything(), 'client-x');
    expect(h.prisma.request.create.mock.calls[0][0].data).toMatchObject({ clientId: 'client-x' });
  });

  it('a request with no client assignment persists clientId: null, never a guess', async () => {
    const h = harness();
    await h.service.processChatCompletion(request({ clientId: null }));
    expect(h.prisma.request.create.mock.calls[0][0].data).toMatchObject({ clientId: null });
  });

  it('a request blocked by budget still records clientId on its request row', async () => {
    const h = harness({ budgetOverride: { canProceed: false, blockReason: 'cap reached' } });
    await h.service.processChatCompletion(request({ clientId: 'client-x' })).catch(() => {});
    expect(h.prisma.request.create.mock.calls[0][0].data).toMatchObject({ clientId: 'client-x' });
  });

  it('a request that fails upstream still records clientId on its RequestAttempt row', async () => {
    const h = harness({ adapterError: Object.assign(new Error('upstream down'), { getStatus: () => 502 }) });
    await h.service.processChatCompletion(request({ clientId: 'client-x', orgId: 'org-a' })).catch(() => {});
    expect(h.prisma.requestAttempt.create.mock.calls[0][0].data).toMatchObject({ clientId: 'client-x' });
  });

  it('streaming requests pass clientId into reserveCapacity exactly like non-streaming', async () => {
    const h = harness();
    const res: any = { writeHead: jest.fn(), setHeader: jest.fn(), write: jest.fn(), end: jest.fn(), on: jest.fn(), removeListener: jest.fn() };
    h.adapter.executeStream = jest.fn(async (_req: any, _key: any, onDelta: (t: string) => void) => {
      onDelta('hi');
      return { responseText: 'hi', promptTokens: 10, completionTokens: 2, totalTokens: 12, isSimulated: false };
    });
    await h.service.processChatCompletionStream(request({ clientId: 'client-x', stream: true }), res);
    expect(h.budget.reserveCapacity).toHaveBeenCalledWith('proj-a', expect.any(String), expect.any(Number), expect.anything(), 'client-x');
  });
});
