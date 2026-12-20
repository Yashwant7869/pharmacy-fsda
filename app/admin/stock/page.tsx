'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { MedicineStock, Pharmacy, Language } from '@/types';
import { t } from '@/lib/i18n';

export default function AdminStockPage() {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [stock, setStock] = useState<MedicineStock[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [lang, setLang] = useState<Language>('en');
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    const data = localStorage.getItem('pharma_data');
    if (data) setPharmacy(JSON.parse(data));
  }, []);

  const fetchStock = useCallback(async () => {
    if (!pharmacy) return;
    const token = localStorage.getItem('pharma_token');
    const params = new URLSearchParams({
      pharmacy_id: pharmacy.id.toString(),
      page: page.toString(),
      limit: '50',
    });
    if (search) params.set('search', search);

    try {
      const res = await fetch(`/api/stock?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStock(data.stock);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch (err) {
      console.error('Failed to fetch stock:', err);
    }
  }, [pharmacy, page, search]);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  const handleToggleStatus = async (med: MedicineStock) => {
    const token = localStorage.getItem('pharma_token');
    const newStatus = med.stock_status === 'In Stock' ? 'Out of Stock' : 'In Stock';

    try {
      const res = await fetch('/api/stock', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ medicine_id: med.id, stock_status: newStatus }),
      });

      if (res.ok) {
        setStock((prev) =>
          prev.map((s) =>
            s.id === med.id ? { ...s, stock_status: newStatus as any } : s
          )
        );
      }
    } catch (err) {
      console.error('Toggle failed:', err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this medicine?')) return;
    const token = localStorage.getItem('pharma_token');

    try {
      const res = await fetch('/api/stock', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ medicine_id: id }),
      });

      if (res.ok) {
        setStock((prev) => prev.filter((s) => s.id !== id));
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('admin.stock_management', lang)}</h1>
          <p className="text-gray-600 text-sm mt-1">{total} medicines</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} className="btn-secondary text-sm">
            {t('lang.switch', lang)}
          </button>
          <button onClick={() => setShowAddModal(true)} className="btn-primary text-sm">
            <Plus className="h-4 w-4" />
            {lang === 'hi' ? 'नई दवा' : 'Add Medicine'}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder={t('public.search_medicines', lang)}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="input-field pl-10"
        />
      </div>

      {/* Stock Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.brand_name', lang)}</th>
                {pharmacy?.is_hospital === 1 && (
                  <>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.generic_name', lang)}</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.generic_salt', lang)}</th>
                  </>
                )}
                <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.manufacturer', lang)}</th>
                {pharmacy?.is_hospital === 1 && (
                  <>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">{t('public.mrp', lang)}</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">{t('public.ptr', lang)}</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">{t('public.ptc', lang)}</th>
                  </>
                )}
                <th className="text-center py-3 px-4 font-semibold text-gray-700">{t('public.stock_status', lang)}</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stock.length === 0 ? (
                <tr>
                  <td colSpan={pharmacy?.is_hospital === 1 ? 9 : 4} className="py-8 text-center text-gray-500">
                    No medicines found. Click &quot;Add Medicine&quot; to start.
                  </td>
                </tr>
              ) : (
                stock.map((med) => (
                  <tr key={med.id} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4 font-medium text-gray-900">{med.brand_name}</td>
                    {pharmacy?.is_hospital === 1 && (
                      <>
                        <td className="py-3 px-4 text-gray-600">{med.generic_name || '-'}</td>
                        <td className="py-3 px-4 text-gray-600">{med.generic_salt || '-'}</td>
                      </>
                    )}
                    <td className="py-3 px-4 text-gray-600">{med.manufacturer}</td>
                    {pharmacy?.is_hospital === 1 && (
                      <>
                        <td className="py-3 px-4 text-right font-mono">
                          {med.mrp ? `₹${med.mrp.toFixed(2)}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {med.ptr ? `₹${med.ptr.toFixed(2)}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {med.ptc ? `₹${med.ptc.toFixed(2)}` : '-'}
                        </td>
                      </>
                    )}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleStatus(med)}
                        className="inline-flex items-center gap-1"
                      >
                        {med.stock_status === 'In Stock' ? (
                          <ToggleRight className="h-5 w-5 text-green-600" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-red-500" />
                        )}
                        <span className={med.stock_status === 'In Stock' ? 'text-green-700 text-xs' : 'text-red-700 text-xs'}>
                          {med.stock_status}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleDelete(med.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-50">
            ← {lang === 'hi' ? 'पिछला' : 'Prev'}
          </button>
          <span className="text-sm text-gray-600">{page} / {totalPages}</span>
          <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="btn-secondary text-sm disabled:opacity-50">
            {lang === 'hi' ? 'अगला' : 'Next'} →
          </button>
        </div>
      )}

      {/* Add Medicine Modal */}
      {showAddModal && (
        <AddMedicineModal
          pharmacy={pharmacy!}
          onClose={() => setShowAddModal(false)}
          onAdded={() => { fetchStock(); setShowAddModal(false); }}
          lang={lang}
        />
      )}
    </div>
  );
}

function AddMedicineModal({
  pharmacy,
  onClose,
  onAdded,
  lang,
}: {
  pharmacy: Pharmacy;
  onClose: () => void;
  onAdded: () => void;
  lang: Language;
}) {
  const [form, setForm] = useState({
    brand_name: '',
    generic_name: '',
    generic_salt: '',
    manufacturer: '',
    stock_status: 'In Stock' as 'In Stock' | 'Out of Stock',
    quantity: 0,
    mrp: 0,
    ptr: 0,
    ptc: 0,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.brand_name || !form.manufacturer) return;
    setSaving(true);
    const token = localStorage.getItem('pharma_token');

    try {
      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (res.ok) onAdded();
    } catch (err) {
      console.error('Add medicine failed:', err);
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">
            {lang === 'hi' ? 'नई दवा जोड़ें' : 'Add New Medicine'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.brand_name', lang)}*</label>
            <input
              type="text"
              value={form.brand_name}
              onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
              className="input-field"
              placeholder="e.g. Dolo 650"
            />
          </div>

          {pharmacy.is_hospital === 1 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.generic_name', lang)}</label>
              <input
                type="text"
                value={form.generic_name}
                onChange={(e) => setForm({ ...form, generic_name: e.target.value })}
                className="input-field"
                placeholder="e.g. Paracetamol"
              />
            </div>
          )}

          {pharmacy.is_hospital === 1 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.generic_salt', lang)}</label>
              <input
                type="text"
                value={form.generic_salt}
                onChange={(e) => setForm({ ...form, generic_salt: e.target.value })}
                className="input-field"
                placeholder="e.g. 650mg Tablet"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.manufacturer', lang)}*</label>
            <input
              type="text"
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              className="input-field"
              placeholder="e.g. Micro Labs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.quantity', lang)}</label>
              <input
                type="number"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.stock_status', lang)}</label>
              <select
                value={form.stock_status}
                onChange={(e) => setForm({ ...form, stock_status: e.target.value as any })}
                className="input-field"
              >
                <option value="In Stock">{t('public.in_stock', lang)}</option>
                <option value="Out of Stock">{t('public.out_of_stock', lang)}</option>
              </select>
            </div>
          </div>

          {pharmacy.is_hospital === 1 && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.mrp', lang)} (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: parseFloat(e.target.value) || 0 })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.ptr', lang)} (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.ptr}
                  onChange={(e) => setForm({ ...form, ptr: parseFloat(e.target.value) || 0 })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('public.ptc', lang)} (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.ptc}
                  onChange={(e) => setForm({ ...form, ptc: parseFloat(e.target.value) || 0 })}
                  className="input-field"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
            {saving ? 'Saving...' : t('admin.save', lang)}
          </button>
          <button onClick={onClose} className="btn-secondary flex-1">
            {t('admin.cancel', lang)}
          </button>
        </div>
      </div>
    </div>
  );
}
