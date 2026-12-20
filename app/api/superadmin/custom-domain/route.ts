import { NextRequest } from 'next/server';
import { extractToken, verifyJWT } from '@/lib/auth';
import { jsonResponse, errorResponse } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// POST - Setup custom domain for a pharmacy (Cloudflare for SaaS)
export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || payload.role !== 'superadmin') {
      return errorResponse('Super admin access required', 403);
    }

    const { pharmacy_id, custom_domain } = await request.json();

    if (!pharmacy_id || !custom_domain) {
      return errorResponse('pharmacy_id and custom_domain are required');
    }

    const db = env.DB;

    // Check if custom domain already exists
    const existingDomain = await db
      .prepare('SELECT id, name FROM pharmacies WHERE custom_domain = ? AND id != ?')
      .bind(custom_domain.toLowerCase(), pharmacy_id)
      .first();

    if (existingDomain) {
      return errorResponse(`Custom domain already assigned to ${(existingDomain as any).name}`);
    }

    // Update pharmacy with custom domain
    await db
      .prepare("UPDATE pharmacies SET custom_domain = ?, plan = 'dedicated' WHERE id = ?")
      .bind(custom_domain.toLowerCase(), pharmacy_id)
      .run();

    // Return CNAME instructions for the client
    const cnameTarget = `cname.${env.APP_DOMAIN || 'yourdomain.com'}`;
    
    return jsonResponse({
      success: true,
      custom_domain: custom_domain.toLowerCase(),
      dns_instructions: {
        type: 'CNAME',
        name: custom_domain,
        value: cnameTarget,
        note: `Client ko ${custom_domain} ka CNAME record ${cnameTarget} par point karna hoga.`,
      },
      cloudflare_for_saas: {
        note: 'Cloudflare for SaaS mein ye domain custom hostname ke roop mein add karna hoga.',
        custom_hostname: custom_domain.toLowerCase(),
        ssl: 'Auto-provisioned by Cloudflare for SaaS (free)',
      },
    });
  } catch (error) {
    console.error('Custom domain setup error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// GET - Get custom domain status for a pharmacy
export async function GET(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || payload.role !== 'superadmin') {
      return errorResponse('Super admin access required', 403);
    }

    const { searchParams } = new URL(request.url);
    const pharmacy_id = searchParams.get('pharmacy_id');

    if (!pharmacy_id) {
      return errorResponse('pharmacy_id is required');
    }

    const pharmacy = await env.DB
      .prepare('SELECT name, custom_domain, plan FROM pharmacies WHERE id = ?')
      .bind(parseInt(pharmacy_id))
      .first();

    if (!pharmacy) {
      return errorResponse('Pharmacy not found', 404);
    }

    return jsonResponse({
      custom_domain: (pharmacy as any).custom_domain,
      plan: (pharmacy as any).plan,
      cname_target: `cname.${env.APP_DOMAIN || 'yourdomain.com'}`,
    });
  } catch (error) {
    return errorResponse('Internal server error', 500);
  }
}
