import 'reflect-metadata';
import { HttpException } from '@nestjs/common';
import { GatewayService } from '../src/modules/gateway/gateway.service';
import { pricing, request } from './helpers/gateway-harness';

/**
 * Streaming financial-integrity tests. Mirrors the non-streaming harness in gateway-harness.ts but
 * with an adapter that exposes executeStream, and a `res` test double that supports the subset of
 * Express's Response the SSE writer actually uses (writeHead/write/end/on/removeListener).
 */
function streamRes() {
  const listeners: Record<string, Array<() => void>> = {};
  const writes: string[] = [];
  const r: any = {
    writeHead: jest.fn((status: number, headers: any) => {
      r.statusCode = status;
      r.sentHeaders = headers;
    }),
    write: jest.fn((chunk: string) => {
      writes.push(chunk);
      return true;
    }),
    end: jest.fn(() => {
      r.ended = true;
    }),
    on: jest.fn((event: string, cb: () => void) => {
      (listeners[event] ??= []).push(cb);
    }),
    removeListener: jest.fn((event: string, cb: () => void) => {
      listeners[event] = (listeners[event] || []).filter((f) => f !== cb);
    }),
    emit: (event: string) => (listeners[event] || []).forEach((cb) => cb()),
    writes,
  };
  return r;
}

interface StreamHarnessOpts {
  /** Deltas emitted via onDelta before the stream resolves/rejects. */
  deltas?: string[];
  /** Resolves executeStream with this AdapterExecutionResult (clean completion). */
  finalResult?: any;
  /** Rejects executeStream with this error instead of resolving (provider error, or an abort). */
  streamError?: Error;
  /** If set, the fake adapter calls res-disconnect (via the harness's `disconnect` callback) after emitting `disconnectAfterDeltas` deltas, then rejects with an AbortError-shaped error. */
  disconnectAfterDeltas?: number;
  budgetOverride?: any;
}

function streamHarness(opts: StreamHarnessOpts = {}) {
  const calls: string[] = [];
  const hold = { requestId: 'set-below', amount: 0, buckets: [] as any[] };

  const prisma: any = {
    providerApiKey: { findFirst: jest.fn(async () => ({ id: 'pk1', encryptedKey: 'enc' })), update: jest.fn(async () => ({})) },
    project: { findUnique: jest.fn(async () => ({ orgId: 'org-a' })) },
    requestAttempt: { create: jest.fn(async () => ({})) },
    request: { create: jest.fn(async () => { calls.push('ledger.create'); return {}; }) },
  };

  const budget: any = {
    reserveCapacity: jest.fn(async (_p: string, requestId: string, amount: number) => {
      calls.push('reserve');
      hold.requestId = requestId;
      hold.amount = amount;
      return { canProceed: true, isHardBlocked: false, budgetMonthly: 100, currentMonthlySpend: 1, utilizationPct: 1, hold, logRequestContent: false, ...opts.budgetOverride };
    }),
    settleHold: jest.fn(async () => { calls.push('settle'); return { applied: true, spend: 1 }; }),
    releaseHold: jest.fn(async () => { calls.push('release'); }),
    markPendingPersist: jest.fn(async () => { calls.push('markPending'); }),
    clearPendingPersist: jest.fn(async () => {}),
    evaluatePostRequestThresholds: jest.fn(async () => {}),
    recordAlert: jest.fn(async () => true),
  };

  const redis: any = { reserveTpm: jest.fn(async () => ({ allowed: true, counterKey: 'tpm-key', count: 0 })), adjustTpm: jest.fn(async () => {}) };

  const res = streamRes();
  let onDeltaCapture: ((t: string) => void) | undefined;
  let signalCapture: AbortSignal | undefined;

  const adapter: any = {
    execute: jest.fn(),
    executeStream: jest.fn(async (_req: any, _key: any, onDelta: (t: string) => void, signal: AbortSignal) => {
      calls.push('upstream');
      onDeltaCapture = onDelta;
      signalCapture = signal;
      for (const d of opts.deltas ?? []) onDelta(d);
      if (opts.disconnectAfterDeltas !== undefined) {
        res.emit('close'); // simulate the client disconnecting mid-stream
        throw Object.assign(new Error('aborted'), { name: 'AbortError' });
      }
      if (opts.streamError) throw opts.streamError;
      return opts.finalResult ?? { responseText: (opts.deltas ?? []).join(''), promptTokens: 100, completionTokens: 20, totalTokens: 120, isSimulated: false, finishReason: 'stop', providerFinishReason: 'stop' };
    }),
  };

  const ledgerQueue: any = { add: jest.fn(async () => { calls.push('ledgerQueue.add'); }) };
  const anomalyQueue: any = { add: jest.fn(async () => { calls.push('anomalyQueue.add'); }) };
  const encryption: any = { decryptApiKey: jest.fn(() => 'sk-test-0123456789abcdef') };

  const service = new GatewayService(prisma, redis, budget, pricing, encryption, adapter, adapter, adapter, adapter, ledgerQueue, anomalyQueue);
  return { service, prisma, budget, redis, adapter, res, hold, calls, getSignal: () => signalCapture, getOnDelta: () => onDeltaCapture };
}

