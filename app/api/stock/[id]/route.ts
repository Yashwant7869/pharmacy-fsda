import { ApiError, invalid, json, parseId, readJson, route } from '@/lib/server/http';
import { requireOwner } from '@/lib/server/session';
import { touchStockDate } from '@/lib/server/stock';
import { parseStockItem } from '@/lib/validation';

const FIELDS = [
  'brand_name', 'generic_name', 'generic_salt', 'manufacturer', 'stock_status', 'quantity', 'mrp', 'ptr', 'ptc',
] as const;

/** Updates any subset of a medicine's fields (the status toggle sends one). */
export const PUT = route<{ id: string }>(async (request, { env, params }) => {
  const session = await requireOwner(env, request);
  const id = parseId(params.id);
  const existing = await env.DB.prepare(`SELECT ${FIELDS.join(', ')} FROM medicines_stock WHERE id = ? AND pharmacy_id = ?`)
    .bind(id, session.pharmacyId)
    .first<Record<string, unknown>>();
  if (!existing) throw new ApiError(404, 'Medicine not found');

  const body = await readJson(request, 10_000);
  const changes = Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  const { item, errors } = parseStockItem({ ...existing, ...changes });
  if (!item) throw invalid(errors);

  try {
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE medicines_stock SET ${FIELDS.map((f) => `${f} = ?`).join(', ')}, updated_at = datetime('now')
         WHERE id = ? AND pharmacy_id = ?`,
      ).bind(...FIELDS.map((f) => item[f]), id, session.pharmacyId),
      touchStockDate(env.DB, session.pharmacyId),
    ]);
  } catch (error) {
    if (String(error).includes('UNIQUE')) {
      throw new ApiError(409, 'Another entry already has this brand name and manufacturer');
    }
    throw error;
  }
  return json({ ok: true });
});

export const DELETE = route<{ id: string }>(async (request, { env, params }) => {
  const session = await requireOwner(env, request);
  const [result] = await env.DB.batch([
    env.DB.prepare('DELETE FROM medicines_stock WHERE id = ? AND pharmacy_id = ?').bind(parseId(params.id), session.pharmacyId),
    touchStockDate(env.DB, session.pharmacyId),
  ]);
  if (!result.meta.changes) throw new ApiError(404, 'Medicine not found');
  return json({ ok: true });
});
