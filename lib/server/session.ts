/**
 * Server-side sessions. The browser holds a random token in an HttpOnly cookie;
 * the database keeps only its SHA-256, so sessions can be revoked at any time.
 */
import { ApiError } from '@/lib/server/http';
import { sha256Hex } from '@/lib/server/password';
import type { SessionInfo } from '@/types';

export type Portal = 'owner' | 'superadmin';

const COOKIE_NAMES: Record<Portal, string> = { owner: 'fsda_owner', superadmin: 'fsda_admin' };
const LIFETIME_SECONDS: Record<Portal, number> = { owner: 7 * 24 * 3600, superadmin: 12 * 3600 };

export interface Session extends SessionInfo {
  pharmacyId: number | null;
  tokenHash: string;
}

export function parsePortal(value: unknown): Portal {
  if (value === 'owner' || value === 'superadmin') return value;
  throw new ApiError(400, 'Unknown portal');
}

function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=') || null;
  }
  return null;
}

function cookie(env: CloudflareEnv, portal: Portal, value: string, maxAge: number): string {
  const sameSite = env.SESSION_SAMESITE === 'None' ? 'None; Partitioned' : 'Lax';
  return `${COOKIE_NAMES[portal]}=${value}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${maxAge}`;
}

/** Creates a session and returns the Set-Cookie header value. */
export async function createSession(env: CloudflareEnv, userId: number, portal: Portal): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const lifetime = LIFETIME_SECONDS[portal];
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at <= datetime('now')").bind(userId),
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))").bind(
      await sha256Hex(token),
      userId,
      `+${lifetime} seconds`,
    ),
  ]);
  return cookie(env, portal, token, lifetime);
}

export async function getSession(env: CloudflareEnv, request: Request, portal: Portal): Promise<Session | null> {
  const token = readCookie(request, COOKIE_NAMES[portal]);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.pharmacy_id, u.email, u.phone, u.role, u.must_change_password
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
  )
    .bind(tokenHash)
    .first<{ id: number; pharmacy_id: number | null; email: string | null; phone: string | null; role: string; must_change_password: number }>();
  if (!row || row.role !== portal) return null;
  return {
    id: row.id,
    pharmacyId: row.pharmacy_id,
    email: row.email,
    phone: row.phone,
    role: portal,
    mustChangePassword: row.must_change_password === 1,
    tokenHash,
  };
}

export async function requireSession(
  env: CloudflareEnv,
  request: Request,
  portal: Portal,
  { allowPasswordChange = false } = {},
): Promise<Session> {
  const session = await getSession(env, request, portal);
  if (!session) throw new ApiError(401, 'Please log in again', 'unauthenticated');
  if (session.mustChangePassword && !allowPasswordChange) {
    throw new ApiError(403, 'Change your temporary password first', 'password_change_required');
  }
  return session;
}

export async function requireOwner(env: CloudflareEnv, request: Request): Promise<Session & { pharmacyId: number }> {
  const session = await requireSession(env, request, 'owner');
  if (!session.pharmacyId) throw new ApiError(403, 'No pharmacy is linked to this account');
  return session as Session & { pharmacyId: number };
}

export function requireSuperadmin(env: CloudflareEnv, request: Request): Promise<Session> {
  return requireSession(env, request, 'superadmin');
}

export async function destroySession(env: CloudflareEnv, request: Request, portal: Portal): Promise<string> {
  const token = readCookie(request, COOKIE_NAMES[portal]);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  return cookie(env, portal, '', 0);
}
