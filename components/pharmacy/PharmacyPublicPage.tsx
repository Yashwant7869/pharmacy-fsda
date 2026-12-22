'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Clock, Printer, Search, ShieldCheck, UserRound } from 'lucide-react';
import { Alert, LanguageToggle, Pager, Spinner } from '@/components/ui/basics';
import { useDebounced, useLang, useResource } from '@/lib/client/hooks';
import { daysUntil, formatDate, isStockOverdue } from '@/lib/dates';
import { t, type TranslationKey } from '@/lib/i18n';
import type { Language, Pagination, PublicPharmacy, PublicStockItem } from '@/types';

type StockPage = { stock: PublicStockItem[]; pagination: Pagination };
type PublicData =
  | { paused: true; name: string }
  | ({ paused: false; pharmacy: PublicPharmacy; publicUrl: string | null } & StockPage);

export default function PharmacyPublicPage({ lookup }: { lookup: { subdomain: string } | { domain: string } }) {
  const [lang, toggleLang] = useLang();
  const { data, error, loading, reload } = useResource<PublicData>(`/api/public/pharmacy?${new URLSearchParams(lookup)}`);
  const name = data ? (data.paused ? data.name : data.pharmacy.name) : null;

  useEffect(() => {
    if (name) document.title = `${name} · Pharmacy information`;
  }, [name]);

  const toggle = <LanguageToggle lang={lang} onToggle={toggleLang} className="no-print" />;

  if (!data) {
    if (loading) return <Spinner label={t('common.loading', lang)} />;
    const missing = error?.status === 404;
    return (
      <Notice toggle={toggle}>
        <h1 className="text-xl font-bold">{missing ? t('public.not_found_title', lang) : error?.message}</h1>
        {missing ? (
          <p className="mt-2 text-gray-600">{t('public.not_found_body', lang)}</p>
        ) : (
          <button type="button" className="btn-primary mt-4" onClick={reload}>{t('common.retry', lang)}</button>
        )}
      </Notice>
    );
  }

  if (data.paused) {
    return (
      <Notice toggle={toggle}>
        <h1 className="text-xl font-bold">{data.name}</h1>
        <p className="mt-2 text-gray-600">{t('public.paused', lang)}</p>
      </Notice>
    );
  }

  return <Disclosure data={data} lang={lang} toggle={toggle} />;
}

function Notice({ children, toggle }: { children: React.ReactNode; toggle: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      <div className="card w-full max-w-md text-center">
        <AlertCircle className="mx-auto mb-3 h-12 w-12 text-amber-500" aria-hidden />
        {children}
      </div>
      {toggle}
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="break-words font-semibold text-gray-900">{value}</dd>
    </div>
  );
}

