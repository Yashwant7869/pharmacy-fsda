/** Stock queries. Bulk writes pass rows as one JSON parameter to stay within D1 limits. */
import { stockKey } from '@/lib/validation';
import type { MedicineStock, Pagination, PublicStockItem, StockInput } from '@/types';
import type { D1Database } from '@cloudflare/workers-types';

export const PAGE_SIZE = 50;
export const MAX_ITEMS_PER_PHARMACY = 20_000;

async function page<T>(
  db: D1Database,
  columns: string,
  pharmacyId: number,
  search: string,
  pageNumber: number,
): Promise<{ stock: T[]; pagination: Pagination }> {
  const query = search.trim().slice(0, 100);
  // instr() instead of LIKE: no wildcard escaping and no D1 pattern-length limit.
  const where = query
    ? `pharmacy_id = ?1 AND (instr(lower(brand_name), lower(?2)) > 0 OR instr(lower(IFNULL(generic_name, '')), lower(?2)) > 0
        OR instr(lower(IFNULL(generic_salt, '')), lower(?2)) > 0 OR instr(lower(manufacturer), lower(?2)) > 0)`
    : 'pharmacy_id = ?1';
  const params = query ? [pharmacyId, query] : [pharmacyId];
  const [count, rows] = await db.batch<T>([
    db.prepare(`SELECT COUNT(*) AS total FROM medicines_stock WHERE ${where}`).bind(...params),
    db
      .prepare(
        `SELECT ${columns} FROM medicines_stock WHERE ${where}
         ORDER BY brand_name COLLATE NOCASE, manufacturer LIMIT ${PAGE_SIZE} OFFSET ${(pageNumber - 1) * PAGE_SIZE}`,
      )
      .bind(...params),
  ]);
  const total = (count.results[0] as { total: number }).total;
  return {
    stock: rows.results,
    pagination: { page: pageNumber, limit: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) },
  };
}

export function listOwnerStock(db: D1Database, pharmacyId: number, search: string, pageNumber: number) {
  const columns = 'id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc, updated_at';
  return page<MedicineStock>(db, columns, pharmacyId, search, pageNumber);
}

export function listPublicStock(db: D1Database, pharmacyId: number, isHospital: boolean, search: string, pageNumber: number) {
  const columns = isHospital
    ? 'id, brand_name, generic_name, generic_salt, manufacturer, stock_status, mrp, ptr, ptc'
    : 'id, brand_name, manufacturer, stock_status';
  return page<PublicStockItem>(db, columns, pharmacyId, search, pageNumber);
}

export async function stockStats(db: D1Database, pharmacyId: number) {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS total, IFNULL(SUM(stock_status = 'In Stock'), 0) AS inStock
       FROM medicines_stock WHERE pharmacy_id = ?`,
    )
    .bind(pharmacyId)
    .first<{ total: number; inStock: number }>();
  const total = row?.total ?? 0;
  const inStock = row?.inStock ?? 0;
  return { total, inStock, outOfStock: total - inStock };
}

export function touchStockDate(db: D1Database, pharmacyId: number) {
  return db.prepare("UPDATE pharmacies SET last_stock_updated_at = datetime('now') WHERE id = ?").bind(pharmacyId);
}

/** Later duplicates within one request replace earlier ones. */
export function dedupe(items: StockInput[]): StockInput[] {
  return [...new Map(items.map((item) => [stockKey(item), item])).values()];
}

/**
 * Inserts or updates rows matched on brand + manufacturer (case-insensitive).
 * `keepMissing` leaves existing values in place where the new row has none.
 */
export function upsertStatement(
  db: D1Database,
  pharmacyId: number,
  items: StockInput[],
  { importId = null, keepMissing }: { importId?: string | null; keepMissing: boolean },
) {
  const keep = (column: string) =>
    keepMissing ? `${column} = COALESCE(excluded.${column}, medicines_stock.${column})` : `${column} = excluded.${column}`;
  const fields = ['brand_name', 'generic_name', 'generic_salt', 'manufacturer', 'stock_status', 'quantity', 'mrp', 'ptr', 'ptc'];
  return db
    .prepare(
      `INSERT INTO medicines_stock (pharmacy_id, ${fields.join(', ')}, import_id, updated_at)
       SELECT ?1, ${fields.map((f) => `json_extract(j.value, '$.${f}')`).join(', ')}, ?2, datetime('now')
       FROM json_each(?3) AS j WHERE true
       ON CONFLICT (pharmacy_id, lower(brand_name), lower(manufacturer)) DO UPDATE SET
         brand_name = excluded.brand_name, manufacturer = excluded.manufacturer, stock_status = excluded.stock_status,
         ${['generic_name', 'generic_salt', 'quantity', 'mrp', 'ptr', 'ptc'].map(keep).join(', ')},
         import_id = excluded.import_id, updated_at = excluded.updated_at`,
    )
    .bind(pharmacyId, importId, JSON.stringify(items));
}
