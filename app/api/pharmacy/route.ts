/** The signed-in owner's pharmacy. */
import { ApiError, invalid, json, readJson, route } from '@/lib/server/http';
import { getPharmacy, publicUrl, updateStatement } from '@/lib/server/pharmacies';
import { requireOwner } from '@/lib/server/session';
import { stockStats } from '@/lib/server/stock';
import { parsePharmacy } from '@/lib/validation';

export const GET = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const [pharmacy, stats] = await Promise.all([
    getPharmacy(env.DB, session.pharmacyId),
    stockStats(env.DB, session.pharmacyId),
  ]);
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  const { id, email, phone, role, mustChangePassword } = session;
  return json({
    user: { id, email, phone, role, mustChangePassword },
    pharmacy,
    publicUrl: publicUrl(env, pharmacy),
    stats,
  });
});

export const PUT = route(async (request, { env }) => {
  const session = await requireOwner(env, request);
  const { values, errors } = parsePharmacy(await readJson(request, 20_000), { partial: true });
  if (Object.keys(errors).length > 0) throw invalid(errors);
  if (Object.keys(values).length === 0) throw new ApiError(400, 'Nothing to update');
  await updateStatement(env.DB, session.pharmacyId, values).run();
  return json({ pharmacy: await getPharmacy(env.DB, session.pharmacyId) });
});
