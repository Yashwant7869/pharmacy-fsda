/** Input rules shared by the API (authoritative) and the forms. */
import { isDateOnly } from '@/lib/dates';
import type { Pharmacy, StockInput, StockStatus } from '@/types';

export const LICENSE_FORMS = ['20', '21', '20A', '21A', '20B', '21B', '20F', '20G', '20C', '20D'] as const;
export const PREMISES_TYPES = ['Retail', 'Wholesale', 'Hospital', 'Dispensing'] as const;
export const QUALIFICATIONS = ['D.Pharm', 'B.Pharm', 'M.Pharm', 'Pharm.D'] as const;
export const STOCK_STATUSES: StockStatus[] = ['In Stock', 'Out of Stock'];

/** Labels that can never be a pharmacy's subdomain. */
export const RESERVED_SUBDOMAINS = new Set([
  'www', 'app', 'api', 'admin', 'superadmin', 'cname', 'saas', 'mail', 'email', 'smtp', 'ftp', 'ns', 'ns1', 'ns2',
  'blog', 'support', 'help', 'status', 'static', 'assets', 'cdn', 'dev', 'staging', 'test', 'portal', 'login',
  'signup', 'register', 'root', 'fsda', 'upfsda', 'gov', 'government', 'official', 'websyntics',
]);

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'abcd1234',
  'pharma@123', 'pharma123', 'admin@123', 'admin123', 'welcome@123', 'welcome123', 'india@123', 'iloveyou1',
]);

export type FieldErrors = Record<string, string>;

/** Trims, removes control characters and collapses runs of whitespace. */
export function cleanText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeEmail(value: unknown): string | null {
  const email = cleanText(value).toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

/** Indian mobile number as 10 digits, or null. Accepts +91, 91 and 0 prefixes. */
export function normalizePhone(value: unknown): string | null {
  let digits = cleanText(value).replace(/[\s\-().]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 128) return 'Password must be at most 128 characters';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Password must contain letters and numbers';
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return 'This password is too common. Choose another one';
  return null;
}

/** An owner signs in with an email or a mobile number; at least one is required. */
export function parseOwnerLogin(emailInput: unknown, phoneInput: unknown) {
  const email = cleanText(emailInput) ? normalizeEmail(emailInput) : null;
  const phone = cleanText(phoneInput) ? normalizePhone(phoneInput) : null;
  const errors: Record<string, string> = {};
  if (cleanText(emailInput) && !email) errors.owner_email = 'Enter a valid email address';
  if (cleanText(phoneInput) && !phone) errors.owner_phone = 'Enter a 10-digit Indian mobile number';
  if (!email && !phone && Object.keys(errors).length === 0) {
    errors.owner_phone = 'Add an email or mobile number for the owner login';
  }
  return { email, phone, errors };
}

export function suggestSubdomain(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
}

export function subdomainProblem(subdomain: string): string | null {
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(subdomain)) {
    return 'Subdomain must be 3-30 letters, numbers or hyphens, and cannot start or end with a hyphen';
  }
  if (subdomain.startsWith('xn--') || RESERVED_SUBDOMAINS.has(subdomain)) return 'This subdomain is reserved';
  return null;
}

/** "https://RX.Example.com:443/path" -> "rx.example.com" */
export function normalizeDomain(value: unknown): string {
  return cleanText(value)
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
}

export function customDomainProblem(domain: string, appDomain: string): string | null {
  const valid =
    domain.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(domain);
  if (!valid) return 'Enter a valid domain such as rx.cityhospital.com';
  if (domain.endsWith('.workers.dev')) return 'Free workers.dev addresses work without being added here';
  if (appDomain && (domain === appDomain || domain.endsWith(`.${appDomain}`))) {
    return `Use the subdomain field for addresses under ${appDomain}`;
  }
  return null;
}

type TextRule = { label: string; max: number; required?: boolean; fallback?: string };

