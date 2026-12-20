import { NextRequest } from 'next/server';
import { extractToken, verifyJWT } from '@/lib/auth';
import { jsonResponse, errorResponse } from '@/lib/utils';
import { CloudflareEnv } from '@/cloudflare-types';

export const runtime = 'edge';

// POST - Upload image to R2 (pharmacist photo or logo)
export async function POST(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const token = extractToken(request);
    if (!token) return errorResponse('Not authenticated', 401);

    const payload = await verifyJWT(token, env.JWT_SECRET);
    if (!payload || !payload.pharmacyId) {
      return errorResponse('Unauthorized', 403);
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as string; // 'photo' or 'logo'

    if (!file) {
      return errorResponse('No file provided');
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return errorResponse('Only JPEG, PNG, or WebP images are allowed');
    }

    // Validate file size (max 2MB - client should compress before upload)
    if (file.size > 2 * 1024 * 1024) {
      return errorResponse('File size must be under 2MB');
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'webp';
    const filename = `pharmacy-${payload.pharmacyId}/${type}-${Date.now()}.${ext}`;

    // Upload to R2
    const bucket = env.BUCKET;
    await bucket.put(filename, file.stream(), {
      httpMetadata: {
        contentType: file.type,
      },
    });

    // The public URL will be constructed from R2 custom domain or via proxy
    const imageUrl = `/api/upload/serve?path=${encodeURIComponent(filename)}`;

    // Update pharmacy record
    const field = type === 'logo' ? 'logo_url' : 'pharmacist_photo_url';
    await env.DB
      .prepare(`UPDATE pharmacies SET ${field} = ? WHERE id = ?`)
      .bind(imageUrl, payload.pharmacyId)
      .run();

    return jsonResponse({
      success: true,
      url: imageUrl,
      filename,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return errorResponse('Internal server error', 500);
  }
}

// GET - Serve image from R2
export async function GET(request: NextRequest) {
  const env = (request as any).__cloudflare__?.env as CloudflareEnv;
  
  try {
    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path');

    if (!path) {
      return errorResponse('path is required', 400);
    }

    // Security: prevent path traversal
    if (path.includes('..') || !path.startsWith('pharmacy-')) {
      return errorResponse('Invalid path', 403);
    }

    const bucket = env.BUCKET;
    const object = await bucket.get(path);

    if (!object) {
      return errorResponse('File not found', 404);
    }

    const headers = new Headers();
    headers.set('Content-Type', object.httpMetadata?.contentType || 'image/webp');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    return new Response(object.body, { headers });
  } catch (error) {
    return errorResponse('Internal server error', 500);
  }
}
