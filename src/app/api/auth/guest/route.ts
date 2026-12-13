import { NextResponse } from 'next/server';
import { createCsrfToken, generateOpaqueToken, isAllowedOrigin, sha256Hex, verifyCsrfToken } from '@/common/security';
import { getEnv } from '@/config/env';
import { prisma } from '@/database/prisma';

export const dynamic = 'force-dynamic';

function readCookie(cookieHeader: string | null, name: string): string | undefined {
  const item = cookieHeader?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  if (!item) return undefined;
  return decodeURIComponent(item.slice(name.length + 1));
}

export async function POST(request: Request) {
  const env = getEnv();
  const origin = request.headers.get('origin') ?? undefined;
  if (!isAllowedOrigin(origin, env.allowedOriginsList)) {
    return NextResponse.json({ error: 'Origin rejected.' }, { status: 403 });
  }

  const cookies = request.headers.get('cookie');
  const csrfSeed = readCookie(cookies, 'chess_arena_csrf_seed');
  const csrfToken = request.headers.get('x-csrf-token');
  if (!csrfSeed || !verifyCsrfToken(csrfToken, env.CSRF_SECRET, csrfSeed)) {
    return NextResponse.json({ error: 'CSRF validation failed.' }, { status: 403 });
  }

  const sessionToken = readCookie(cookies, env.SESSION_COOKIE_NAME);
  if (sessionToken) {
    const existing = await prisma.session.findUnique({
      where: { tokenHash: sha256Hex(sessionToken) },
      select: { expiresAt: true, revokedAt: true },
    });
    if (existing && !existing.revokedAt && existing.expiresAt > new Date()) {
      const response = NextResponse.json({ ok: true });
      response.cookies.delete('chess_arena_csrf_seed');
      return response;
    }
  }

  const suffix = generateOpaqueToken(8);
  const sessionId = generateOpaqueToken(24);
  const rawSessionToken = generateOpaqueToken(32);
  const expiresAt = new Date(Date.now() + env.GUEST_SESSION_TTL_SECONDS * 1000);
  const userAgent = request.headers.get('user-agent')?.slice(0, 191) ?? null;
  const ipAddress = env.TRUST_PROXY
    ? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim().slice(0, 64) ?? null
    : null;

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        username: `guest_${suffix}`,
        displayName: `Guest ${suffix.slice(0, 4).toUpperCase()}`,
        isGuest: true,
      },
      select: { id: true },
    });
    await tx.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        tokenHash: sha256Hex(rawSessionToken),
        csrfToken: createCsrfToken(env.CSRF_SECRET, sessionId),
        ipAddress,
        userAgent,
        expiresAt,
      },
    });
  });

  const response = NextResponse.json({ ok: true, expiresAt: expiresAt.toISOString() });
  response.cookies.set(env.SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: env.GUEST_SESSION_TTL_SECONDS,
  });
  response.cookies.delete('chess_arena_csrf_seed');
  return response;
}
