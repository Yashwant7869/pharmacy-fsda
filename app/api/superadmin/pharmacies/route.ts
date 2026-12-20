import { NextRequest } from 'next/server';
import { extractToken, verifyJWT, hashPassword } from '@/lib/auth';
import { jsonResponse, errorResponse } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// GET - List all pharmacies (with pagination + search)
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
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    const db = env.DB;
    let query = 'SELECT p.*, COUNT(u.id) as user_count FROM pharmacies p LEFT JOIN users u ON u.pharmacy_id = p.id WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) as total FROM pharmacies WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (p.name LIKE ? OR p.subdomain LIKE ? OR p.drug_license_no LIKE ?)';
      countQuery += ' AND (name LIKE ? OR subdomain LIKE ? OR drug_license_no LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    if (status) {
      query += ' AND p.status = ?';
      countQuery += ' AND status = ?';
      params.push(status);
    }

    query += ' GROUP BY p.id ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const pharmacies = await db.prepare(query).bind(...params).all();
    
    // Get total (rebuild params without limit/offset)
    const countParams = params.slice(0, -2);
    const totalResult = await db.prepare(countQuery).bind(...countParams).first();

    return jsonResponse({
      pharmacies: pharmacies.results,
      pagination: {
        page,
        limit,
        total: (totalResult as any)?.total || 0,
        totalPages: Math.ceil((totalResult as any)?.total / limit) || 0,
      },
    });
  } catch (error) {
    console.error('List pharmacies error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// POST - Create new pharmacy (onboard)
export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || payload.role !== 'superadmin') {
      return errorResponse('Super admin access required', 403);
    }

    const body = await request.json();
    const db = env.DB;

    // Validate required fields (Compliance #2 & #3)
    const required = [
      'name', 'subdomain', 
      'drug_license_no', 'license_form_type',
      'license_holder_name', 'address', 
      'pharmacist_name', 'pharmacist_qualification', 'pharmacist_reg_no', 'pharmacist_council'
    ];
    for (const field of required) {
      if (!body[field]) {
        return errorResponse(`${field} is required`);
      }
    }

    // Check subdomain uniqueness
    const existingSubdomain = await db
      .prepare('SELECT id FROM pharmacies WHERE subdomain = ?')
      .bind(body.subdomain.toLowerCase())
      .first();

    if (existingSubdomain) {
      return errorResponse('Subdomain already taken');
    }

    // Create pharmacy (Compliance #2 & #3 fields)
    const result = await db
      .prepare(
        `INSERT INTO pharmacies 
          (name, subdomain, drug_license_no, license_form_type, license_issue_date, license_expiry_date,
           license_holder_name, proprietor_name, proprietor_designation, address, licensed_premises_type,
           pharmacist_name, pharmacist_qualification, pharmacist_reg_no, pharmacist_council,
           pharmacist_duty_start, pharmacist_duty_end, pharmacist_duty_days,
           is_hospital, plan) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        body.name,
        body.subdomain.toLowerCase(),
        body.drug_license_no,
        body.license_form_type || '21',
        body.license_issue_date || null,
        body.license_expiry_date || null,
        body.license_holder_name,
        body.proprietor_name || null,
        body.proprietor_designation || 'Proprietor',
        body.address,
        body.licensed_premises_type || (body.is_hospital ? 'Hospital' : 'Retail'),
        body.pharmacist_name,
        body.pharmacist_qualification || null,
        body.pharmacist_reg_no,
        body.pharmacist_council || 'UPPC',
        body.pharmacist_duty_start || '09:00',
        body.pharmacist_duty_end || '21:00',
        body.pharmacist_duty_days || 'Mon-Sat',
        body.is_hospital ? 1 : 0,
        body.plan || 'subdomain'
      )
      .run();

    const pharmacyId = result.meta.last_row_id;

    // Create owner user account
    if (body.owner_email || body.owner_phone) {
      const password_hash = await hashPassword(body.owner_password || 'Pharma@123');
      await db
        .prepare(
          'INSERT INTO users (pharmacy_id, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
        )
        .bind(
          Number(pharmacyId),
          body.owner_email || null,
          body.owner_phone || null,
          password_hash,
          'owner'
        )
        .run();
    }

    const pharmacy = await db
      .prepare('SELECT * FROM pharmacies WHERE id = ?')
      .bind(Number(pharmacyId))
      .first();

    return jsonResponse({ pharmacy, pharmacyId }, 201);
  } catch (error) {
    console.error('Create pharmacy error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// PUT - Update pharmacy status/plan (superadmin)
export async function PUT(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || payload.role !== 'superadmin') {
      return errorResponse('Super admin access required', 403);
    }

    const { pharmacy_id, status, plan, custom_domain } = await request.json();

    if (!pharmacy_id) {
      return errorResponse('pharmacy_id is required');
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (status) {
      updates.push('status = ?');
      values.push(status);
    }
    if (plan) {
      updates.push('plan = ?');
      values.push(plan);
    }
    if (custom_domain !== undefined) {
      updates.push('custom_domain = ?');
      values.push(custom_domain || null);
    }

    if (updates.length === 0) {
      return errorResponse('No fields to update');
    }

    values.push(pharmacy_id);
    await env.DB
      .prepare(`UPDATE pharmacies SET ${updates.join(', ')} WHERE id = ?`)
      .bind(...values)
      .run();

    const updated = await env.DB
      .prepare('SELECT * FROM pharmacies WHERE id = ?')
      .bind(pharmacy_id)
      .first();

    return jsonResponse({ pharmacy: updated });
  } catch (error) {
    return errorResponse('Internal server error', 500);
  }
}
