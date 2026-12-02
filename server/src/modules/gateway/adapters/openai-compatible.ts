import { AdapterExecutionResult, GatewayChatRequest } from './provider.adapter.interface';
import { postProviderStream, usageInt } from './provider-http';
import { finishFromOpenAiCompatible } from './finish-reason';

/**
 * Request body for OpenAI-style /chat/completions (OpenAI, Groq).
 *
 * The output limit is sent as `max_completion_tokens`: OpenAI's reference marks `max_tokens` deprecated
 * ("not compatible with o-series models") and defines max_completion_tokens as the bound on visible
 * output AND reasoning tokens, which is exactly what the budget hold assumes. Groq's reference also
 * deprecates max_tokens in its favour. For OpenAI-compatible endpoints that only know the old name
 * (some proxies, Azure variants) set OPENAI_MAX_TOKENS_PARAM=max_tokens.
 *
 * `system` is OpenAI's older instruction role; its docs say o1 and newer should use `developer`.
 * Set OPENAI_SYSTEM_ROLE=developer to send that instead. Default stays `system` (works on the models
 * and compatible endpoints verified so far).
 */
export function buildOpenAiCompatibleBody(req: GatewayChatRequest, opts: { forOpenAi?: boolean } = {}) {
  const limit = req.maxTokens ?? 1000;
  const param = opts.forOpenAi && process.env.OPENAI_MAX_TOKENS_PARAM === 'max_tokens' ? 'max_tokens' : 'max_completion_tokens';
  const systemRole = opts.forOpenAi && process.env.OPENAI_SYSTEM_ROLE === 'developer' ? 'developer' : undefined;
  return {
    model: req.model,
    messages: systemRole ? req.messages.map((m) => (m.role === 'system' ? { ...m, role: systemRole } : m)) : req.messages,
    temperature: req.temperature ?? 0.7,
    [param]: limit,
  };
}

/**
 * Maps an OpenAI-style response to normalised usage.
 *  - prompt_tokens already INCLUDES cached tokens (prompt_tokens_details.cached_tokens is a subset;
 *    confirmed for Groq in its prompt-caching docs, same shape as OpenAI's chat completions).
 *  - completion_tokens already INCLUDES reasoning tokens (completion_tokens_details.reasoning_tokens
 *    is informational), so billing must not add them again.
 * A provider that omits usage gets SpendGuard's estimate, and the result says so.
 */
export function parseOpenAiCompatibleResponse(
  data: any,
  estimate: (text: string) => number,
  promptEstimate: number,
): AdapterExecutionResult {
  const raw = data?.choices?.[0]?.message?.content;
  const responseText = typeof raw === 'string' ? raw : '';
  const usage = data?.usage;

  const reportedPrompt = usageInt(usage?.prompt_tokens);
  const reportedCompletion = usageInt(usage?.completion_tokens);
  const promptTokens = reportedPrompt ?? promptEstimate;
  const completionTokens = reportedCompletion ?? estimate(responseText);

  const cached = usageInt(usage?.prompt_tokens_details?.cached_tokens);
  const reasoning = usageInt(usage?.completion_tokens_details?.reasoning_tokens);

  return {
    responseText,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    isSimulated: false,
    // A cached count can never exceed the prompt it is part of
    cachedPromptTokens: cached !== undefined ? Math.min(cached, promptTokens) : undefined,
    reasoningTokens: reasoning !== undefined ? Math.min(reasoning, completionTokens) : undefined,
    usageEstimated: reportedPrompt === undefined || reportedCompletion === undefined,
    ...finishFromOpenAiCompatible(data?.choices?.[0]?.finish_reason),
  };
}

/**
 * Streaming counterpart, shared by OpenAI and Groq (both OpenAI-compatible SSE). `stream_options:
 * {include_usage: true}` asks for a final usage-bearing chunk with empty `choices` — without it
 * neither provider reports usage at all mid-stream, same as the non-streaming endpoint omitting it.
 * A malformed/non-JSON SSE line is skipped, never crashes the stream (providers occasionally send
 * comment/keep-alive lines outside the documented shape).
 */
export async function executeOpenAiCompatibleStream(
  req: GatewayChatRequest,
  opts: { providerLabel: string; url: string; headers: Record<string, string>; apiKey: string; forOpenAi?: boolean },
  onDelta: (text: string) => void,
  signal: AbortSignal,
  estimate: (text: string) => number,
  promptEstimate: number,
): Promise<AdapterExecutionResult> {
  const body = { ...buildOpenAiCompatibleBody(req, { forOpenAi: opts.forOpenAi }), stream: true, stream_options: { include_usage: true } };
  let responseText = '';
  let usage: any;
  let finishReasonRaw: string | undefined;

  for await (const raw of postProviderStream({ providerLabel: opts.providerLabel, url: opts.url, headers: opts.headers, body, apiKey: opts.apiKey, externalSignal: signal })) {
    if (raw === '[DONE]') break;
    let json: any;
    try {
      json = JSON.parse(raw);
    } catch {
      continue;
    }
    const choice = json?.choices?.[0];
    const delta = choice?.delta?.content;
    if (typeof delta === 'string' && delta) {
      responseText += delta;
      onDelta(delta);
    }
    if (choice?.finish_reason) finishReasonRaw = choice.finish_reason;
    if (json?.usage) usage = json.usage; // only present on the stream_options final chunk
  }

  const reportedPrompt = usageInt(usage?.prompt_tokens);
  const reportedCompletion = usageInt(usage?.completion_tokens);
  const promptTokens = reportedPrompt ?? promptEstimate;
  const completionTokens = reportedCompletion ?? estimate(responseText);
  const cached = usageInt(usage?.prompt_tokens_details?.cached_tokens);
  const reasoning = usageInt(usage?.completion_tokens_details?.reasoning_tokens);

  return {
    responseText,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    isSimulated: false,
    cachedPromptTokens: cached !== undefined ? Math.min(cached, promptTokens) : undefined,
    reasoningTokens: reasoning !== undefined ? Math.min(reasoning, completionTokens) : undefined,
    usageEstimated: reportedPrompt === undefined || reportedCompletion === undefined,
    ...finishFromOpenAiCompatible(finishReasonRaw),
  };
}
