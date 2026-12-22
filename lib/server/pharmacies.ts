/** Pharmacy queries. */
import { configuredDomain } from '@/lib/hosts';
import type { PharmacyValues } from '@/lib/validation';
import type { Pharmacy, PublicPharmacy } from '@/types';
import type { D1Database } from '@cloudflare/workers-types';

const PUBLIC_COLUMNS = [
  'id', 'name', 'subdomain', 'custom_domain', 'drug_license_no', 'license_forms', 'license_issue_date',
  'license_expiry_date', 'license_holder_name', 'proprietor_name', 'proprietor_designation', 'address',
  'licensed_premises_type', 'pharmacist_name', 'pharmacist_qualification', 'pharmacist_reg_no',
  'pharmacist_council', 'pharmacist_photo_url', 'pharmacist_duty_start', 'pharmacist_duty_end',
  'pharmacist_duty_days', 'is_hospital', 'last_stock_updated_at', 'status',
].join(', ');

export function findPublicPharmacy(
  db: D1Database,
  by: { id: number } | { subdomain: string } | { domain: string },
): Promise<PublicPharmacy | null> {
  const [column, value] =
    'id' in by ? ['id', by.id] : 'subdomain' in by ? ['subdomain', by.subdomain.toLowerCase()] : ['custom_domain', by.domain.toLowerCase()];
  return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM pharmacies WHERE ${column} = ?`).bind(value).first<PublicPharmacy>();
}

export function getPharmacy(db: D1Database, id: number): Promise<Pharmacy | null> {
  return db.prepare('SELECT * FROM pharmacies WHERE id = ?').bind(id).first<Pharmacy>();
}

/** Column names come from the validator's fixed set, never from user input. */
export function updateStatement(db: D1Database, id: number, values: PharmacyValues) {
  const columns = Object.keys(values);
  return db
    .prepare(`UPDATE pharmacies SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .bind(...columns.map((c) => values[c as keyof PharmacyValues] ?? null), id);
}

export function insertStatement(db: D1Database, values: PharmacyValues) {
  const columns = Object.keys(values);
  return db
    .prepare(`INSERT INTO pharmacies (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
    .bind(...columns.map((c) => values[c as keyof PharmacyValues] ?? null));
}

/** The pharmacy's address on a real domain, or null when it uses the free one (see pageUrl in lib/client/api.ts). */
export function publicUrl(env: CloudflareEnv, pharmacy: { subdomain: string; custom_domain: string | null }): string | null {
  if (pharmacy.custom_domain) return `https://${pharmacy.custom_domain}`;
  const domain = configuredDomain(env.APP_DOMAIN);
  return domain ? `https://${pharmacy.subdomain}.${domain}` : null;
}
