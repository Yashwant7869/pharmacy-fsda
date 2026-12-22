import { json, route } from '@/lib/server/http';
import { parsePortal, requireSession } from '@/lib/server/session';

export const GET = route(async (request, { env }) => {
  const portal = parsePortal(new URL(request.url).searchParams.get('portal'));
  const { id, email, phone, role, mustChangePassword } = await requireSession(env, request, portal, {
    allowPasswordChange: true,
  });
  return json({ user: { id, email, phone, role, mustChangePassword } });
});
