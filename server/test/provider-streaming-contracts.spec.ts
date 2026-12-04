import 'reflect-metadata';
import { OpenAIAdapter } from '../src/modules/gateway/adapters/openai.adapter';
import { GroqAdapter } from '../src/modules/gateway/adapters/groq.adapter';
import { AnthropicAdapter } from '../src/modules/gateway/adapters/anthropic.adapter';
import { GeminiAdapter } from '../src/modules/gateway/adapters/gemini.adapter';
import { PricingService } from '../src/modules/pricing/pricing.service';

/**
 * Streaming contract tests: each provider's documented SSE event shapes (2026-11-24), fed through
 * a real fetch Response so postProviderStream's own SSE-framing parser is exercised too, not just
 * the per-provider event handling. Not a live capture — same caveat as provider-contracts.spec.ts.
 */
const pricing = new PricingService({ modelPricing: { findMany: async () => [] } } as any, { getCache: async () => null } as any);
const realFetch = global.fetch;
afterEach(() => {
  global.fetch = realFetch;
});
const sseResponse = (events: string[]) => new Response(events.map((e) => `${e}\n\n`).join(''), { status: 200, headers: { 'content-type': 'text/event-stream' } });
const base = { projectId: 'p', messages: [{ role: 'user' as const, content: 'Capital of Italy?' }], maxTokens: 123 };
const collectDeltas = async (fn: (onDelta: (t: string) => void) => Promise<any>) => {
  const deltas: string[] = [];
  const result = await fn((t) => deltas.push(t));
  return { deltas, result };
};

describe('OpenAI streaming', () => {
  it('parses incremental deltas and the stream_options final usage chunk', async () => {
    global.fetch = jest.fn(async () =>
      sseResponse([
        `data: ${JSON.stringify({ choices: [{ delta: { content: 'Ro' } }] })}`,
        `data: ${JSON.stringify({ choices: [{ delta: { content: 'me.' }, finish_reason: 'stop' }] })}`,
        `data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 12, completion_tokens: 3 } })}`,
        'data: [DONE]',
      ]),
    ) as any;
    const adapter = new OpenAIAdapter(pricing);
    const { deltas, result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'gpt-4o' }, 'sk-test', onDelta, new AbortController().signal));

    expect(deltas).toEqual(['Ro', 'me.']);
    expect(result).toMatchObject({ responseText: 'Rome.', promptTokens: 12, completionTokens: 3, usageEstimated: false, finishReason: 'stop' });
  });

  it('a stream with no usage chunk (provider omitted stream_options support) is marked estimated', async () => {
    global.fetch = jest.fn(async () => sseResponse([`data: ${JSON.stringify({ choices: [{ delta: { content: 'Hi' }, finish_reason: 'stop' }] })}`, 'data: [DONE]'])) as any;
    const adapter = new OpenAIAdapter(pricing);
    const { result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'gpt-4o' }, 'sk-test', onDelta, new AbortController().signal));
    expect(result.usageEstimated).toBe(true);
    expect(result.completionTokens).toBeGreaterThan(0);
  });
});

describe('Groq streaming (OpenAI-compatible)', () => {
  it('parses deltas the same way as OpenAI', async () => {
    global.fetch = jest.fn(async () => sseResponse([`data: ${JSON.stringify({ choices: [{ delta: { content: 'Rome.' }, finish_reason: 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 2 } })}`, 'data: [DONE]'])) as any;
    const adapter = new GroqAdapter(pricing);
    const { deltas, result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'llama-3.1-70b' }, 'gsk_test', onDelta, new AbortController().signal));
    expect(deltas).toEqual(['Rome.']);
    expect(result).toMatchObject({ promptTokens: 5, completionTokens: 2, usageEstimated: false });
  });
});

