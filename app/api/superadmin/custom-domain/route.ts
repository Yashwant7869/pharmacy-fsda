/** Superadmin: attach or remove a pharmacy's own domain (Cloudflare for SaaS). */
import { configuredDomain } from '@/lib/hosts';
import { ApiError, invalid, json, readJson, route } from '@/lib/server/http';
import { requireSuperadmin } from '@/lib/server/session';
import { customDomainProblem, normalizeDomain } from '@/lib/validation';

export const POST = route(async (request, { env }) => {
  await requireSuperadmin(env, request);
  const appDomain = configuredDomain(env.APP_DOMAIN);
  if (!appDomain) throw new ApiError(409, 'Set APP_DOMAIN before adding custom domains (see the README)');

  const body = await readJson(request, 2_000);
  const id = Number(body.pharmacy_id);
  if (!Number.isInteger(id) || id <= 0) throw invalid({ pharmacy_id: 'Select a pharmacy' });
  const domain = normalizeDomain(body.custom_domain);
  const problem = customDomainProblem(domain, appDomain);
  if (problem) throw invalid({ custom_domain: problem });

  const other = await env.DB.prepare('SELECT name FROM pharmacies WHERE custom_domain = ? AND id != ?')
    .bind(domain, id)
    .first<{ name: string }>();
  if (other) throw invalid({ custom_domain: `This domain is already used by ${other.name}` });

  const result = await env.DB.prepare("UPDATE pharmacies SET custom_domain = ?, plan = 'dedicated' WHERE id = ?")
    .bind(domain, id)
    .run();
  if (!result.meta.changes) throw new ApiError(404, 'Pharmacy not found');
  return json({ custom_domain: domain, cname_target: `cname.${appDomain}` });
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
