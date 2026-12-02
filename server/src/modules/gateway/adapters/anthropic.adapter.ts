import { Injectable } from '@nestjs/common';
import { ProviderAdapter, GatewayChatRequest, AdapterExecutionResult, ChatMessage } from './provider.adapter.interface';
import { PricingService } from '@/modules/pricing/pricing.service';
import { resolveProviderKey } from './provider-key.util';
import { postProviderJson, postProviderStream, usageInt, invalidMessagesError } from './provider-http';
import { finishFromAnthropic } from './finish-reason';

/**
 * Anthropic's Messages API has no "system" role inside `messages`: instructions go in the
 * top-level `system` field. System messages are hoisted there (joined in order); the remaining
 * turns map to user/assistant. Previously they were sent as user turns, which downgraded the
 * operator's instructions to ordinary user input.
 */
export function buildAnthropicBody(req: GatewayChatRequest) {
  const system = req.messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .filter(Boolean)
    .join('\n\n');
  const turns = req.messages
    .filter((m) => m.role !== 'system')
    .map((m: ChatMessage) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));

  if (turns.length === 0) {
    // Anthropic rejects a conversation with no user turn; fail before the call (and before any spend).
    throw invalidMessagesError('At least one user or assistant message is required in addition to system messages.');
  }

  return {
    model: req.model,
    ...(system ? { system } : {}),
    messages: turns,
    max_tokens: req.maxTokens ?? 1000,
    temperature: req.temperature ?? 0.7,
  };
}

/**
 * Anthropic usage (official prompt-caching docs):
 *   input_tokens EXCLUDES cache reads and cache writes;
 *   total input = input_tokens + cache_read_input_tokens + cache_creation_input_tokens;
 *   output_tokens is the billed output (thinking included).
 * Normalised so `promptTokens` is the TOTAL input and the cache parts are reported separately.
 */
interface AnthropicUsageParts {
  input?: number;
  output?: number;
  cacheRead: number;
  cacheWriteTotal: number;
  oneHour?: number;
  fiveMinute?: number;
}

/** Shared by the non-streaming parser and the stream accumulator: both end up with the same raw numbers, just gathered differently (one blob vs. several SSE events). */
function buildAnthropicResult(
  responseText: string,
  u: AnthropicUsageParts,
  estimate: (text: string) => number,
  promptEstimate: number,
  stopReasonRaw: unknown,
): AdapterExecutionResult {
  // Prefer the TTL breakdown; if absent, the documented default TTL is 5 minutes.
  const write1h = u.oneHour ?? 0;
  const write5m = u.fiveMinute ?? Math.max(0, u.cacheWriteTotal - write1h);

  const promptTokens = u.input === undefined ? promptEstimate : u.input + u.cacheRead + write5m + write1h;
  const completionTokens = u.output ?? estimate(responseText);

  return {
    responseText,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    isSimulated: false,
    cachedPromptTokens: u.cacheRead > 0 ? u.cacheRead : undefined,
    cacheWriteTokens: write5m + write1h > 0 ? { fiveMinute: write5m, oneHour: write1h } : undefined,
    usageEstimated: u.input === undefined || u.output === undefined,
    ...finishFromAnthropic(stopReasonRaw),
  };
}

export function parseAnthropicResponse(
  data: any,
  estimate: (text: string) => number,
  promptEstimate: number,
): AdapterExecutionResult {
  // content[] can start with a `thinking` block (always-on thinking models), so take text blocks only.
  const responseText = Array.isArray(data?.content)
    ? data.content
        .filter((b: any) => b?.type === 'text' && typeof b.text === 'string')
        .map((b: any) => b.text)
        .join('')
    : '';

  const usage = data?.usage;
  return buildAnthropicResult(
    responseText,
    {
      input: usageInt(usage?.input_tokens),
      output: usageInt(usage?.output_tokens),
      cacheRead: usageInt(usage?.cache_read_input_tokens) ?? 0,
      cacheWriteTotal: usageInt(usage?.cache_creation_input_tokens) ?? 0,
      oneHour: usageInt(usage?.cache_creation?.ephemeral_1h_input_tokens),
      fiveMinute: usageInt(usage?.cache_creation?.ephemeral_5m_input_tokens),
    },
    estimate,
    promptEstimate,
    data?.stop_reason,
  );
}

