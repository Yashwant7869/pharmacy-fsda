'use client';

import { useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useOwner } from '@/components/admin/OwnerContext';
import { Alert, Field, Modal, Pager, Spinner } from '@/components/ui/basics';
import { ClientError, api, errorMessage } from '@/lib/client/api';
import { useDebounced, useResource } from '@/lib/client/hooks';
import { t } from '@/lib/i18n';
import type { MedicineStock, Pagination } from '@/types';

type StockForm = Record<
  'brand_name' | 'generic_name' | 'generic_salt' | 'manufacturer' | 'stock_status' | 'quantity' | 'mrp' | 'ptr' | 'ptc',
  string
>;

const toForm = (med?: MedicineStock): StockForm => ({
  brand_name: med?.brand_name ?? '',
  generic_name: med?.generic_name ?? '',
  generic_salt: med?.generic_salt ?? '',
  manufacturer: med?.manufacturer ?? '',
  stock_status: med?.stock_status ?? 'In Stock',
  quantity: med?.quantity?.toString() ?? '',
  mrp: med?.mrp?.toString() ?? '',
  ptr: med?.ptr?.toString() ?? '',
  ptc: med?.ptc?.toString() ?? '',
});

export default function AdminStockPage() {
  const { pharmacy, lang, reload: reloadOwner } = useOwner();
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const hospital = pharmacy.is_hospital === 1;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebounced(search.trim());
  const params = new URLSearchParams({ page: String(page), search: query });
  const { data, error, loading, reload } = useResource<{ stock: MedicineStock[]; pagination: Pagination }>(`/api/stock?${params}`);
  const [editing, setEditing] = useState<MedicineStock | 'new' | null>(null);
  const [failure, setFailure] = useState('');

  const changed = () => {
    reload();
    reloadOwner();
  };

  const run = async (action: () => Promise<unknown>) => {
    setFailure('');
    try {
      await action();
      changed();
    } catch (e) {
      setFailure(errorMessage(e));
    }
  };

  const toggle = (med: MedicineStock) =>
    run(() =>
      api(`/api/stock/${med.id}`, {
        method: 'PUT',
        body: { stock_status: med.stock_status === 'In Stock' ? 'Out of Stock' : 'In Stock' },
      }),
    );

  const remove = (med: MedicineStock) => {
    if (!window.confirm(L(`Delete ${med.brand_name}?`, `${med.brand_name} हटाएँ?`))) return;
    run(() => api(`/api/stock/${med.id}`, { method: 'DELETE' }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.stock_management', lang)}</h1>
        <button type="button" className="btn-primary text-sm" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" aria-hidden /> {L('Add medicine', 'दवा जोड़ें')}
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden />
        <input
          type="search"
          className="input-field pl-10"
          placeholder={t('public.search_medicines', lang)}
          aria-label={t('public.search_medicines', lang)}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {(failure || error) && <Alert>{failure || error?.message}</Alert>}
      {!data && loading ? (
        <Spinner />
      ) : (
        data && (
          <>
            <p className="text-sm text-gray-500">
              {data.pagination.total.toLocaleString('en-IN')} {t('public.medicines', lang)}
            </p>
            <div className="overflow-x-auto rounded-xl border bg-white">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-600">
                  <tr>
                    <th className="px-3 py-2">{t('public.brand_name', lang)}</th>
                    {hospital && <th className="px-3 py-2">{t('public.generic_name', lang)}</th>}
                    <th className="px-3 py-2">{t('public.manufacturer', lang)}</th>
                    <th className="px-3 py-2 text-right">{t('public.quantity', lang)}</th>
                    {hospital && <th className="px-3 py-2 text-right">{t('public.ptr', lang)} / {t('public.ptc', lang)}</th>}
                    <th className="px-3 py-2">{t('public.stock_status', lang)}</th>
                    <th className="px-3 py-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.stock.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-500">
                        {query ? t('public.no_results', lang) : L('No medicines yet. Import an Excel file or add one.', 'अभी कोई दवा नहीं है।')}
                      </td>
                    </tr>
                  )}
                  {data.stock.map((med) => (
                    <tr key={med.id}>
                      <td className="px-3 py-2 font-medium">{med.brand_name}</td>
                      {hospital && <td className="px-3 py-2 text-gray-600">{med.generic_name ?? med.generic_salt ?? '-'}</td>}
                      <td className="px-3 py-2 text-gray-600">{med.manufacturer}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{med.quantity ?? '-'}</td>
                      {hospital && <td className="px-3 py-2 text-right tabular-nums">{med.ptr ?? '-'} / {med.ptc ?? '-'}</td>}
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggle(med)}
                          className={med.stock_status === 'In Stock' ? 'badge-green' : 'badge-red'}
                          title={L('Tap to change', 'बदलने के लिए दबाएँ')}
                        >
                          {med.stock_status === 'In Stock' ? t('public.in_stock', lang) : t('public.out_of_stock', lang)}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        <button type="button" onClick={() => setEditing(med)} className="p-1 text-gray-500 hover:text-primary-600" aria-label={`Edit ${med.brand_name}`}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => remove(med)} className="p-1 text-gray-500 hover:text-red-600" aria-label={`Delete ${med.brand_name}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager pagination={data.pagination} onPage={setPage} lang={lang} />
          </>
        )
      )}

      {editing && (
        <MedicineModal
          medicine={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            changed();
          }}
        />
      )}
    </div>
  );
}

function MedicineModal({
  medicine,
  onClose,
  onSaved,
}: {
  medicine?: MedicineStock;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { pharmacy, lang } = useOwner();
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const hospital = pharmacy.is_hospital === 1;
  const [form, setForm] = useState(() => toForm(medicine));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setFailure('');
    try {
      await api(medicine ? `/api/stock/${medicine.id}` : '/api/stock', { method: medicine ? 'PUT' : 'POST', body: form });
      onSaved();
    } catch (e) {
      if (e instanceof ClientError) setErrors(e.fields);
      setFailure(errorMessage(e));
      setBusy(false);
    }
  };

  const input = (key: keyof StockForm, label: string, options: { required?: boolean; numeric?: boolean } = {}) => (
    <Field label={label} error={errors[key]} required={options.required}>
      {(id) => (
        <input
          id={id}
          className="input-field"
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          required={options.required}
          inputMode={options.numeric ? 'decimal' : undefined}
          type={options.numeric ? 'number' : 'text'}
          min={options.numeric ? 0 : undefined}
          step={options.numeric ? 'any' : undefined}
        />
      )}
    </Field>
  );

  return (
    <Modal title={medicine ? L('Edit medicine', 'दवा संपादित करें') : L('Add medicine', 'दवा जोड़ें')} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        {failure && <Alert>{failure}</Alert>}
        <div className="grid gap-3 sm:grid-cols-2">
          {input('brand_name', t('public.brand_name', lang), { required: true })}
          {input('manufacturer', t('public.manufacturer', lang), { required: true })}
          {hospital && input('generic_name', t('public.generic_name', lang))}
          {hospital && input('generic_salt', t('public.generic_salt', lang))}
          {input('quantity', t('public.quantity', lang), { numeric: true })}
          <Field label={t('public.stock_status', lang)}>
            {(id) => (
              <select id={id} className="input-field" value={form.stock_status} onChange={(e) => setForm((f) => ({ ...f, stock_status: e.target.value }))}>
                <option value="In Stock">{t('public.in_stock', lang)}</option>
                <option value="Out of Stock">{t('public.out_of_stock', lang)}</option>
              </select>
            )}
          </Field>
          {input('mrp', `${t('public.mrp', lang)} (₹)`, { numeric: true })}
          {hospital && input('ptr', `${t('public.ptr', lang)} (₹)`, { numeric: true })}
          {hospital && input('ptc', `${t('public.ptc', lang)} (₹)`, { numeric: true })}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>{t('admin.cancel', lang)}</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? t('common.loading', lang) : t('admin.save', lang)}</button>
        </div>
      </form>
    </Modal>
  );
}
