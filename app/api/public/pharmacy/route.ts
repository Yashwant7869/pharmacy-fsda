/** Public compliance page data, looked up by subdomain or custom domain. */
import { ApiError, clientIp, json, rateLimit, route } from '@/lib/server/http';
import { findPublicPharmacy, publicUrl } from '@/lib/server/pharmacies';
import { listPublicStock } from '@/lib/server/stock';
import { cleanText, normalizeDomain } from '@/lib/validation';

const CACHE = { 'Cache-Control': 'public, max-age=60' };

export const GET = route(async (request, { env }) => {
  await rateLimit(env.PUBLIC_LIMITER, `public:${clientIp(request)}`);
  const params = new URL(request.url).searchParams;
  const subdomain = cleanText(params.get('subdomain')).toLowerCase().slice(0, 63);
  const domain = normalizeDomain(params.get('domain')).slice(0, 253);
  if (!subdomain && !domain) throw new ApiError(400, 'subdomain or domain is required');

  const pharmacy = await findPublicPharmacy(env.DB, subdomain ? { subdomain } : { domain });
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found', 'not_found');
  if (pharmacy.status !== 'active') return json({ paused: true, name: pharmacy.name }, 200, CACHE);

  const stock = await listPublicStock(env.DB, pharmacy.id, pharmacy.is_hospital === 1, '', 1);
  return json({ paused: false, pharmacy, publicUrl: publicUrl(env, pharmacy), ...stock }, 200, CACHE);
});
