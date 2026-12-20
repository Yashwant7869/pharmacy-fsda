import { NextRequest } from 'next/server';
import { extractToken, verifyJWT } from '@/lib/auth';
import { jsonResponse, errorResponse, invalidateCache } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// GET - Get stock for a pharmacy (with pagination + search)
export async function GET(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const { searchParams } = new URL(request.url);
    const pharmacyId = searchParams.get('pharmacy_id');
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    if (!pharmacyId) {
      return errorResponse('pharmacy_id is required');
    }

    const db = env.DB;
    let query = 'SELECT * FROM medicines_stock WHERE pharmacy_id = ?';
    let countQuery = 'SELECT COUNT(*) as total FROM medicines_stock WHERE pharmacy_id = ?';
    const params: any[] = [parseInt(pharmacyId)];

    if (search) {
      query += ' AND (brand_name LIKE ? OR generic_name LIKE ? OR generic_salt LIKE ? OR manufacturer LIKE ?)';
      countQuery += ' AND (brand_name LIKE ? OR generic_name LIKE ? OR generic_salt LIKE ? OR manufacturer LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    // Get total count
    const countResult = await db.prepare(countQuery).bind(...params).first();
    const total = (countResult as any)?.total || 0;

    // Get paginated results
    query += ' ORDER BY brand_name ASC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const stock = await db.prepare(query).bind(...params).all();

    return jsonResponse({
      stock: stock.results,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get stock error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// POST - Add or update a single medicine
export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    const body = await request.json();
    const db = env.DB;

    const { brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc } = body;

    if (!brand_name || !manufacturer) {
      return errorResponse('Brand name and manufacturer are required');
    }

    // Check if medicine already exists
    const existing = await db
      .prepare('SELECT id FROM medicines_stock WHERE pharmacy_id = ? AND brand_name = ?')
      .bind(payload.pharmacyId, brand_name)
      .first();

    if (existing) {
      // Update existing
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
          generic_name || null,
          generic_salt || null,
          manufacturer,
          stock_status || 'In Stock',
          quantity ?? null,
          mrp ?? null,
          ptr ?? null,
          ptc ?? null,
          (existing as any).id
        )
        .run();
    } else {
      // Insert new
      await db
        .prepare(
          `INSERT INTO medicines_stock 
            (pharmacy_id, brand_name, generic_name, generic_salt, manufacturer, stock_status, quantity, mrp, ptr, ptc) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          payload.pharmacyId,
          brand_name,
          generic_name || null,
          generic_salt || null,
          manufacturer,
          stock_status || 'In Stock',
          quantity ?? 0,
          mrp ?? null,
          ptr ?? null,
          ptc ?? null
        )
        .run();
    }

    // Update last_stock_updated_at
    await db
      .prepare("UPDATE pharmacies SET last_stock_updated_at = datetime('now') WHERE id = ?")
      .bind(payload.pharmacyId)
      .run();

    // Invalidate cache
    await invalidateCache(env.EDGE_CACHE, payload.pharmacyId);

    return jsonResponse({ success: true });
  } catch (error) {
    console.error('Stock POST error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// PUT - Toggle stock status (quick toggle)
export async function PUT(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    const { medicine_id, stock_status } = await request.json();

    if (!medicine_id || !stock_status) {
      return errorResponse('medicine_id and stock_status are required');
    }

    await env.DB
      .prepare(
        `UPDATE medicines_stock SET stock_status = ?, updated_at = datetime('now') WHERE id = ? AND pharmacy_id = ?`
      )
      .bind(stock_status, medicine_id, payload.pharmacyId)
      .run();

    // Update last_stock_updated_at
    await env.DB
      .prepare("UPDATE pharmacies SET last_stock_updated_at = datetime('now') WHERE id = ?")
      .bind(payload.pharmacyId)
      .run();

    await invalidateCache(env.EDGE_CACHE, payload.pharmacyId);

    return jsonResponse({ success: true });
  } catch (error) {
    console.error('Stock PUT error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE - Remove a medicine
export async function DELETE(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    const { medicine_id } = await request.json();

    await env.DB
      .prepare('DELETE FROM medicines_stock WHERE id = ? AND pharmacy_id = ?')
      .bind(medicine_id, payload.pharmacyId)
      .run();

    await invalidateCache(env.EDGE_CACHE, payload.pharmacyId);

    return jsonResponse({ success: true });
  } catch (error) {
    return errorResponse('Internal server error', 500);
  }
}
