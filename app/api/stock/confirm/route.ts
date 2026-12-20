import { NextRequest } from 'next/server';
import { extractToken, verifyJWT } from '@/lib/auth';
import { jsonResponse, errorResponse, invalidateCache } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// POST - Confirm current stock (1-click no change, refreshes timestamp)
export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    const db = env.DB;

    // Just update the timestamp - no stock changes
    await db
      .prepare("UPDATE pharmacies SET last_stock_updated_at = datetime('now') WHERE id = ?")
      .bind(payload.pharmacyId)
      .run();

    // Invalidate cache
    await invalidateCache(env.EDGE_CACHE, payload.pharmacyId);

    return jsonResponse({
      success: true,
      message: 'Stock confirmed. Timestamp updated.',
      updated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Confirm stock error:', error);
    return errorResponse('Internal server error', 500);
  }
}
