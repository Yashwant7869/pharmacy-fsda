import { invalid, json, rateLimit, readJson, route } from '@/lib/server/http';
import { DUMMY_HASH, hashPassword, verifyPassword } from '@/lib/server/password';
import { parsePortal, requireSession } from '@/lib/server/session';
import { passwordProblem } from '@/lib/validation';

/** Changes the signed-in user's password and signs out their other devices. */
export const POST = route(async (request, { env }) => {
  const body = await readJson(request, 5_000);
  const session = await requireSession(env, request, parsePortal(body.portal), { allowPasswordChange: true });
  await rateLimit(env.LOGIN_LIMITER, `password:${session.id}`);

  const current = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const next = typeof body.newPassword === 'string' ? body.newPassword : '';
  const problem = passwordProblem(next);
  if (problem) throw invalid({ newPassword: problem });

  const user = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?')
    .bind(session.id)
    .first<{ password_hash: string }>();
  const { ok } = await verifyPassword(current.slice(0, 128), user?.password_hash ?? DUMMY_HASH);
  if (!ok) throw invalid({ currentPassword: 'Current password is wrong' });
  if (next === current) throw invalid({ newPassword: 'Choose a password different from the current one' });

  await env.DB.batch([
    env.DB.prepare(
      'UPDATE users SET password_hash = ?, must_change_password = 0, failed_logins = 0, locked_until = NULL WHERE id = ?',
    ).bind(await hashPassword(next), session.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(session.id, session.tokenHash),
  ]);
  return json({ ok: true });
});
