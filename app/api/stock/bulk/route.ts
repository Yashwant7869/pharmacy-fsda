/**
 * Excel import. The browser sends rows in chunks that share an importId. Each
 * chunk is an atomic upsert. In replace mode the last chunk (finalize) deletes
 * everything the import did not include, so an interrupted import never loses data.
 */
import { ApiError, json, readJson, route } from '@/lib/server/http';
import { requireOwner } from '@/lib/server/session';
import { MAX_ITEMS_PER_PHARMACY, dedupe, touchStockDate, upsertStatement } from '@/lib/server/stock';
import { parseStockItem } from '@/lib/validation';
import type { StockInput } from '@/types';

const MAX_CHUNK = 500;

export const POST = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const body = await readJson(request, 1_000_000);
  const { mode } = body;
  const importId = typeof body.importId === 'string' ? body.importId : '';
  const finalize = body.finalize === true;
  const rows = body.items;

  if (mode !== 'merge' && mode !== 'replace') throw new ApiError(400, 'Unknown import mode');
  if (!/^[A-Za-z0-9-]{8,64}$/.test(importId)) throw new ApiError(400, 'Invalid import id');
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_CHUNK) {
    throw new ApiError(400, `Send between 1 and ${MAX_CHUNK} rows at a time`);
  }

  const items: StockInput[] = [];
  let rejected = 0;
  for (const row of rows) {
    const { item } = parseStockItem(row && typeof row === 'object' ? (row as Record<string, unknown>) : {});
    if (item) items.push(item);
    else rejected += 1;
  }
  const unique = dedupe(items);

  // In replace mode the new list is what this import has stored so far.
  const count = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM medicines_stock WHERE pharmacy_id = ?1 AND (?2 = 'merge' OR import_id = ?3)",
  )
    .bind(session.pharmacyId, mode, importId)
    .first<{ total: number }>();
  const total = count?.total ?? 0;
  if (mode === 'merge' ? total >= MAX_ITEMS_PER_PHARMACY : total + unique.length > MAX_ITEMS_PER_PHARMACY) {
    throw new ApiError(409, `A stock list can hold at most ${MAX_ITEMS_PER_PHARMACY} medicines`);
  }

  const statements = unique.length
    ? [upsertStatement(env.DB, session.pharmacyId, unique, { importId, keepMissing: mode === 'merge' })]
    : [];
  let deleteIndex = -1;
  if (finalize) {
    if (mode === 'replace') {
      deleteIndex = statements.length;
      statements.push(
        env.DB.prepare(
          `DELETE FROM medicines_stock WHERE pharmacy_id = ?1 AND (import_id IS NULL OR import_id != ?2)
             AND EXISTS (SELECT 1 FROM medicines_stock WHERE pharmacy_id = ?1 AND import_id = ?2)`,
        ).bind(session.pharmacyId, importId),
      );
    }
    statements.push(touchStockDate(env.DB, session.pharmacyId));
  }
  const results = statements.length ? await env.DB.batch(statements) : [];

  return json({
    saved: unique.length,
    rejected,
    removed: deleteIndex >= 0 ? results[deleteIndex].meta.changes : 0,
  });
});
