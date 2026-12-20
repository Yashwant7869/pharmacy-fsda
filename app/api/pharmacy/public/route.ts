import { NextRequest } from 'next/server';
import { jsonResponse, errorResponse, getCached, setCached } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// GET - Public pharmacy details (no auth required)
export async function GET(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const subdomain = searchParams.get('subdomain');
    const host = searchParams.get('host');

    if (!id && !subdomain && !host) {
      return errorResponse('id, subdomain, or host is required');
    }

    const db = env.DB;
    let pharmacy;

    // Try cache first for subdomain/host lookups
    if (subdomain) {
      const cached = await getCached(env.EDGE_CACHE, `pharmacy:subdomain:${subdomain}`);
      if (cached) return jsonResponse({ pharmacy: cached });
    }

    if (id) {
      pharmacy = await db
        .prepare('SELECT * FROM pharmacies WHERE id = ?')
        .bind(parseInt(id))
        .first();
    } else if (subdomain) {
      pharmacy = await db
        .prepare('SELECT * FROM pharmacies WHERE subdomain = ?')
        .bind(subdomain)
        .first();
    } else if (host) {
      const cached = await getCached(env.EDGE_CACHE, `pharmacy:host:${host}`);
      if (cached) return jsonResponse({ pharmacy: cached });

      pharmacy = await db
        .prepare('SELECT * FROM pharmacies WHERE custom_domain = ?')
        .bind(host)
        .first();

      if (pharmacy) {
        // Cache for 24 hours
        await setCached(env.EDGE_CACHE, `pharmacy:host:${host}`, pharmacy, 86400);
      }
    }

    if (!pharmacy) {
      return errorResponse('Pharmacy not found', 404);
    }

    // Cache subdomain lookups
    if (subdomain) {
      await setCached(env.EDGE_CACHE, `pharmacy:subdomain:${subdomain}`, pharmacy, 86400);
    }

    return jsonResponse({ pharmacy });
  } catch (error) {
    console.error('Public pharmacy error:', error);
    return errorResponse('Internal server error', 500);
  }
}
