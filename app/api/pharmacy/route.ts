import { NextRequest } from 'next/server';
import { extractToken, verifyJWT } from '@/lib/auth';
import { jsonResponse, errorResponse, invalidateCache } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// GET - Get pharmacy details (for admin)
export async function GET(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    const db = env.DB;
    const pharmacy = await db
      .prepare('SELECT * FROM pharmacies WHERE id = ?')
      .bind(payload.pharmacyId)
      .first();

    if (!pharmacy) {
      return errorResponse('Pharmacy not found', 404);
    }

    return jsonResponse({ pharmacy });
  } catch (error) {
    console.error('Get pharmacy error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// PUT - Update pharmacy details
export async function PUT(request: NextRequest) {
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

    // Allowed fields for pharmacy owner to update (Compliance #2 & #3 fields)
    const allowedFields = [
      'name', 'address', 
      // Compliance #2: Licence details
      'drug_license_no', 'license_form_type', 'license_issue_date', 'license_expiry_date',
      'license_holder_name', 'proprietor_name', 'proprietor_designation', 'licensed_premises_type',
      // Compliance #3: Pharmacist credentials
      'pharmacist_name', 'pharmacist_qualification', 'pharmacist_reg_no', 'pharmacist_council',
      'pharmacist_photo_url', 'pharmacist_duty_start', 'pharmacist_duty_end', 'pharmacist_duty_days',
      // Other
      'logo_url', 'import_preset'
    ];

    const updates: string[] = [];
    const values: any[] = [];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(body[field]);
      }
    }

    if (updates.length === 0) {
      return errorResponse('No valid fields to update');
    }

    values.push(payload.pharmacyId);
    await db
      .prepare(`UPDATE pharmacies SET ${updates.join(', ')} WHERE id = ?`)
      .bind(...values)
      .run();

    // Invalidate cache
    await invalidateCache(env.EDGE_CACHE, payload.pharmacyId);

    const updatedPharmacy = await db
      .prepare('SELECT * FROM pharmacies WHERE id = ?')
      .bind(payload.pharmacyId)
      .first();

    return jsonResponse({ pharmacy: updatedPharmacy });
  } catch (error) {
    console.error('Update pharmacy error:', error);
    return errorResponse('Internal server error', 500);
  }
}
