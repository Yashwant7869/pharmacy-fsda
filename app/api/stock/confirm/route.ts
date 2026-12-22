import { ApiError, json, route } from '@/lib/server/http';
import { requireOwner } from '@/lib/server/session';
import { stockStats, touchStockDate } from '@/lib/server/stock';

/** "No change" confirmation: records that the current list is still accurate. */
export const POST = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const { total } = await stockStats(env.DB, session.pharmacyId);
  if (total === 0) throw new ApiError(409, 'Add your stock list before confirming it');
  await touchStockDate(env.DB, session.pharmacyId).run();
  return json({ ok: true });
});
