import { NextRequest } from 'next/server';
import { extractToken, verifyJWT } from '@/lib/auth';
import { jsonResponse, errorResponse, invalidateCache, checkRateLimit } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// POST - Bulk import stock data from Excel
export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    // Rate limit bulk imports
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rateLimited = await checkRateLimit(env.EDGE_CACHE, `bulk:${ip}`, 10, 60);
    if (!rateLimited) {
      return errorResponse('Too many bulk imports. Try again after 1 minute.', 429);
    }

    const { medicines, mode } = await request.json();
    // mode: 'replace' = clear all and insert, 'merge' = upsert by brand_name

    if (!medicines || !Array.isArray(medicines) || medicines.length === 0) {
      return errorResponse('medicines array is required and must not be empty');
    }

    if (medicines.length > 10000) {
      return errorResponse('Maximum 10,000 medicines per import');
    }

    const db = env.DB;

    if (mode === 'replace') {
      // Delete all existing stock for this pharmacy
      await db
        .prepare('DELETE FROM medicines_stock WHERE pharmacy_id = ?')
        .bind(payload.pharmacyId)
        .run();
    }

    // Insert/Update medicines in batches of 50
    const batchSize = 50;
    let inserted = 0;
    let updated = 0;

    for (let i = 0; i < medicines.length; i += batchSize) {
      const batch = medicines.slice(i, i + batchSize);
      
      for (const med of batch) {
        if (!med.brand_name || !med.manufacturer) continue;

        if (mode === 'merge') {
          // Check if exists
          const existing = await db
            .prepare('SELECT id FROM medicines_stock WHERE pharmacy_id = ? AND brand_name = ?')
            .bind(payload.pharmacyId, med.brand_name)
            .first();

          if (existing) {
            await db
              .prepare(
                `UPDATE medicines_stock SET 
                  generic_name = COALESCE(?, generic_name),
                  generic_salt = COALESCE(?, generic_salt),
                  manufacturer = ?,
                  stock_status = ?,
                  quantity = COALESCE(?, quantity),
                  mrp = COALESCE(?, mrp),
                  ptr = COALESCE(?, ptr),
                  ptc = COALESCE(?, ptc),
                  updated_at = datetime('now')
                WHERE id = ?`
              )
              .bind(
                med.generic_name || null,
                med.generic_salt || null,
                med.manufacturer,
                med.stock_status || 'In Stock',
                med.quantity ?? null,
                med.mrp ?? null,
                med.ptr ?? null,
                med.ptc ?? null,
                (existing as any).id
              )
              .run();
            updated++;
          } else {
            await db
              .prepare(
                `INSERT INTO medicines_stock 
                  (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
              .bind(
                payload.pharmacyId,
                med.brand_name,
                med.generic_name || null,
                med.generic_salt || null,
                med.manufacturer,
                med.stock_status || 'In Stock',
                med.quantity ?? 0,
                med.mrp ?? null,
                med.ptr ?? null,
                med.ptc ?? null
              )
              .run();
            inserted++;
          }
        } else {
          // replace mode - just insert
          await db
            .prepare(
              `INSERT INTO medicines_stock 
                (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              payload.pharmacyId,
              med.brand_name,
              med.generic_name || null,
              med.generic_salt || null,
              med.manufacturer,
              med.stock_status || 'In Stock',
              med.quantity ?? 0,
              med.mrp ?? null,
              med.ptr ?? null,
              med.ptc ?? null
            )
            .run();
          inserted++;
        }
      }
    }

    // Update last_stock_updated_at
    await db
      .prepare("UPDATE pharmacies SET last_stock_updated_at = datetime('now') WHERE id = ?")
      .bind(payload.pharmacyId)
      .run();

    // Invalidate cache
    await invalidateCache(env.EDGE_CACHE, payload.pharmacyId);

    return jsonResponse({
      success: true,
      stats: { inserted, updated, total: medicines.length },
    });
  } catch (error) {
    console.error('Bulk import error:', error);
    return errorResponse('Internal server error', 500);
  }
}