/**
 * Streaming: `message_start` carries the initial input/cache usage, `content_block_delta` text
 * deltas, `message_delta` the (cumulative) output token count and stop reason. No `[DONE]` marker
 * — the stream simply ends after `message_stop`.
 */
async function executeAnthropicStream(
  req: GatewayChatRequest,
  opts: { url: string; headers: Record<string, string>; apiKey: string },
  onDelta: (text: string) => void,
  signal: AbortSignal,
  estimate: (text: string) => number,
  promptEstimate: number,
): Promise<AdapterExecutionResult> {
  const body = { ...buildAnthropicBody(req), stream: true };
  let responseText = '';
  const u: AnthropicUsageParts = { cacheRead: 0, cacheWriteTotal: 0 };
  let stopReasonRaw: unknown;

  for await (const raw of postProviderStream({ providerLabel: 'Anthropic', url: opts.url, headers: opts.headers, body, apiKey: opts.apiKey, externalSignal: signal })) {
    let json: any;
    try {
      json = JSON.parse(raw);
    } catch {
      continue;
    }
    switch (json?.type) {
      case 'message_start': {
        const mu = json.message?.usage;
        u.input = usageInt(mu?.input_tokens);
        u.cacheRead = usageInt(mu?.cache_read_input_tokens) ?? 0;
        u.cacheWriteTotal = usageInt(mu?.cache_creation_input_tokens) ?? 0;
        u.oneHour = usageInt(mu?.cache_creation?.ephemeral_1h_input_tokens);
        u.fiveMinute = usageInt(mu?.cache_creation?.ephemeral_5m_input_tokens);
        break;
      }
      case 'content_block_delta': {
        const text = json.delta?.type === 'text_delta' ? json.delta?.text : undefined;
        if (typeof text === 'string' && text) {
          responseText += text;
          onDelta(text);
        }
        break;
      }
      case 'message_delta': {
        if (json.delta?.stop_reason) stopReasonRaw = json.delta.stop_reason;
        if (json.usage?.output_tokens !== undefined) u.output = usageInt(json.usage.output_tokens);
        break;
      }
      default:
        break; // message_stop, ping, content_block_start/stop: nothing additional needed
    }
  }

  return buildAnthropicResult(responseText, u, estimate, promptEstimate, stopReasonRaw);
}

@Injectable()
export class AnthropicAdapter implements ProviderAdapter {
  constructor(private readonly pricingService: PricingService) {}

  async execute(req: GatewayChatRequest, decryptedApiKey?: string): Promise<AdapterExecutionResult> {
    // Only the project's own key. The platform env key is a dev-only opt-in
    // (ALLOW_PLATFORM_PROVIDER_KEY=true and NODE_ENV !== 'production').
    const effectiveKey = resolveProviderKey('Anthropic', decryptedApiKey, 'ANTHROPIC_API_KEY', (k) => k.startsWith('sk-ant') && !k.includes('demo'));

    const body = buildAnthropicBody(req);
    const promptEstimate = this.pricingService.estimateTokens(req.messages.map((m) => m.content).join(' '));

    const baseUrl = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1').replace(/\/$/, '');
    const data = await postProviderJson({
      providerLabel: 'Anthropic',
      url: `${baseUrl}/messages`,
      headers: { 'x-api-key': effectiveKey, 'anthropic-version': '2023-06-01' },
      body,
      apiKey: effectiveKey,
    });

    return parseAnthropicResponse(data, (t) => this.pricingService.estimateTokens(t), promptEstimate);
  }

  async executeStream(req: GatewayChatRequest, decryptedApiKey: string | undefined, onDelta: (text: string) => void, signal: AbortSignal) {
    const effectiveKey = resolveProviderKey('Anthropic', decryptedApiKey, 'ANTHROPIC_API_KEY', (k) => k.startsWith('sk-ant') && !k.includes('demo'));
    const promptEstimate = this.pricingService.estimateTokens(req.messages.map((m) => m.content).join(' '));
    const baseUrl = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1').replace(/\/$/, '');
    return executeAnthropicStream(
      req,
      { url: `${baseUrl}/messages`, headers: { 'x-api-key': effectiveKey, 'anthropic-version': '2023-06-01' }, apiKey: effectiveKey },
      onDelta,
      signal,
      (t) => this.pricingService.estimateTokens(t),
      promptEstimate,
    );
  }
}
