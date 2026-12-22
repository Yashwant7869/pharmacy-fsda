import { NextRequest } from 'next/server';
import { signJWT, verifyPassword, extractToken } from '@/lib/auth';
import { jsonResponse, errorResponse, checkRateLimit } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv | undefined;
  if (!env || !env.DB || !env.EDGE_CACHE || !env.JWT_SECRET) {
    return errorResponse(
      'Cloudflare bindings are unavailable. Run with Wrangler Pages or deploy to Cloudflare.',
      503
    );
  }
  
  try {
    // Rate limiting
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rateLimited = await checkRateLimit(env.EDGE_CACHE, `login:${ip}`, 5, 60);
    if (!rateLimited) {
      return errorResponse('Too many login attempts. Try again after 1 minute.', 429);
    }

    const { email, phone, password } = await request.json();

    if (!password || (!email && !phone)) {
      return errorResponse('Email/phone and password are required');
    }

    const db = env.DB;

    // Find user by email or phone
    let user;
    if (email) {
      user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    } else {
      user = await db.prepare('SELECT * FROM users WHERE phone = ?').bind(phone).first();
    }

    if (!user) {
      return errorResponse('Invalid credentials', 401);
    }

    // Verify password
    const validPassword = await verifyPassword(password, (user as any).password_hash);
    if (!validPassword) {
      return errorResponse('Invalid credentials', 401);
    }

    // Generate JWT
    const token = await signJWT(
      {
        userId: (user as any).id,
        pharmacyId: (user as any).pharmacy_id,
        role: (user as any).role,
        email: (user as any).email,
        phone: (user as any).phone,
      },
      env.JWT_SECRET
    );

    // Get pharmacy info if owner
    let pharmacy = null;
    if ((user as any).pharmacy_id) {
      pharmacy = await db
        .prepare('SELECT * FROM pharmacies WHERE id = ?')
        .bind((user as any).pharmacy_id)
        .first();
    }

    return jsonResponse({
      token,
      user: {
        id: (user as any).id,
        email: (user as any).email,
        phone: (user as any).phone,
        role: (user as any).role,
        pharmacy_id: (user as any).pharmacy_id,
      },
      pharmacy,
    });
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function GET(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv | undefined;
  if (!env || !env.DB || !env.JWT_SECRET) {
    return errorResponse(
      'Cloudflare bindings are unavailable. Run with Wrangler Pages or deploy to Cloudflare.',
      503
    );
  }
  
  try {
    const token = extractToken(request);
    if (!token) {
      return errorResponse('Not authenticated', 401);
    }

    const { verifyJWT } = await import('@/lib/auth');
    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload) {
      return errorResponse('Invalid or expired token', 401);
    }

    // Get fresh user data
    const user = await env.DB
      .prepare('SELECT id, email, phone, role, pharmacy_id FROM users WHERE id = ?')
      .bind(payload.userId)
      .first();

    if (!user) {
      return errorResponse('User not found', 404);
    }

    return jsonResponse({ user });
  } catch (error) {
    return errorResponse('Internal server error', 500);
  }
}
