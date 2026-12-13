import crypto from 'node:crypto';

export function generateOpaqueToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('base64url');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createCsrfToken(sessionSecret: string, sessionId: string, nonce?: string): string {
  const randomNonce = nonce ?? generateOpaqueToken(16);
  const signature = crypto
    .createHmac('sha256', sessionSecret)
    .update(`${sessionId}:${randomNonce}`, 'utf8')
    .digest('base64url');
  return `${randomNonce}.${signature}`;
}

export function verifyCsrfToken(
  token: string | null | undefined,
  sessionSecret: string,
  sessionId: string,
): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, providedSig] = parts;
  if (!nonce || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', sessionSecret)
    .update(`${sessionId}:${nonce}`, 'utf8')
    .digest('base64url');

  return constantTimeEqual(providedSig, expectedSig);
}

export function isAllowedOrigin(
  origin: string | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (!origin) return false;
  return allowedOrigins.includes(origin);
}
