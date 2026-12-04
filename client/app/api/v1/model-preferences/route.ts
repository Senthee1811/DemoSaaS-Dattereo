import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/backend-proxy';

// Forwards to the NestJS backend (/api/v1/model-preferences); auth headers, query string and
// status codes pass through.
export async function GET(req: NextRequest) {
  return proxyToBackend(req, { path: '/api/v1/model-preferences' });
}

export async function PUT(req: NextRequest) {
  return proxyToBackend(req, { path: '/api/v1/model-preferences' });
}

export async function DELETE(req: NextRequest) {
  return proxyToBackend(req, { path: '/api/v1/model-preferences' });
}
