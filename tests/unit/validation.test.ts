import { describe, expect, it } from 'vitest';
import {
  cleanText,
  customDomainProblem,
  normalizeDomain,
  normalizeEmail,
  normalizePhone,
  parseOwnerLogin,
  parsePharmacy,
  parseStockItem,
  passwordProblem,
  subdomainProblem,
  suggestSubdomain,
} from '@/lib/validation';

const pharmacy = {
  name: 'City Medicos',
  drug_license_no: 'UP-1',
  license_forms: ['20', '21'],
  license_holder_name: 'A Holder',
  address: '1 Road, Lucknow',
  pharmacist_name: 'A Pharmacist',
  pharmacist_reg_no: 'R-1',
};

describe('contact details', () => {
  it('accepts Indian mobile numbers with common prefixes', () => {
    for (const input of ['9876543210', '+91 98765-43210', '919876543210', '09876543210']) {
      expect(normalizePhone(input)).toBe('9876543210');
    }
    expect(normalizePhone('1234567890')).toBeNull();
    expect(normalizePhone('98765')).toBeNull();
  });

  it('lower-cases email and rejects malformed ones', () => {
    expect(normalizeEmail('  Owner@Example.COM ')).toBe('owner@example.com');
    expect(normalizeEmail('owner@localhost')).toBeNull();
  });

  it('needs an email or a phone for an owner login', () => {
    expect(parseOwnerLogin('', '').errors).toHaveProperty('owner_phone');
    expect(parseOwnerLogin('bad', '').errors).toHaveProperty('owner_email');
    expect(parseOwnerLogin('', '98765 43210')).toMatchObject({ phone: '9876543210', email: null, errors: {} });
  });
});

describe('passwords and addresses', () => {
  it('rejects weak and common passwords', () => {
    for (const weak of ['short1', 'onlyletters', '12345678', 'Pharma@123']) expect(passwordProblem(weak)).not.toBeNull();
    expect(passwordProblem('Kanpur-Shop-42')).toBeNull();
  });

  it('allows only safe, unreserved subdomains', () => {
    expect(subdomainProblem('sharma-medical')).toBeNull();
    for (const bad of ['ab', '-abc', 'abc-', 'a.b', 'admin', 'xn--abc', 'ABC']) expect(subdomainProblem(bad)).not.toBeNull();
    expect(suggestSubdomain("Dr. Sharma's Medical & Co")).toBe('drsharmasmedicalco');
  });

  it('normalises custom domains and keeps them outside the platform domain', () => {
    expect(normalizeDomain('https://RX.Example.com:443/path')).toBe('rx.example.com');
    expect(customDomainProblem('rx.cityhospital.in', 'up.example.in')).toBeNull();
    expect(customDomainProblem('shop.up.example.in', 'up.example.in')).not.toBeNull();
    expect(customDomainProblem('localhost', 'up.example.in')).not.toBeNull();
    expect(customDomainProblem('cityhospital.in', '')).toBeNull();
    expect(customDomainProblem('up-fsda-pharmacy.me.workers.dev', '')).not.toBeNull();
  });
});

describe('pharmacy fields', () => {
  it('requires the published details and derives the legacy form column', () => {
    const { values, errors } = parsePharmacy(pharmacy);
    expect(errors).toEqual({});
    expect(values).toMatchObject({ license_forms: '20,21', license_form_type: '20', pharmacist_duty_start: '09:00' });
    expect(Object.keys(parsePharmacy({}).errors)).toEqual(
      expect.arrayContaining(['name', 'drug_license_no', 'license_forms', 'address', 'pharmacist_reg_no']),
    );
  });

  it('checks only the given fields on a partial update and ignores admin-only ones for owners', () => {
    const input = { proprietor_name: 'B', subdomain: 'taken', status: 'paused', is_hospital: true, plan: 'dedicated' };
    expect(parsePharmacy(input, { partial: true })).toEqual({ values: { proprietor_name: 'B' }, errors: {} });
    expect(parsePharmacy(input, { partial: true, superadmin: true }).values).toMatchObject({
      subdomain: 'taken',
      status: 'paused',
      is_hospital: 1,
      plan: 'dedicated',
    });
  });

  it('validates dates, forms and times', () => {
    const { errors } = parsePharmacy({
      ...pharmacy,
      license_forms: ['99'],
      license_issue_date: '2025-04-01',
      license_expiry_date: '2025-03-01',
      pharmacist_duty_start: '25:00',
    });
    expect(Object.keys(errors).sort()).toEqual(['license_expiry_date', 'license_forms', 'pharmacist_duty_start']);
    expect(parsePharmacy({ license_expiry_date: '2026-02-30' }, { partial: true }).errors).toHaveProperty('license_expiry_date');
  });
});

describe('stock rows', () => {
  it('cleans text and infers availability from quantity', () => {
    const { item } = parseStockItem({ brand_name: ' Dolo\t650\u0000 ', manufacturer: 'Micro  Labs', quantity: '0', mrp: '30.456' });
    expect(item).toMatchObject({ brand_name: 'Dolo 650', manufacturer: 'Micro Labs', stock_status: 'Out of Stock', mrp: 30.46 });
    expect(cleanText(null)).toBe('');
  });

  it('rejects missing names and bad numbers', () => {
    expect(parseStockItem({ brand_name: 'X' }).errors).toHaveProperty('manufacturer');
    expect(parseStockItem({ brand_name: 'X', manufacturer: 'Y', quantity: -1, ptr: 'abc' }).errors).toMatchObject({
      quantity: expect.any(String),
      ptr: expect.any(String),
    });
    expect(parseStockItem({ brand_name: 'X', manufacturer: 'Y', stock_status: 'Maybe' }).errors).toHaveProperty('stock_status');
  });
});
