import { NextResponse } from 'next/server';
import { getLivenessStatus } from '@/modules/health/health.service';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json(getLivenessStatus(), { status: 200 });
}