describe('streaming: controller/protocol', () => {
  it('writes SSE headers, incremental deltas, and a terminal [DONE] on clean completion', async () => {
    const h = streamHarness({ deltas: ['Ro', 'me.'] });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    expect(h.res.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({ 'Content-Type': 'text/event-stream' }));
    expect(h.res.writes.length).toBeGreaterThanOrEqual(3); // 2 deltas + 1 done chunk
    expect(h.res.writes[0]).toContain('"delta":{"content":"Ro"}');
    expect(h.res.writes[1]).toContain('"delta":{"content":"me."}');
    expect(h.res.writes[h.res.writes.length - 1]).toBe('data: [DONE]\n\n');
    expect(h.res.end).toHaveBeenCalledTimes(1);
  });

  it('a budget rejection throws a normal HttpException and never writes SSE headers', async () => {
    const h = streamHarness({ budgetOverride: { canProceed: false, isHardBlocked: true, blockReason: 'Budget Cap Exceeded: x', hold: undefined } });
    await expect(h.service.processChatCompletionStream(request({ stream: true }), h.res)).rejects.toBeInstanceOf(HttpException);
    expect(h.res.writeHead).not.toHaveBeenCalled();
    expect(h.adapter.executeStream).not.toHaveBeenCalled();
  });
});