const TEXT_FIELDS: Record<string, TextRule> = {
  name: { label: 'Pharmacy name', max: 120, required: true },
  drug_license_no: { label: 'Drug licence number', max: 200, required: true },
  license_holder_name: { label: 'Licence holder name', max: 120, required: true },
  proprietor_name: { label: 'Proprietor name', max: 120 },
  proprietor_designation: { label: 'Designation', max: 60, fallback: 'Proprietor' },
  address: { label: 'Licensed premises address', max: 400, required: true },
  pharmacist_name: { label: 'Pharmacist name', max: 120, required: true },
  pharmacist_reg_no: { label: 'Pharmacist registration number', max: 60, required: true },
  pharmacist_council: { label: 'Pharmacy council', max: 60, fallback: 'UPPC' },
  pharmacist_duty_days: { label: 'Duty days', max: 60, fallback: 'Mon-Sat' },
};

export type PharmacyValues = Partial<
  Pick<
    Pharmacy,
    | 'name' | 'drug_license_no' | 'license_forms' | 'license_form_type' | 'license_issue_date'
    | 'license_expiry_date' | 'license_holder_name' | 'proprietor_name' | 'proprietor_designation' | 'address'
    | 'licensed_premises_type' | 'pharmacist_name' | 'pharmacist_qualification' | 'pharmacist_reg_no'
    | 'pharmacist_council' | 'pharmacist_duty_start' | 'pharmacist_duty_end' | 'pharmacist_duty_days'
    | 'import_preset' | 'subdomain' | 'is_hospital' | 'plan' | 'status'
  >
>;

/**
 * Validates pharmacy fields. With `partial`, only fields present in the input are
 * checked (updates). Superadmin-only fields are ignored unless `superadmin` is set.
 */
export function parsePharmacy(
  input: Record<string, unknown>,
  { partial = false, superadmin = false }: { partial?: boolean; superadmin?: boolean } = {},
): { values: PharmacyValues; errors: FieldErrors } {
  const values: Record<string, unknown> = {};
  const errors: FieldErrors = {};
  const has = (key: string) => input[key] !== undefined;
  const wanted = (key: string) => !partial || has(key);

  for (const [key, rule] of Object.entries(TEXT_FIELDS)) {
    if (!wanted(key)) continue;
    const text = cleanText(input[key]);
    if (!text && rule.required) errors[key] = `${rule.label} is required`;
    else if (text.length > rule.max) errors[key] = `${rule.label} must be at most ${rule.max} characters`;
    else values[key] = text || rule.fallback || null;
  }

  if (wanted('license_forms')) {
    const raw = Array.isArray(input.license_forms) ? input.license_forms : String(input.license_forms ?? '').split(',');
    const forms = [...new Set(raw.map((f) => cleanText(f).toUpperCase()).filter(Boolean))];
    if (forms.length === 0 || forms.some((f) => !(LICENSE_FORMS as readonly string[]).includes(f))) {
      errors.license_forms = 'Select at least one licence form';
    } else {
      values.license_forms = forms.join(',');
      values.license_form_type = forms.find((f) => ['20', '21', '20B', '21B'].includes(f)) ?? '21';
    }
  }

  for (const key of ['license_issue_date', 'license_expiry_date'] as const) {
    if (!wanted(key)) continue;
    const date = cleanText(input[key]);
    if (date && !isDateOnly(date)) errors[key] = 'Enter a valid date';
    else values[key] = date || null;
  }
  const { license_issue_date: issued, license_expiry_date: expires } = values as Record<string, string | null>;
  if (issued && expires && expires < issued) errors.license_expiry_date = 'Expiry date is before the issue date';

  for (const [key, fallback] of [['pharmacist_duty_start', '09:00'], ['pharmacist_duty_end', '21:00']] as const) {
    if (!wanted(key)) continue;
    const time = cleanText(input[key]).slice(0, 5) || fallback;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors[key] = 'Enter a time as HH:MM';
    else values[key] = time;
  }

  if (wanted('licensed_premises_type')) {
    const type = cleanText(input.licensed_premises_type) || (input.is_hospital ? 'Hospital' : 'Retail');
    if (!(PREMISES_TYPES as readonly string[]).includes(type)) errors.licensed_premises_type = 'Unknown premises type';
    else values.licensed_premises_type = type;
  }

  if (wanted('pharmacist_qualification')) {
    const qualification = cleanText(input.pharmacist_qualification);
    if (qualification && !(QUALIFICATIONS as readonly string[]).includes(qualification)) {
      errors.pharmacist_qualification = 'Select a qualification from the list';
    } else {
      values.pharmacist_qualification = qualification || null;
    }
  }

  if (has('import_preset')) {
    const preset = input.import_preset === null ? '' : String(input.import_preset);
    if (preset.length > 2000) errors.import_preset = 'Saved column mapping is too large';
    else values.import_preset = preset || null;
  }

  if (superadmin) {
    if (wanted('subdomain')) {
      const subdomain = cleanText(input.subdomain).toLowerCase() || suggestSubdomain(cleanText(input.name));
      const problem = subdomainProblem(subdomain);
      if (problem) errors.subdomain = problem;
      else values.subdomain = subdomain;
    }
    if (wanted('is_hospital')) values.is_hospital = input.is_hospital === true || input.is_hospital === 1 ? 1 : 0;
    if (wanted('plan')) {
      const plan = cleanText(input.plan) || 'subdomain';
      if (plan !== 'subdomain' && plan !== 'dedicated') errors.plan = 'Unknown plan';
      else values.plan = plan;
    }
    if (has('status')) {
      if (input.status !== 'active' && input.status !== 'paused') errors.status = 'Unknown status';
      else values.status = input.status;
    }
  }

  return { values: values as PharmacyValues, errors };
}

