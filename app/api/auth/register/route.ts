import { NextRequest } from 'next/server';
import { signJWT, hashPassword } from '@/lib/auth';
import { jsonResponse, errorResponse } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const { email, phone, password, pharmacy_id } = await request.json();

    if (!password || (!email && !phone)) {
      return errorResponse('Email/phone and password are required');
    }

    if (password.length < 6) {
      return errorResponse('Password must be at least 6 characters');
    }

    const db = env.DB;

    // Check if user already exists
    let existingUser = null;
    if (email) {
      existingUser = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    }
    if (!existingUser && phone) {
      existingUser = await db.prepare('SELECT id FROM users WHERE phone = ?').bind(phone).first();
    }

    if (existingUser) {
      return errorResponse('User already exists with this email/phone');
    }

    // Hash password and create user
    const password_hash = await hashPassword(password);

    const result = await db
      .prepare(
        'INSERT INTO users (pharmacy_id, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(pharmacy_id || null, email || null, phone || null, password_hash, 'owner')
      .run();

    const userId = result.meta.last_row_id;

    // Generate JWT
    const token = await signJWT(
      {
        userId: Number(userId),
        pharmacyId: pharmacy_id || null,
        role: 'owner',
        email,
        phone,
      },
      env.JWT_SECRET
    );

    return jsonResponse(
      {
        token,
        user: {
          id: userId,
          email,
          phone,
          role: 'owner',
          pharmacy_id,
        },
      },
      201
    );
  } catch (error) {
    console.error('Register error:', error);
    return errorResponse('Internal server error', 500);
  }
}
