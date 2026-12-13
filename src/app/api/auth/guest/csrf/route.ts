import { NextResponse } from 'next/server';
import { createCsrfToken, generateOpaqueToken } from '@/common/security';
import { getEnv } from '@/config/env';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const env = getEnv();
  const cookieHeader = request.headers.get('cookie');
  const existingSeed = cookieHeader?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('chess_arena_csrf_seed='))
    ?.slice('chess_arena_csrf_seed='.length);
  const seed = existingSeed ? decodeURIComponent(existingSeed) : generateOpaqueToken(24);
  const csrfToken = createCsrfToken(env.CSRF_SECRET, seed);
  const response = NextResponse.json({ csrfToken });
  response.cookies.set('chess_arena_csrf_seed', seed, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  return response;
}
