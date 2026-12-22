/** The signed-in owner's stock list. */
import { ApiError, invalid, json, parsePage, readJson, route } from '@/lib/server/http';
import { requireOwner } from '@/lib/server/session';
import {
  MAX_ITEMS_PER_PHARMACY, listOwnerStock, stockStats, touchStockDate, upsertStatement,
} from '@/lib/server/stock';
import { parseStockItem } from '@/lib/validation';

export const GET = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const url = new URL(request.url);
  return json(await listOwnerStock(env.DB, session.pharmacyId, url.searchParams.get('search') ?? '', parsePage(url)));
});

/** Adds a medicine; an entry with the same brand and manufacturer is updated instead. */
export const POST = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const { item, errors } = parseStockItem(await readJson(request, 10_000));
  if (!item) throw invalid(errors);

  const existing = await env.DB.prepare(
    'SELECT id FROM medicines_stock WHERE pharmacy_id = ? AND lower(brand_name) = lower(?) AND lower(manufacturer) = lower(?)',
  )
    .bind(session.pharmacyId, item.brand_name, item.manufacturer)
    .first();
  if (!existing) {
    const { total } = await stockStats(env.DB, session.pharmacyId);
    if (total >= MAX_ITEMS_PER_PHARMACY) {
      throw new ApiError(409, `A stock list can hold at most ${MAX_ITEMS_PER_PHARMACY} medicines`);
    }
  }

  await env.DB.batch([
    upsertStatement(env.DB, session.pharmacyId, [item], { keepMissing: true }),
    touchStockDate(env.DB, session.pharmacyId),
  ]);
  return json({ ok: true, updated: Boolean(existing) }, existing ? 200 : 201);
});
