import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backend-proxy';

// Forwards /api/v1/clients/* (a single client, its spend report, assign-project) to the NestJS
// backend. Each path segment is encoded; auth headers and status codes pass through unchanged.
type Ctx = { params: Promise<{ path: string[] }> };
const target = async (ctx: Ctx) => `/api/v1/clients/${(await ctx.params).path.map(encodeURIComponent).join('/')}`;

export async function GET(req: NextRequest, ctx: Ctx) {
  return proxyToBackend(req, { path: await target(ctx) });
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  return proxyToBackend(req, { path: await target(ctx) });
}
