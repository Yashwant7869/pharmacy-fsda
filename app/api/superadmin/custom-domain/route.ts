/**
 * Superadmin: attach or remove a pharmacy's own domain. Optional: without one the
 * pharmacy keeps its subdomain (with APP_DOMAIN) or free /tenant/<name> address.
 */
import { configuredDomain, normalizeHost } from '@/lib/hosts';
import { ApiError, invalid, json, readJson, route } from '@/lib/server/http';
import { requireSuperadmin } from '@/lib/server/session';
import { customDomainProblem, normalizeDomain } from '@/lib/validation';

/** The platform domain, or null while the app runs on its free address. */
export const GET = route(async (request, { env }) => {
  await requireSuperadmin(env, request);
  return json({ app_domain: configuredDomain(env.APP_DOMAIN) || null });
});

export const POST = route(async (request, { env }) => {
  await requireSuperadmin(env, request);
  const appDomain = configuredDomain(env.APP_DOMAIN);
  const body = await readJson(request, 2_000);
  const id = Number(body.pharmacy_id);
  if (!Number.isInteger(id) || id <= 0) throw invalid({ pharmacy_id: 'Select a pharmacy' });
  const domain = normalizeDomain(body.custom_domain);
  const problem = customDomainProblem(domain, appDomain);
  if (problem) throw invalid({ custom_domain: problem });
  // Giving this address to a pharmacy would lock the super admin out of it.
  if (domain === normalizeHost(request.headers.get('host') ?? '')) {
    throw invalid({ custom_domain: 'This panel runs on that address. Choose another one' });
  }

  const other = await env.DB.prepare('SELECT name FROM pharmacies WHERE custom_domain = ? AND id != ?')
    .bind(domain, id)
    .first<{ name: string }>();
  if (other) throw invalid({ custom_domain: `This domain is already used by ${other.name}` });

  const result = await env.DB.prepare("UPDATE pharmacies SET custom_domain = ?, plan = 'dedicated' WHERE id = ?")
    .bind(domain, id)
    .run();
  if (!result.meta.changes) throw new ApiError(404, 'Pharmacy not found');
  return json({ custom_domain: domain });
});

export const DELETE = route(async (request, { env }) => {
  await requireSuperadmin(env, request);
  const body = await readJson(request, 1_000);
  const result = await env.DB.prepare("UPDATE pharmacies SET custom_domain = NULL, plan = 'subdomain' WHERE id = ?")
    .bind(Number(body.pharmacy_id) || 0)
    .run();
  if (!result.meta.changes) throw new ApiError(404, 'Pharmacy not found');
  return json({ ok: true });
});
