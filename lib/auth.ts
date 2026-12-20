import * as jose from 'jose';
import { JWTPayload } from '@/types';

const ALGORITHM = 'HS256';

export async function signJWT(
  payload: JWTPayload,
  secret: string
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await jose.importJWK(
    { kty: 'oct', k: btoa(secret).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_') },
    ALGORITHM
  );
  const jwt = await new jose.SignJWT({ ...payload })
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key);
  return jwt;
}

export async function verifyJWT(
  token: string,
  secret: string
): Promise<JWTPayload | null> {
  try {
    const encoder = new TextEncoder();
    const key = await jose.importJWK(
      { kty: 'oct', k: btoa(secret).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_') },
      ALGORITHM
    );
    const { payload } = await jose.jwtVerify(token, key);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

export function extractToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  // Also check cookies
  const cookie = request.headers.get('Cookie');
  if (cookie) {
    const match = cookie.match(/token=([^;]+)/);
    if (match) return match[1];
  }
  return null;
}

// Simple password hashing using Web Crypto API (works on Edge)
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + '_fsda_salt_2026');
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  const computed = await hashPassword(password);
  return computed === hash;
}
