import { NextResponse } from 'next/server';
import { envStatus } from '@/lib/config';

export const runtime = 'nodejs';

/** Reports whether required credentials are present (never leaks values). */
export function GET() {
  const status = envStatus();
  const ready = status.gemini && status.gcpProject && status.credentials;
  return NextResponse.json({ ready, ...status });
}
