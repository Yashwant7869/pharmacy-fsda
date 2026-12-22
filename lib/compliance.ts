/**
 * Completeness checks for the details the UP FSDA circular asks a pharmacy to publish.
 * This reports whether the information is present and current; it cannot certify it.
 */
import { daysUntil, isStockOverdue } from '@/lib/dates';
import type { PublicPharmacy } from '@/types';

export interface ComplianceCheck {
  id: string;
  ok: boolean;
  en: string;
  hi: string;
}

export function complianceChecks(p: PublicPharmacy, now = new Date()): ComplianceCheck[] {
  const daysLeft = daysUntil(p.license_expiry_date, now);
  return [
    { id: 'license', ok: Boolean(p.drug_license_no && p.license_forms), en: 'Drug licence number and forms', hi: 'ड्रग लाइसेंस नंबर और फॉर्म' },
    { id: 'holder', ok: Boolean(p.license_holder_name), en: 'Licence holder name', hi: 'लाइसेंस धारक का नाम' },
    { id: 'address', ok: Boolean(p.address), en: 'Licensed premises address', hi: 'लाइसेंस प्रतिष्ठान का पता' },
    { id: 'expiry', ok: daysLeft !== null && daysLeft >= 0, en: 'Licence expiry date (not expired)', hi: 'लाइसेंस समाप्ति तिथि (समाप्त नहीं)' },
    { id: 'pharmacist', ok: Boolean(p.pharmacist_name && p.pharmacist_reg_no), en: 'Pharmacist name and registration number', hi: 'फार्मासिस्ट का नाम और पंजीकरण संख्या' },
    { id: 'photo', ok: Boolean(p.pharmacist_photo_url), en: 'Pharmacist photograph', hi: 'फार्मासिस्ट की फोटो' },
    { id: 'stock', ok: !isStockOverdue(p.last_stock_updated_at, now), en: 'Stock updated in the last 7 days', hi: 'पिछले 7 दिनों में स्टॉक अपडेट' },
  ];
}