describe('Anthropic streaming', () => {
  it('parses message_start usage, content_block_delta text, and message_delta stop_reason/output usage', async () => {
    global.fetch = jest.fn(async () =>
      sseResponse([
        `data: ${JSON.stringify({ type: 'message_start', message: { usage: { input_tokens: 10, cache_read_input_tokens: 4 } } })}`,
        `data: ${JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'Ro' } })}`,
        `data: ${JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'me.' } })}`,
        `data: ${JSON.stringify({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 6 } })}`,
        `data: ${JSON.stringify({ type: 'message_stop' })}`,
      ]),
    ) as any;
    const adapter = new AnthropicAdapter(pricing);
    const { deltas, result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'claude-sonnet-5-5' }, 'sk-ant-test', onDelta, new AbortController().signal));

    expect(deltas).toEqual(['Ro', 'me.']);
    expect(result).toMatchObject({ responseText: 'Rome.', completionTokens: 6, promptTokens: 14, cachedPromptTokens: 4, usageEstimated: false, finishReason: 'stop' });
  });
});

describe('Gemini streaming', () => {
  it('parses candidate text parts across chunks and the final usageMetadata', async () => {
    global.fetch = jest.fn(async () =>
      sseResponse([
        `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Ro' }] } }] })}`,
        `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'me.' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 4 } })}`,
      ]),
    ) as any;
    const adapter = new GeminiAdapter(pricing);
    const { deltas, result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'gemini-2.5-flash' }, 'AIzaSyFAKEKEYFORTESTING1234567890', onDelta, new AbortController().signal));

    expect(deltas).toEqual(['Ro', 'me.']);
    expect(result).toMatchObject({ responseText: 'Rome.', promptTokens: 8, completionTokens: 4, usageEstimated: false, finishReason: 'stop' });
  });

  it('a thinking model bills thoughtsTokenCount as part of completion tokens, same as non-streaming', async () => {
    global.fetch = jest.fn(async () => sseResponse([`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Rome.' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 4, thoughtsTokenCount: 50 } })}`])) as any;
    const adapter = new GeminiAdapter(pricing);
    const { result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'gemini-2.5-flash' }, 'AIzaSyFAKEKEYFORTESTING1234567890', onDelta, new AbortController().signal));
    expect(result.completionTokens).toBe(54);
    expect(result.reasoningTokens).toBe(50);
  });

  // Regression for the real-API CRLF bug found during live verification (Milestone 1B): Gemini's
  // actual SSE stream delimits events with "\r\n\r\n", not the bare "\n\n" every mock above uses.
  // Before the fix in provider-http.ts, this silently yielded zero chunks and zero usage.
  it('CRLF-delimited events (the real API behavior) are parsed, not silently dropped', async () => {
    const events = [
      `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Ro' }] } }] })}`,
      `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'me.' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 4 } })}`,
    ];
    global.fetch = jest.fn(async () => new Response(events.map((e) => `${e}\r\n\r\n`).join(''), { status: 200, headers: { 'content-type': 'text/event-stream' } })) as any;
    const adapter = new GeminiAdapter(pricing);
    const { deltas, result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'gemini-2.5-flash' }, 'AIzaSyFAKEKEYFORTESTING1234567890', onDelta, new AbortController().signal));
    expect(deltas).toEqual(['Ro', 'me.']);
    expect(result).toMatchObject({ responseText: 'Rome.', promptTokens: 8, completionTokens: 4, usageEstimated: false, finishReason: 'stop' });
  });

  it('a final event with no trailing blank-line delimiter is still flushed, not lost', async () => {
    const body = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Rome.' }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 4 } })}`;
    global.fetch = jest.fn(async () => new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } })) as any;
    const adapter = new GeminiAdapter(pricing);
    const { deltas, result } = await collectDeltas((onDelta) => adapter.executeStream({ ...base, model: 'gemini-2.5-flash' }, 'AIzaSyFAKEKEYFORTESTING1234567890', onDelta, new AbortController().signal));
    expect(deltas).toEqual(['Rome.']);
    expect(result).toMatchObject({ responseText: 'Rome.', promptTokens: 8, completionTokens: 4, usageEstimated: false });
  });
});

describe('cancellation', () => {
  it('an aborted signal stops the stream and rejects (the adapter does not swallow it)', async () => {
    global.fetch = jest.fn((_url: any, init: any) => {
      // undici rejects an already-aborted fetch synchronously/asynchronously with an AbortError
      return Promise.reject(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' }));
    }) as any;
    const controller = new AbortController();
    controller.abort();
    const adapter = new OpenAIAdapter(pricing);
    await expect(adapter.executeStream({ ...base, model: 'gpt-4o' }, 'sk-test', () => {}, controller.signal)).rejects.toThrow();
  });
});
