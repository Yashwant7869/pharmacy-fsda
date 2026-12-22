import { json, readJson, route } from '@/lib/server/http';
import { destroySession, parsePortal } from '@/lib/server/session';

export const POST = route(async (request, { env }) => {
  const body = await readJson(request, 1_000);
  const setCookie = await destroySession(env, request, parsePortal(body.portal));
  return json({ ok: true }, 200, { 'Set-Cookie': setCookie });
});
