/** Superadmin: view, edit or delete one pharmacy. */
import { ApiError, invalid, json, parseId, readJson, route } from '@/lib/server/http';
import { getPharmacy, publicUrl, updateStatement } from '@/lib/server/pharmacies';
import { requireSuperadmin } from '@/lib/server/session';
import { stockStats } from '@/lib/server/stock';
import { deleteAllUploads } from '@/lib/server/uploads';
import { parsePharmacy } from '@/lib/validation';

type Params = { id: string };

export const GET = route<Params>(async (request, { env, params }) => {
  await requireSuperadmin(env, request);
  const id = parseId(params.id);
  const [pharmacy, owner, stats] = await Promise.all([
    getPharmacy(env.DB, id),
    env.DB.prepare(
      `SELECT email, phone, must_change_password AS mustChangePassword, IFNULL(locked_until > datetime('now'), 0) AS locked
       FROM users WHERE pharmacy_id = ? AND role = 'owner' ORDER BY id LIMIT 1`,
    )
      .bind(id)
      .first(),
    stockStats(env.DB, id),
  ]);
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  return json({ pharmacy, owner, stats, publicUrl: publicUrl(env, pharmacy) });
});

export const PUT = route<Params>(async (request, { env, params }) => {
  await requireSuperadmin(env, request);
  const id = parseId(params.id);
  const { values, errors } = parsePharmacy(await readJson(request, 20_000), { partial: true, superadmin: true });
  if (Object.keys(errors).length > 0) throw invalid(errors);
  if (Object.keys(values).length === 0) throw new ApiError(400, 'Nothing to update');

  if (values.subdomain) {
    const other = await env.DB.prepare('SELECT id FROM pharmacies WHERE subdomain = ? AND id != ?')
      .bind(values.subdomain, id)
      .first();
    if (other) throw invalid({ subdomain: 'This subdomain is already taken' });
  }
  const result = await updateStatement(env.DB, id, values).run();
  if (!result.meta.changes) throw new ApiError(404, 'Pharmacy not found');
  return json({ pharmacy: await getPharmacy(env.DB, id) });
});

/** Permanently removes a pharmacy, its owner logins, stock and photos. */
export const DELETE = route<Params>(async (request, { env, params }) => {
  await requireSuperadmin(env, request);
  const id = parseId(params.id);
  const pharmacy = await getPharmacy(env.DB, id);
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  const body = await readJson(request, 1_000);
  if (body.confirm !== pharmacy.subdomain) throw invalid({ confirm: `Type ${pharmacy.subdomain} to confirm` });

  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE pharmacy_id = ? AND role = 'owner')",
    ).bind(id),
    env.DB.prepare("DELETE FROM users WHERE pharmacy_id = ? AND role = 'owner'").bind(id),
    env.DB.prepare('DELETE FROM medicines_stock WHERE pharmacy_id = ?').bind(id),
    env.DB.prepare('DELETE FROM pharmacies WHERE id = ?').bind(id),
  ]);
  await deleteAllUploads(env, id);
  return json({ ok: true });
});