describe('streaming: financial integrity', () => {
  it('reserves budget before calling the provider, and settles with the provider-reported usage exactly once', async () => {
    const h = streamHarness({ deltas: ['Rome.'], finalResult: { responseText: 'Rome.', promptTokens: 100, completionTokens: 20, totalTokens: 120, isSimulated: false, usageEstimated: false, finishReason: 'stop', providerFinishReason: 'stop' } });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    expect(h.calls.indexOf('reserve')).toBeLessThan(h.calls.indexOf('upstream'));
    expect(h.budget.settleHold).toHaveBeenCalledTimes(1);
    expect(h.budget.settleHold.mock.calls[0][1]).toBe(pricing.calculateCost('gpt-4o', 100, 20));
    expect(h.budget.releaseHold).not.toHaveBeenCalled();
    const doneChunk = JSON.parse(h.res.writes[h.res.writes.length - 2].slice('data: '.length));
    expect(doneChunk.governance.usage_status).toBe('confirmed');
  });

  it('a reservation failure prevents any provider call and settles nothing', async () => {
    const h = streamHarness({ budgetOverride: { canProceed: false, isHardBlocked: false, blockReason: 'would exceed budget', hold: undefined } });
    await expect(h.service.processChatCompletionStream(request({ stream: true }), h.res)).rejects.toBeInstanceOf(HttpException);
    expect(h.adapter.executeStream).not.toHaveBeenCalled();
    expect(h.budget.settleHold).not.toHaveBeenCalled();
    expect(h.budget.releaseHold).not.toHaveBeenCalled(); // nothing was ever held
  });

  it('a provider error with no content ever generated releases the hold and records a failed attempt, settling nothing', async () => {
    const h = streamHarness({ streamError: new Error('upstream 500') });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    expect(h.budget.releaseHold).toHaveBeenCalledTimes(1);
    expect(h.budget.settleHold).not.toHaveBeenCalled();
    expect(h.prisma.requestAttempt.create).toHaveBeenCalledTimes(1);
    expect(h.res.end).toHaveBeenCalledTimes(1);
  });

  it('a provider error AFTER some content streamed settles an ESTIMATE for what was generated — never released, never double-charged', async () => {
    const h = streamHarness({ deltas: ['Partial answer'], streamError: new Error('connection dropped mid-stream') });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    expect(h.budget.settleHold).toHaveBeenCalledTimes(1);
    expect(h.budget.releaseHold).not.toHaveBeenCalled();
    const errorChunk = JSON.parse(h.res.writes.find((w: string) => w.includes('upstream_stream_interrupted'))!.slice('data: '.length));
    expect(errorChunk.error.code).toBe('upstream_stream_interrupted');
    const doneChunk = JSON.parse(h.res.writes[h.res.writes.length - 2].slice('data: '.length));
    expect(doneChunk.governance.usage_estimated).toBe(true);
  });

  it('a client disconnect with no content ever generated releases the hold and never writes to the dead connection beyond end()', async () => {
    const h = streamHarness({ disconnectAfterDeltas: 0 });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    expect(h.budget.releaseHold).toHaveBeenCalledTimes(1);
    expect(h.budget.settleHold).not.toHaveBeenCalled();
    expect(h.res.writes).toEqual([]); // nothing written for a client that was never there to receive it
    expect(h.res.end).toHaveBeenCalledTimes(1);
  });

  it('a client disconnect AFTER some content settles an estimate and does not try to write an error chunk to the dead connection', async () => {
    const h = streamHarness({ deltas: ['Some partial text'], disconnectAfterDeltas: 1 });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    expect(h.budget.settleHold).toHaveBeenCalledTimes(1);
    expect(h.budget.releaseHold).not.toHaveBeenCalled();
    // one delta write, then nothing else (no error chunk, no [DONE] — the client is gone)
    expect(h.res.writes).toEqual([h.res.writes[0]]);
    expect(h.res.writes[0]).toContain('Some partial text');
  });

  it('aborts the upstream call when the client disconnects (the adapter receives an aborted signal)', async () => {
    const h = streamHarness({ deltas: ['x'], disconnectAfterDeltas: 1 });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);
    expect(h.getSignal()?.aborted).toBe(true);
  });

  it('missing usage metadata (adapter could not report it) settles on SpendGuard\'s own estimate, marked estimated', async () => {
    const h = streamHarness({ deltas: ['x'], finalResult: { responseText: 'x', promptTokens: 50, completionTokens: 10, totalTokens: 60, isSimulated: false, usageEstimated: true, finishReason: 'stop', providerFinishReason: 'stop' } });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);

    const doneChunk = JSON.parse(h.res.writes[h.res.writes.length - 2].slice('data: '.length));
    expect(doneChunk.governance.usage_status).toBe('estimated');
    expect(h.budget.settleHold).toHaveBeenCalledTimes(1);
  });

  it('actual usage exceeding the reservation is settled at the ACTUAL cost and the overrun is reported, never hidden', async () => {
    const h = streamHarness({ deltas: ['x'], finalResult: { responseText: 'x', promptTokens: 12, completionTokens: 5000, totalTokens: 5012, isSimulated: false, usageEstimated: false, finishReason: 'length', providerFinishReason: 'length' } });
    await h.service.processChatCompletionStream(request({ stream: true, maxTokens: 200 }), h.res);

    const actual = pricing.calculateCost('gpt-4o', 12, 5000);
    expect(h.budget.settleHold.mock.calls[0][1]).toBe(actual);
    const doneChunk = JSON.parse(h.res.writes[h.res.writes.length - 2].slice('data: '.length));
    expect(doneChunk.governance.reservation.overrun_usd).toBeGreaterThan(0);
    expect(doneChunk.governance.reservation.actual_usd).toBe(actual); // under-charging would be the bug
  });

  it('writes ledger row BEFORE queueing the anomaly job, and marks pending before settling — same order as non-streaming', async () => {
    const h = streamHarness({ deltas: ['Rome.'] });
    await h.service.processChatCompletionStream(request({ stream: true }), h.res);
    expect(h.calls).toEqual(['reserve', 'upstream', 'markPending', 'settle', 'ledger.create', 'anomalyQueue.add']);
  });
});
