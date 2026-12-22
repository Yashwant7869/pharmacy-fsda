/** Public stock search and pagination. Never exposes quantities; prices only for hospitals. */
import { ApiError, clientIp, json, parseId, parsePage, rateLimit, route } from '@/lib/server/http';
import { listPublicStock } from '@/lib/server/stock';

export const GET = route(async (request, { env }) => {
  await rateLimit(env.PUBLIC_LIMITER, `public:${clientIp(request)}`);
  const url = new URL(request.url);
  const id = parseId(url.searchParams.get('id') ?? '');
  const pharmacy = await env.DB.prepare('SELECT status, is_hospital FROM pharmacies WHERE id = ?')
    .bind(id)
    .first<{ status: string; is_hospital: number }>();
  if (!pharmacy || pharmacy.status !== 'active') throw new ApiError(404, 'Pharmacy not found');

  const stock = await listPublicStock(env.DB, id, pharmacy.is_hospital === 1, url.searchParams.get('search') ?? '', parsePage(url));
  return json(stock, 200, { 'Cache-Control': 'public, max-age=60' });
});
