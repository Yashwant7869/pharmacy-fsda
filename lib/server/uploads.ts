/** Pharmacist photos in R2, served from /api/upload?path=<key>. */

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

/** Also matches keys written by the first version (pharmacy-<id>/logo-<timestamp>.<ext>). */
export const UPLOAD_KEY = /^pharmacy-\d+\/(?:photo|logo)-[A-Za-z0-9-]{1,64}\.[A-Za-z0-9]{1,5}$/;

const ascii = (bytes: Uint8Array, start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));

export const IMAGE_TYPES = [
  { ext: 'jpg', type: 'image/jpeg', matches: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', type: 'image/png', matches: (b: Uint8Array) => b[0] === 0x89 && ascii(b, 1, 4) === 'PNG' },
  { ext: 'webp', type: 'image/webp', matches: (b: Uint8Array) => ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP' },
];

export function uploadUrl(key: string): string {
  return `/api/upload?path=${encodeURIComponent(key)}`;
}

/** Deletes a previously stored photo if it belongs to this pharmacy. */
export async function deleteUpload(env: CloudflareEnv, url: string | null | undefined, pharmacyId: number) {
  if (!url?.startsWith('/api/upload?')) return;
  const key = new URLSearchParams(url.slice(url.indexOf('?'))).get('path') ?? '';
  if (UPLOAD_KEY.test(key) && key.startsWith(`pharmacy-${pharmacyId}/`)) await env.BUCKET.delete(key);
}

export async function deleteAllUploads(env: CloudflareEnv, pharmacyId: number) {
  const { objects } = await env.BUCKET.list({ prefix: `pharmacy-${pharmacyId}/` });
  if (objects.length > 0) await env.BUCKET.delete(objects.map((object) => object.key));
}
