/** Superadmin: change a pharmacy owner's login and/or issue a new temporary password. */
import { ApiError, invalid, json, parseId, readJson, route } from '@/lib/server/http';
import { generatePassword, hashPassword } from '@/lib/server/password';
import { requireSuperadmin } from '@/lib/server/session';
import { cleanText, parseOwnerLogin } from '@/lib/validation';

export const POST = route<{ id: string }>(async (request, { env, params }) => {
  await requireSuperadmin(env, request);
  const id = parseId(params.id);
  const body = await readJson(request, 2_000);
  const pharmacy = await env.DB.prepare('SELECT id FROM pharmacies WHERE id = ?').bind(id).first();
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');

  const owner = await env.DB.prepare(
    "SELECT id, email, phone FROM users WHERE pharmacy_id = ? AND role = 'owner' ORDER BY id LIMIT 1",
  )
    .bind(id)
    .first<{ id: number; email: string | null; phone: string | null }>();

  const { email, phone, errors } = parseOwnerLogin(
    cleanText(body.email) || owner?.email,
    cleanText(body.phone) || owner?.phone,
  );
  if (Object.keys(errors).length > 0) throw invalid(errors);

  const password = generatePassword();
  const hash = await hashPassword(password);
  try {
    if (owner) {
      await env.DB.batch([
        env.DB.prepare(
          `UPDATE users SET email = ?, phone = ?, password_hash = ?, must_change_password = 1,
             failed_logins = 0, locked_until = NULL WHERE id = ?`,
        ).bind(email, phone, hash, owner.id),
        env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(owner.id),
      ]);
    } else {
      await env.DB.prepare(
        "INSERT INTO users (pharmacy_id, email, phone, password_hash, role, must_change_password) VALUES (?, ?, ?, ?, 'owner', 1)",
      )
        .bind(id, email, phone, hash)
        .run();
    }
  } catch (error) {
    if (String(error).includes('UNIQUE')) throw new ApiError(409, 'That email or mobile number belongs to another account');
    throw error;
  }
  return json({ temporaryPassword: password, login: email ?? phone });
});
