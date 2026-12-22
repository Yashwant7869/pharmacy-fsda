import { ApiError, clientIp, json, rateLimit, readJson, route } from '@/lib/server/http';
import { DUMMY_HASH, hashPassword, verifyPassword } from '@/lib/server/password';
import { createSession, parsePortal } from '@/lib/server/session';
import { cleanText, normalizeEmail, normalizePhone } from '@/lib/validation';

/** One message for every failure, so nobody can probe which accounts exist. */
const FAILED = 'Wrong email/phone or password. After 5 failed attempts an account is locked for 15 minutes.';

export const POST = route(async (request, { env }) => {
  const body = await readJson(request, 5_000);
  const portal = parsePortal(body.portal);
  const identifier = cleanText(body.identifier);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!identifier || !password || password.length > 128) {
    throw new ApiError(400, 'Enter your email or mobile number and password');
  }
  await rateLimit(env.LOGIN_LIMITER, `login:${clientIp(request)}`);

  const email = normalizeEmail(identifier);
  const phone = email ? null : normalizePhone(identifier);
  const user =
    email || phone
      ? await env.DB.prepare(
          `SELECT id, password_hash, role, must_change_password, IFNULL(locked_until > datetime('now'), 0) AS locked
           FROM users WHERE ${email ? 'email' : 'phone'} = ?`,
        )
          .bind(email ?? phone)
          .first<{ id: number; password_hash: string; role: string; must_change_password: number; locked: number }>()
      : null;

  const { ok, needsRehash } = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || user.role !== portal || user.locked) throw new ApiError(401, FAILED);
  if (!ok) {
    await env.DB.prepare(
      `UPDATE users SET
         failed_logins = CASE WHEN locked_until <= datetime('now') THEN 1 ELSE failed_logins + 1 END,
         locked_until = CASE
           WHEN locked_until <= datetime('now') THEN NULL
           WHEN failed_logins + 1 >= 5 THEN datetime('now', '+15 minutes')
           ELSE locked_until
         END
       WHERE id = ?`,
    )
      .bind(user.id)
      .run();
    throw new ApiError(401, FAILED);
  }

  const upgraded = needsRehash ? await hashPassword(password) : null;
  await env.DB.prepare(
    'UPDATE users SET failed_logins = 0, locked_until = NULL, password_hash = COALESCE(?, password_hash) WHERE id = ?',
  )
    .bind(upgraded, user.id)
    .run();

  const setCookie = await createSession(env, user.id, portal);
  return json({ mustChangePassword: user.must_change_password === 1 }, 200, { 'Set-Cookie': setCookie });
});