function Disclosure({
  data,
  lang,
  toggle,
}: {
  data: Extract<PublicData, { paused: false }>;
  lang: Language;
  toggle: React.ReactNode;
}) {
  const p = data.pharmacy;
  const hospital = p.is_hospital === 1;
  const label = (key: TranslationKey) => t(key, lang);
  const licenceDays = daysUntil(p.license_expiry_date);
  const forms = (p.license_forms ?? '').split(',').filter(Boolean).map((f) => `Form ${f}`).join(', ');
  const duty = p.pharmacist_duty_start && p.pharmacist_duty_end ? `${p.pharmacist_duty_start} – ${p.pharmacist_duty_end}` : null;
  const pageUrl = data.publicUrl ?? (typeof window === 'undefined' ? '' : window.location.href);

  return (
    <div className="min-h-screen">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 text-xs font-medium text-emerald-700 sm:text-sm">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden />
              {label('public.disclosure')}
            </p>
            {toggle}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{p.name}</h1>
          <p className="mt-1 text-gray-600">{p.address}</p>
          {licenceDays !== null && licenceDays < 0 && (
            <div className="mt-3">
              <Alert>{label('public.licence_expired')}</Alert>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <section className="card" aria-labelledby="licence">
          <h2 id="licence" className="mb-4 text-lg font-semibold">{label('public.licence_section')}</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label={label('public.drug_license')} value={p.drug_license_no} />
            <Detail label={label('public.license_form')} value={forms} />
            <Detail label={label('public.license_issue_date')} value={p.license_issue_date && formatDate(p.license_issue_date, lang)} />
            <Detail label={label('public.license_expiry_date')} value={p.license_expiry_date && formatDate(p.license_expiry_date, lang)} />
            <Detail label={label('public.license_holder')} value={p.license_holder_name} />
            <Detail
              label={label('public.proprietor')}
              value={p.proprietor_name && `${p.proprietor_name}${p.proprietor_designation ? ` (${p.proprietor_designation})` : ''}`}
            />
            <Detail label={label('public.licensed_address')} value={p.address} />
            <Detail label={label('public.premises_type')} value={p.licensed_premises_type} />
          </dl>
        </section>

        <section className="card" aria-labelledby="pharmacist">
          <h2 id="pharmacist" className="mb-4 text-lg font-semibold">{label('public.pharmacist')}</h2>
          <div className="flex flex-col gap-4 sm:flex-row">
            {p.pharmacist_photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.pharmacist_photo_url} alt={p.pharmacist_name} className="h-32 w-32 shrink-0 rounded-lg border object-cover" />
            ) : (
              <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                <UserRound className="h-12 w-12" aria-hidden />
              </div>
            )}
            <dl className="grid flex-1 gap-4 sm:grid-cols-2">
              <Detail label={label('public.pharmacist')} value={p.pharmacist_name} />
              <Detail label={label('public.pharmacist_qualification')} value={p.pharmacist_qualification} />
              <Detail label={label('public.reg_number')} value={p.pharmacist_reg_no} />
              <Detail label={label('public.pharmacist_council')} value={p.pharmacist_council} />
              <Detail label={label('public.duty_timings')} value={duty} />
              <Detail label={label('public.duty_days')} value={p.pharmacist_duty_days} />
            </dl>
          </div>
        </section>

        <StockSection data={data} lang={lang} hospital={hospital} pageUrl={pageUrl} />

        <button type="button" className="btn-secondary no-print text-sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden /> {label('public.print_summary')}
        </button>
      </main>

      <footer className="border-t bg-white py-6 text-center text-xs text-gray-500">
        <div className="mx-auto max-w-4xl space-y-2 px-4">
          <p>
            {lang === 'hi'
              ? 'यह जानकारी फार्मेसी द्वारा प्रकाशित है। यह कोई सरकारी वेबसाइट नहीं है।'
              : 'This information is published by the pharmacy. This is not a government website.'}
          </p>
          <p className="italic">{label('public.penalty_notice')}</p>
          <p>
            {label('app.powered_by')} · <Link href="/privacy" className="underline">Privacy</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}

function StockSection({
  data,
  lang,
  hospital,
  pageUrl,
}: {
  data: Extract<PublicData, { paused: false }>;
  lang: Language;
  hospital: boolean;
  pageUrl: string;
}) {
  const p = data.pharmacy;
  const label = (key: TranslationKey) => t(key, lang);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebounced(search.trim());
  const filtered = Boolean(query) || page > 1;
  const more = useResource<StockPage>(
    filtered ? `/api/public/stock?${new URLSearchParams({ id: String(p.id), search: query, page: String(page) })}` : null,
  );
  const list: StockPage = filtered && more.data ? more.data : data;
  const overdue = isStockOverdue(p.last_stock_updated_at);
  const price = (value: number | null | undefined) => (value ? `₹${value.toFixed(2)}` : '-');

  return (
    <section className="card" aria-labelledby="stock">
      <h2 id="stock" className="text-lg font-semibold">{label('public.stock_section')}</h2>
      <p className={`mt-1 flex items-center gap-2 text-sm ${overdue ? 'text-amber-800' : 'text-gray-600'}`}>
        <Clock className="h-4 w-4 shrink-0" aria-hidden />
        {label('public.last_updated')}: <strong>{formatDate(p.last_stock_updated_at, lang)}</strong>
      </p>
      {overdue && p.last_stock_updated_at && (
        <div className="mt-2">
          <Alert kind="warning">{label('public.stock_overdue')}</Alert>
        </div>
      )}
      <p className="print-only mt-2 text-sm">{label('public.full_list_online')}: {pageUrl}</p>

      <div className="no-print">
        {data.pagination.total === 0 ? (
          <p className="py-8 text-center text-gray-500">{label('public.no_stock')}</p>
        ) : (
          <>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden />
              <input
                type="search"
                className="input-field pl-10"
                placeholder={label('public.search_medicines')}
                aria-label={label('public.search_medicines')}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <p className="mt-1 text-sm text-gray-500" aria-live="polite">
              {list.pagination.total.toLocaleString('en-IN')} {label('public.medicines')}
            </p>
            {more.error && <div className="mt-2"><Alert>{more.error.message}</Alert></div>}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left text-gray-600">
                    <th className="px-3 py-2">{label('public.brand_name')}</th>
                    {hospital && (
                      <>
                        <th className="px-3 py-2">{label('public.generic_name')}</th>
                        <th className="px-3 py-2">{label('public.generic_salt')}</th>
                      </>
                    )}
                    <th className="px-3 py-2">{label('public.manufacturer')}</th>
                    {hospital && (
                      <>
                        <th className="px-3 py-2 text-right">{label('public.mrp')}</th>
                        <th className="px-3 py-2 text-right">{label('public.ptr')}</th>
                        <th className="px-3 py-2 text-right">{label('public.ptc')}</th>
                      </>
                    )}
                    <th className="px-3 py-2">{label('public.stock_status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {list.stock.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-500">{label('public.no_results')}</td>
                    </tr>
                  )}
                  {list.stock.map((med) => (
                    <tr key={med.id}>
                      <td className="px-3 py-2 font-medium">{med.brand_name}</td>
                      {hospital && (
                        <>
                          <td className="px-3 py-2 text-gray-600">{med.generic_name ?? '-'}</td>
                          <td className="px-3 py-2 text-gray-600">{med.generic_salt ?? '-'}</td>
                        </>
                      )}
                      <td className="px-3 py-2 text-gray-600">{med.manufacturer}</td>
                      {hospital && (
                        <>
                          <td className="px-3 py-2 text-right tabular-nums">{price(med.mrp)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{price(med.ptr)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{price(med.ptc)}</td>
                        </>
                      )}
                      <td className="px-3 py-2">
                        <span className={med.stock_status === 'In Stock' ? 'badge-green' : 'badge-red'}>
                          {med.stock_status === 'In Stock' ? label('public.in_stock') : label('public.out_of_stock')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hospital && <p className="mt-2 text-xs text-gray-500">{label('public.price_legend')}</p>}
            <Pager pagination={list.pagination} onPage={setPage} lang={lang} />
          </>
        )}
      </div>
    </section>
  );
}
