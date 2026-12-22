'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Circle, ExternalLink, Package, PackageCheck, PackageX, RefreshCw } from 'lucide-react';
import { useOwner } from '@/components/admin/OwnerContext';
import { Alert } from '@/components/ui/basics';
import { api, errorMessage, pageUrl } from '@/lib/client/api';
import { complianceChecks } from '@/lib/compliance';
import { daysSince, daysUntil, formatDate, isStockOverdue } from '@/lib/dates';
import { t } from '@/lib/i18n';

export default function AdminDashboard() {
  const { pharmacy, stats, publicUrl, lang, reload } = useOwner();
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const overdue = isStockOverdue(pharmacy.last_stock_updated_at);
  const days = daysSince(pharmacy.last_stock_updated_at);
  const licenceDays = daysUntil(pharmacy.license_expiry_date);
  const checks = complianceChecks(pharmacy);
  const publicPage = pageUrl(publicUrl, pharmacy.subdomain);

  const confirmStock = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await api('/api/stock/confirm', { method: 'POST' });
      setMessage({ kind: 'success', text: L('Stock confirmed. Your page shows today’s date.', 'स्टॉक की पुष्टि हो गई।') });
      reload();
    } catch (e) {
      setMessage({ kind: 'error', text: errorMessage(e) });
    }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.dashboard', lang)}</h1>
        <a href={publicPage} target="_blank" rel="noopener noreferrer" className="btn-secondary text-sm">
          <ExternalLink className="h-4 w-4" aria-hidden /> {L('View public page', 'सार्वजनिक पेज देखें')}
        </a>
      </div>

      {licenceDays !== null && licenceDays <= 60 && (
        <Alert kind={licenceDays < 0 ? 'error' : 'warning'}>
          {licenceDays < 0
            ? L('Your drug licence expiry date has passed. Update it after renewal.', 'आपके लाइसेंस की समाप्ति तिथि निकल चुकी है।')
            : L(`Your drug licence expires in ${licenceDays} days.`, `आपका लाइसेंस ${licenceDays} दिन में समाप्त होगा।`)}
        </Alert>
      )}

      <section className={`card ${overdue ? 'border-red-200 bg-red-50' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-3">
            {overdue ? (
              <AlertTriangle className="h-6 w-6 shrink-0 text-red-600" aria-hidden />
            ) : (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden />
            )}
            <div>
              <p className="font-semibold">
                {overdue ? L('Weekly stock update is due', 'साप्ताहिक स्टॉक अपडेट बाकी है') : L('Stock is up to date', 'स्टॉक अपडेट है')}
              </p>
              <p className="text-sm text-gray-600">
                {days === null
                  ? L('No stock update yet.', 'अभी तक कोई स्टॉक अपडेट नहीं।')
                  : L(`Updated ${days === 0 ? 'today' : `${days} day(s) ago`} · ${formatDate(pharmacy.last_stock_updated_at, lang)}`,
                      `${days === 0 ? 'आज' : `${days} दिन पहले`} अपडेट · ${formatDate(pharmacy.last_stock_updated_at, lang)}`)}
              </p>
            </div>
          </div>
          <button type="button" onClick={confirmStock} disabled={busy || stats.total === 0} className={overdue ? 'btn-danger' : 'btn-secondary'}>
            <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} aria-hidden />
            {t('admin.confirm_no_change', lang)}
          </button>
        </div>
        {message && <div className="mt-3"><Alert kind={message.kind}>{message.text}</Alert></div>}
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: L('Medicines', 'दवाइयाँ'), value: stats.total, icon: Package, color: 'text-primary-600' },
          { label: t('public.in_stock', lang), value: stats.inStock, icon: PackageCheck, color: 'text-emerald-600' },
          { label: t('public.out_of_stock', lang), value: stats.outOfStock, icon: PackageX, color: 'text-red-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Link key={label} href="/admin/stock" className="card flex items-center gap-4 hover:border-primary-200">
            <Icon className={`h-8 w-8 ${color}`} aria-hidden />
            <div>
              <p className="text-2xl font-bold">{value.toLocaleString('en-IN')}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      <section className="card">
        <h2 className="mb-1 font-semibold">{L('Public page checklist', 'सार्वजनिक पेज की जाँच सूची')}</h2>
        <p className="mb-3 text-sm text-gray-500">
          {L(
            'Details the circular asks you to publish. You are responsible for keeping them accurate.',
            'परिपत्र के अनुसार प्रकाशित किए जाने वाले विवरण। इन्हें सही रखना आपकी ज़िम्मेदारी है।',
          )}
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {checks.map((check) => (
            <li key={check.id} className="flex items-center gap-2 text-sm">
              {check.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Done" />
              ) : (
                <Circle className="h-4 w-4 text-red-500" aria-label="Missing" />
              )}
              {check.ok ? (
                <span>{check[lang]}</span>
              ) : (
                <Link href={check.id === 'stock' ? '/admin/excel-import' : '/admin/profile'} className="text-red-700 underline">
                  {check[lang]}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-gray-500">{t('public.penalty_notice', lang)}</p>
      </section>
    </div>
  );
}
