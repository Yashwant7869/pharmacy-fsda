/** Superadmin: list pharmacies and onboard new ones with an owner login. */
import { ApiError, invalid, json, parsePage, readJson, route } from '@/lib/server/http';
import { generatePassword, hashPassword } from '@/lib/server/password';
import { insertStatement, publicUrl } from '@/lib/server/pharmacies';
import { requireSuperadmin } from '@/lib/server/session';
import { parseOwnerLogin, parsePharmacy, passwordProblem } from '@/lib/validation';
import type { AdminPharmacyRow } from '@/types';

const PAGE_SIZE = 20;

export const GET = route(async (request, { env }) => {
  await requireSuperadmin(env, request);
  const url = new URL(request.url);
  const search = (url.searchParams.get('search') ?? '').trim().slice(0, 100);
  const status = url.searchParams.get('status');
  const page = parsePage(url);

  const conditions: string[] = [];
  const params: string[] = [];
  if (search) {
    params.push(search);
    conditions.push(
      `(instr(lower(p.name), lower(?${params.length})) > 0 OR instr(p.subdomain, lower(?${params.length})) > 0
        OR instr(lower(p.drug_license_no), lower(?${params.length})) > 0
        OR instr(IFNULL(p.custom_domain, ''), lower(?${params.length})) > 0)`,
    );
  }
  if (status === 'active' || status === 'paused') {
    params.push(status);
    conditions.push(`p.status = ?${params.length}`);
  }
  if (url.searchParams.get('custom') === '1') conditions.push('p.custom_domain IS NOT NULL');
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows, count, stats] = await env.DB.batch([
    env.DB.prepare(
      `SELECT p.*, u.email AS owner_email, u.phone AS owner_phone
       FROM pharmacies p
       LEFT JOIN users u ON u.id = (SELECT MIN(id) FROM users WHERE pharmacy_id = p.id AND role = 'owner')
       ${where} ORDER BY p.created_at DESC, p.id DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    ).bind(...params),
    env.DB.prepare(`SELECT COUNT(*) AS total FROM pharmacies p ${where}`).bind(...params),
    env.DB.prepare(
      `SELECT COUNT(*) AS total,
         IFNULL(SUM(status = 'active'), 0) AS active,
         IFNULL(SUM(status = 'paused'), 0) AS paused,
         COUNT(custom_domain) AS domains,
         IFNULL(SUM(status = 'active' AND (last_stock_updated_at IS NULL OR
           date(last_stock_updated_at, '+330 minutes') <= date('now', '+330 minutes', '-7 days'))), 0) AS overdue
       FROM pharmacies`,
    ),
  ]);

  const total = (count.results[0] as { total: number }).total;
  return json({
    pharmacies: (rows.results as AdminPharmacyRow[]).map((p) => ({ ...p, public_url: publicUrl(env, p) })),
    pagination: { page, limit: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) },
    stats: stats.results[0],
  });
});

export const POST = route(async (request, { env }) => {
  await requireSuperadmin(env, request);
  const body = await readJson(request, 20_000);
  const { values, errors } = parsePharmacy(body, { superadmin: true });
  const { email, phone, errors: loginErrors } = parseOwnerLogin(body.owner_email, body.owner_phone);
  Object.assign(errors, loginErrors);

  const chosen = typeof body.owner_password === 'string' && body.owner_password ? body.owner_password : null;
  const problem = chosen ? passwordProblem(chosen) : null;
  if (problem) errors.owner_password = problem;
  if (Object.keys(errors).length > 0) throw invalid(errors);

  const taken = await env.DB.prepare(
    `SELECT EXISTS(SELECT 1 FROM pharmacies WHERE subdomain = ?1) AS subdomain,
            EXISTS(SELECT 1 FROM users WHERE email = ?2) AS email,
            EXISTS(SELECT 1 FROM users WHERE phone = ?3) AS phone`,
  )
    .bind(values.subdomain, email, phone)
    .first<{ subdomain: number; email: number; phone: number }>();
  if (taken?.subdomain) throw invalid({ subdomain: 'This subdomain is already taken' });
  if (taken?.email) throw invalid({ owner_email: 'This email already has an account' });
  if (taken?.phone) throw invalid({ owner_phone: 'This mobile number already has an account' });

  const password = chosen ?? generatePassword();
  try {
    await env.DB.batch([
      insertStatement(env.DB, values),
      env.DB.prepare(
        `INSERT INTO users (pharmacy_id, email, phone, password_hash, role, must_change_password)
         VALUES ((SELECT id FROM pharmacies WHERE subdomain = ?), ?, ?, ?, 'owner', 1)`,
      ).bind(values.subdomain, email, phone, await hashPassword(password)),
    ]);
  } catch (error) {
    if (String(error).includes('UNIQUE')) throw new ApiError(409, 'Subdomain, email or mobile number is already in use');
    throw error;
  }

  const pharmacy = await env.DB.prepare('SELECT * FROM pharmacies WHERE subdomain = ?')
    .bind(values.subdomain)
    .first<AdminPharmacyRow>();
  return json(
    { pharmacy, temporaryPassword: password, publicUrl: publicUrl(env, pharmacy!), login: email ?? phone },
    201,
  );
});
