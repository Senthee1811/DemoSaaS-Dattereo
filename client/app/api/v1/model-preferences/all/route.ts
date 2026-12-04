import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backend-proxy';

// Forwards to the NestJS backend (/api/v1/model-preferences/all) — every saved preference
// (org-level and per-project) for the caller's organization.
export async function GET(req: NextRequest) {
  return proxyToBackend(req, { path: '/api/v1/model-preferences/all' });
}
