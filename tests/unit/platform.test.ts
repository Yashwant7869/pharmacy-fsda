import { describe, expect, it } from 'vitest';
import { complianceChecks } from '@/lib/compliance';
import { daysSince, daysUntil, formatDate, isStockOverdue } from '@/lib/dates';
import { classifyHost } from '@/lib/hosts';
import { generatePassword, hashPassword, sha256Hex, verifyPassword, DUMMY_HASH } from '@/lib/server/password';
import { passwordProblem } from '@/lib/validation';
import type { PublicPharmacy } from '@/types';
import { hashPassword as scriptHash } from '../../scripts/lib.mjs';

describe('host routing', () => {
  const at = (host: string) => classifyHost(host, 'upfsda.example.in', ['e2b.app']);

  it('separates the platform, pharmacy subdomains and custom domains', () => {
    expect(at('upfsda.example.in')).toEqual({ kind: 'platform' });
    expect(at('www.upfsda.example.in')).toEqual({ kind: 'platform' });
    expect(at('Sharma.upfsda.example.in:443')).toEqual({ kind: 'tenant', subdomain: 'sharma' });
    expect(at('rx.cityhospital.in')).toEqual({ kind: 'custom', domain: 'rx.cityhospital.in' });
  });

  it('treats local, preview and workers.dev hosts as the platform, with or without a domain', () => {
    for (const host of ['localhost:8787', '127.0.0.1', 'x.workers.dev', '3000-abc.e2b.app']) {
      expect(at(host)).toEqual({ kind: 'platform' });
      expect(classifyHost(host, '', ['e2b.app'])).toEqual({ kind: 'platform' });
    }
  });

  it('recognises attached domains while no platform domain is set', () => {
    for (const unset of [undefined, '', 'yourdomain.com']) {
      expect(classifyHost('rx.cityhospital.in', unset)).toEqual({ kind: 'custom', domain: 'rx.cityhospital.in' });
    }
  });
});

describe('India time', () => {
  it('uses the IST calendar day for UTC database timestamps', () => {
    expect(formatDate('2026-12-21 20:00:00')).toBe('22 Dec 2026');
    expect(formatDate('2026-12-21 18:00:00')).toBe('21 Dec 2026');
    const now = new Date('2026-12-22T03:00:00Z'); // 08:30 IST
    expect(daysSince('2026-12-21 20:00:00', now)).toBe(0);
    expect(daysUntil('2026-12-21', now)).toBe(-1);
  });

  it('marks stock overdue after a week', () => {
    const now = new Date('2026-12-22T12:00:00Z');
    expect(isStockOverdue('2026-12-16 12:00:00', now)).toBe(false);
    expect(isStockOverdue('2026-12-15 12:00:00', now)).toBe(true);
    expect(isStockOverdue(null, now)).toBe(true);
  });

  it('flags missing or expired publication details', () => {
    const pharmacy = {
      drug_license_no: 'x', license_forms: '21', license_holder_name: 'h', address: 'a',
      license_expiry_date: '2026-12-01', pharmacist_name: 'p', pharmacist_reg_no: 'r',
      pharmacist_photo_url: null, last_stock_updated_at: null,
    } as PublicPharmacy;
    const missing = complianceChecks(pharmacy, new Date('2026-12-22T00:00:00Z')).filter((c) => !c.ok).map((c) => c.id);
    expect(missing).toEqual(['expiry', 'photo', 'stock']);
  });
});

describe('passwords', () => {
  it('hashes with a random salt and verifies', async () => {
    const a = await hashPassword('Kanpur-Shop-42');
    expect(a).not.toBe(await hashPassword('Kanpur-Shop-42'));
    expect(await verifyPassword('Kanpur-Shop-42', a)).toEqual({ ok: true, needsRehash: false });
    expect((await verifyPassword('kanpur-shop-42', a)).ok).toBe(false);
    expect((await verifyPassword('', DUMMY_HASH)).ok).toBe(false);
    expect((await verifyPassword('x', 'garbage')).ok).toBe(false);
  });

  it('accepts hashes from the create-admin script', async () => {
    expect((await verifyPassword('Admin-Pass-9', scriptHash('Admin-Pass-9'))).ok).toBe(true);
  });

  it('upgrades hashes from the first version of the app', async () => {
    const legacy = await sha256Hex('OldPass123_fsda_salt_2026');
    expect(await verifyPassword('OldPass123', legacy)).toEqual({ ok: true, needsRehash: true });
    expect((await verifyPassword('other', legacy)).ok).toBe(false);
  });

  it('generates temporary passwords that satisfy the rules', () => {
    for (let i = 0; i < 50; i++) expect(passwordProblem(generatePassword())).toBeNull();
  });
});
