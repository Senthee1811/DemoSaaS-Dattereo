import { Response } from 'express';

/**
 * Writes an OpenAI-compatible SSE chat-completion stream to an Express response. Express-agnostic
 * callers (adapters) never touch `res` directly — only gateway.service.ts does, through this module.
 *
 * No reverse-proxy config exists in this repo (no nginx, no docker-compose buffering directives —
 * see docs/engineering/STREAMING_IMPLEMENTATION_AUDIT.md). `X-Accel-Buffering: no` is the
 * equivalent request-side header a proxy would need to honor if one is added later; it costs
 * nothing to send now and documents the requirement rather than guessing at infra settings that
 * don't exist in this repo.
 */
export function writeSseHeaders(res: Response): void {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
}

function writeEvent(res: Response, payload: unknown): void {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

/** One incremental chunk: OpenAI-compatible `chat.completion.chunk` shape. */
export function writeSseDelta(
  res: Response,
  p: { reqId: string; createdAt: number; model: string; provider: string; text: string },
): void {
  writeEvent(res, {
    id: `chatcmpl-${p.reqId}`,
    object: 'chat.completion.chunk',
    created: p.createdAt,
    model: p.model,
    provider: p.provider,
    choices: [{ index: 0, delta: { content: p.text }, finish_reason: null }],
  });
}

/** The terminal chunk: finish_reason + full usage/governance, then the compatibility `[DONE]` marker. */
export function writeSseDone(
  res: Response,
  p: {
    reqId: string;
    createdAt: number;
    model: string;
    provider: string;
    finishReason: string;
    usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
    governance: Record<string, unknown>;
  },
): void {
  writeEvent(res, {
    id: `chatcmpl-${p.reqId}`,
    object: 'chat.completion.chunk',
    created: p.createdAt,
    model: p.model,
    provider: p.provider,
    choices: [{ index: 0, delta: {}, finish_reason: p.finishReason }],
    usage: p.usage,
    governance: p.governance,
  });
  res.write('data: [DONE]\n\n');
}

/**
 * A failure after streaming already started: the HTTP status is already 200 and cannot change, so
 * the error is reported as a compatibility-safe final chunk instead (never a raw stack trace or
 * provider credentials), then the stream ends the same way writeSseDone does.
 */
export function writeSseError(res: Response, p: { reqId: string; message: string; code: string }): void {
  writeEvent(res, { id: `chatcmpl-${p.reqId}`, object: 'chat.completion.chunk', error: { message: p.message, type: 'upstream_provider_error', code: p.code } });
  res.write('data: [DONE]\n\n');
}