function parseAmount(value: unknown, integer = false): number | null | 'invalid' {
  if (value === null || value === undefined || value === '') return null;
  const number = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(number) || number < 0 || number > 10_000_000) return 'invalid';
  return integer ? Math.floor(number) : Math.round(number * 100) / 100;
}

export function parseStockItem(input: Record<string, unknown>): { item?: StockInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const brand_name = cleanText(input.brand_name);
  const manufacturer = cleanText(input.manufacturer);
  const generic_name = cleanText(input.generic_name) || null;
  const generic_salt = cleanText(input.generic_salt) || null;

  if (!brand_name) errors.brand_name = 'Brand name is required';
  else if (brand_name.length > 200) errors.brand_name = 'Brand name is too long';
  if (!manufacturer) errors.manufacturer = 'Manufacturer is required';
  else if (manufacturer.length > 200) errors.manufacturer = 'Manufacturer is too long';
  if ((generic_name?.length ?? 0) > 300) errors.generic_name = 'Generic name is too long';
  if ((generic_salt?.length ?? 0) > 300) errors.generic_salt = 'Salt name is too long';

  const quantity = parseAmount(input.quantity, true);
  const mrp = parseAmount(input.mrp);
  const ptr = parseAmount(input.ptr);
  const ptc = parseAmount(input.ptc);
  for (const [key, value] of Object.entries({ quantity, mrp, ptr, ptc })) {
    if (value === 'invalid') errors[key] = 'Enter a number of 0 or more';
  }

  let stock_status = input.stock_status as StockStatus | undefined;
  if (!stock_status) stock_status = quantity === 0 ? 'Out of Stock' : 'In Stock';
  if (!STOCK_STATUSES.includes(stock_status)) errors.stock_status = 'Unknown stock status';

  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    item: {
      brand_name,
      manufacturer,
      generic_name,
      generic_salt,
      stock_status,
      quantity: quantity as number | null,
      mrp: mrp as number | null,
      ptr: ptr as number | null,
      ptc: ptc as number | null,
    },
  };
}

/** Case-insensitive identity of a stock line. */
export function stockKey(item: { brand_name: string; manufacturer: string }): string {
  return `${item.brand_name.toLowerCase()}\u0000${item.manufacturer.toLowerCase()}`;
}
