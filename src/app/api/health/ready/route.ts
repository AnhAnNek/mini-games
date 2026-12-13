import { NextResponse } from 'next/server';
import { getReadinessStatus } from '@/modules/health/health.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  const payload = await getReadinessStatus();
  return NextResponse.json(payload, {
    status: payload.status === 'ready' ? 200 : 503,
  });
}
