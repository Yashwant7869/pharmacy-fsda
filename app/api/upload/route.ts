/** Pharmacist photo upload and serving. */
import { ApiError, json, route } from '@/lib/server/http';
import { requireOwner } from '@/lib/server/session';
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, UPLOAD_KEY, deleteUpload, uploadUrl } from '@/lib/server/uploads';

export const GET = route(async (request, { env }) => {
  const key = new URL(request.url).searchParams.get('path') ?? '';
  if (!UPLOAD_KEY.test(key)) throw new ApiError(404, 'Not found');
  const object = await env.BUCKET.get(key);
  if (!object) throw new ApiError(404, 'Not found');
  const type = object.httpMetadata?.contentType;
  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      'Content-Type': IMAGE_TYPES.some((t) => t.type === type) ? type! : 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

export const POST = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const tooLarge = new ApiError(413, 'Photo must be smaller than 2 MB');
  if (Number(request.headers.get('content-length') ?? 0) > MAX_UPLOAD_BYTES + 100_000) throw tooLarge;

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') throw new ApiError(400, 'Choose a photo to upload');
  if (file.size > MAX_UPLOAD_BYTES) throw tooLarge;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const image = IMAGE_TYPES.find((t) => t.matches(bytes));
  if (!image) throw new ApiError(415, 'Only JPEG, PNG or WebP photos are allowed');

  const key = `pharmacy-${session.pharmacyId}/photo-${crypto.randomUUID()}.${image.ext}`;
  await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: image.type } });
  const previous = await env.DB.prepare('SELECT pharmacist_photo_url AS url FROM pharmacies WHERE id = ?')
    .bind(session.pharmacyId)
    .first<{ url: string | null }>();
  await env.DB.prepare('UPDATE pharmacies SET pharmacist_photo_url = ? WHERE id = ?')
    .bind(uploadUrl(key), session.pharmacyId)
    .run();
  await deleteUpload(env, previous?.url, session.pharmacyId);
  return json({ url: uploadUrl(key) }, 201);
});

export const DELETE = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const previous = await env.DB.prepare('SELECT pharmacist_photo_url AS url FROM pharmacies WHERE id = ?')
    .bind(session.pharmacyId)
    .first<{ url: string | null }>();
  await env.DB.prepare('UPDATE pharmacies SET pharmacist_photo_url = NULL WHERE id = ?').bind(session.pharmacyId).run();
  await deleteUpload(env, previous?.url, session.pharmacyId);
  return json({ ok: true });
});
