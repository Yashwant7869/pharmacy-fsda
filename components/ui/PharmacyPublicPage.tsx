'use client';

import { useState, useEffect, useCallback } from 'react';
import { Shield, Search, Clock, Download, AlertCircle, AlertTriangle, Calendar, MapPin, User, Award } from 'lucide-react';
import { Pharmacy, MedicineStock, Language } from '@/types';
import { t } from '@/lib/i18n';
import { formatDate, daysSince } from '@/lib/utils';

interface PharmacyPublicPageProps {
  pharmacyId: number;
  initialPharmacy?: Pharmacy | null;
}

export default function PharmacyPublicPage({ pharmacyId, initialPharmacy }: PharmacyPublicPageProps) {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(initialPharmacy || null);
  const [stock, setStock] = useState<MedicineStock[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [lang, setLang] = useState<Language>('en');
  const [loading, setLoading] = useState(true);

  const fetchPharmacy = useCallback(async () => {
    try {
      const res = await fetch(`/api/pharmacy/public?id=${pharmacyId}`);
      if (res.ok) {
        const data = await res.json();
        setPharmacy(data.pharmacy);
      }
    } catch (error) {
      console.error('Failed to fetch pharmacy:', error);
    }
  }, [pharmacyId]);

  const fetchStock = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        pharmacy_id: pharmacyId.toString(),
        page: page.toString(),
        limit: '50',
      });
      if (search) params.set('search', search);

      const res = await fetch(`/api/stock?${params}`);
      if (res.ok) {
        const data = await res.json();
        setStock(data.stock);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Failed to fetch stock:', error);
    }
  }, [pharmacyId, page, search]);

  useEffect(() => {
    if (!initialPharmacy) {
      fetchPharmacy();
    }
  }, [initialPharmacy, fetchPharmacy]);

  useEffect(() => {
    fetchStock();
    setLoading(false);
  }, [fetchStock]);

  if (loading && !pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Pharmacy Not Found</h1>
          <p className="text-gray-600">This pharmacy may have been paused or removed.</p>
        </div>
      </div>
    );
  }

  if (pharmacy.status === 'paused') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="card max-w-md text-center">
          <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {t('public.page_title', lang)}
          </h1>
          <p className="text-gray-600">
            This pharmacy&apos;s compliance page is temporarily paused.
          </p>
        </div>
      </div>
    );
  }

  const handleDownloadPDF = () => {
    window.print();
  };

  const daysSinceUpdate = daysSince(pharmacy.last_stock_updated_at);
  const showStockWarning = daysSinceUpdate >= 7;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Language Toggle */}
      <div className="fixed top-4 right-4 z-50 no-print">
        <button
          onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
          className="btn-secondary text-sm"
        >
          {t('lang.switch', lang)}
        </button>
      </div>

      {/* Compliance #2: Drug Licence & Premises Details */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-6">
          {/* Compliance Badge */}
          <div className="flex items-center gap-3 mb-3">
            <Shield className="h-6 w-6 text-emerald-600" />
            <span className="text-sm font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              {t('public.compliance_verified', lang)}
            </span>
            <span className="text-xs text-gray-400">
              {t('public.circular_ref', lang)}
            </span>
          </div>

          {/* Pharmacy Name */}
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
            {pharmacy.name}
          </h1>

          {/* Licence Details Grid */}
          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            <div className="flex items-start gap-2">
              <Award className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <span className="text-xs text-gray-500">{t('public.drug_license', lang)}</span>
                <p className="font-semibold text-gray-900">{pharmacy.drug_license_no}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Award className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <span className="text-xs text-gray-500">{t('public.license_form', lang)}</span>
                <p className="font-semibold text-gray-900">Form {pharmacy.license_form_type}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <span className="text-xs text-gray-500">{t('public.license_issue_date', lang)}</span>
                <p className="font-semibold text-gray-900">{formatDate(pharmacy.license_issue_date, lang)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <span className="text-xs text-gray-500">{t('public.license_expiry_date', lang)}</span>
                <p className="font-semibold text-gray-900">{formatDate(pharmacy.license_expiry_date, lang)}</p>
              </div>
            </div>
          </div>

          {/* License Holder & Proprietor */}
          <div className="flex flex-wrap gap-4 text-sm mb-3">
            <div>
              <span className="text-gray-500">{t('public.license_holder', lang)}:</span>{' '}
              <span className="font-semibold text-gray-900">{pharmacy.license_holder_name}</span>
            </div>
            {pharmacy.proprietor_name && (
              <div>
                <span className="text-gray-500">{t('public.proprietor', lang)}:</span>{' '}
                <span className="font-semibold text-gray-900">{pharmacy.proprietor_name}</span>
                <span className="text-xs text-gray-500 ml-1">({pharmacy.proprietor_designation})</span>
              </div>
            )}
          </div>

          {/* Address */}
          <div className="flex items-start gap-2 text-sm">
            <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
            <div>
              <span className="text-xs text-gray-500">{t('public.licensed_address', lang)}</span>
              <p className="text-gray-700">{pharmacy.address}</p>
              <p className="text-xs text-gray-500">{pharmacy.licensed_premises_type}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Compliance #3: Pharmacist Credentials */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <User className="h-5 w-5 text-primary-600" />
            {t('public.pharmacist', lang)}
          </h2>
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {/* Pharmacist Photo */}
            {pharmacy.pharmacist_photo_url ? (
              <img
                src={pharmacy.pharmacist_photo_url}
                alt={pharmacy.pharmacist_name}
                className="w-24 h-24 rounded-lg object-cover border-2 border-emerald-200"
              />
            ) : (
              <div className="w-24 h-24 rounded-lg bg-emerald-100 flex items-center justify-center">
                <span className="text-3xl font-bold text-emerald-700">
                  {pharmacy.pharmacist_name.charAt(0)}
                </span>
              </div>
            )}
            
            {/* Pharmacist Details */}
            <div className="flex-1">
              <p className="text-xl font-semibold text-gray-900">{pharmacy.pharmacist_name}</p>
              {pharmacy.pharmacist_qualification && (
                <p className="text-sm text-gray-600">
                  <span className="text-gray-500">{t('public.pharmacist_qualification', lang)}:</span>{' '}
                  <span className="font-medium">{pharmacy.pharmacist_qualification}</span>
                </p>
              )}
              <p className="text-sm text-gray-600">
                <span className="text-gray-500">{t('public.reg_number', lang)}:</span>{' '}
                <span className="font-mono font-medium">{pharmacy.pharmacist_reg_no}</span>
              </p>
              <p className="text-sm text-gray-600">
                <span className="text-gray-500">{t('public.pharmacist_council', lang)}:</span>{' '}
                <span className="font-medium">{pharmacy.pharmacist_council}</span>
              </p>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                <span>
                  <span className="text-gray-500">{t('public.duty_timings', lang)}:</span>{' '}
                  <span className="font-medium">{pharmacy.pharmacist_duty_start} - {pharmacy.pharmacist_duty_end}</span>
                </span>
                <span>
                  <span className="text-gray-500">{t('public.duty_days', lang)}:</span>{' '}
                  <span className="font-medium">{pharmacy.pharmacist_duty_days}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Compliance #4: Weekly Stock Update Status */}
        <div className="mt-4">
          <div className={`flex items-center justify-between p-4 rounded-lg ${showStockWarning ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'}`}>
            <div className="flex items-center gap-3">
              {showStockWarning ? (
                <AlertTriangle className="h-5 w-5 text-red-600" />
              ) : (
                <Clock className="h-5 w-5 text-blue-600" />
              )}
              <div>
                <span className={`text-sm font-medium ${showStockWarning ? 'text-red-800' : 'text-blue-800'}`}>
                  {t('public.last_updated', lang)}:
                </span>
                <span className={`ml-2 font-semibold ${showStockWarning ? 'text-red-700' : 'text-blue-700'}`}>
                  {formatDate(pharmacy.last_stock_updated_at, lang)}
                </span>
                {showStockWarning && (
                  <span className="ml-2 text-xs text-red-600">
                    ({t('public.stock_update_required', lang)})
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Download Button */}
        <div className="mt-4 no-print">
          <button onClick={handleDownloadPDF} className="btn-secondary text-sm">
            <Download className="h-4 w-4" />
            {t('public.download_compliance_pdf', lang)}
          </button>
        </div>

        {/* Search Bar */}
        <div className="mt-6 no-print">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder={t('public.search_medicines', lang)}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="input-field pl-10"
            />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {total} {lang === 'hi' ? 'दवाइयाँ' : 'medicines'} found
          </p>
        </div>

        {/* Compliance #6: Stock Table with Hospital Pricing */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.brand_name', lang)}</th>
                {pharmacy.is_hospital === 1 && (
                  <>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.generic_name', lang)}</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.generic_salt', lang)}</th>
                  </>
                )}
                <th className="text-left py-3 px-4 font-semibold text-gray-700">{t('public.manufacturer', lang)}</th>
                {pharmacy.is_hospital === 1 && (
                  <>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">{t('public.mrp', lang)}</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">{t('public.ptr', lang)}</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">{t('public.ptc', lang)}</th>
                  </>
                )}
                <th className="text-center py-3 px-4 font-semibold text-gray-700">{t('public.stock_status', lang)}</th>
              </tr>
            </thead>
            <tbody>
              {stock.length === 0 ? (
                <tr>
                  <td colSpan={pharmacy.is_hospital === 1 ? 7 : 3} className="py-8 text-center text-gray-500">
                    {search ? 'No medicines found' : 'No stock data available'}
                  </td>
                </tr>
              ) : (
                stock.map((med) => (
                  <tr key={med.id} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4 font-medium text-gray-900">{med.brand_name}</td>
                    {pharmacy.is_hospital === 1 && (
                      <>
                        <td className="py-3 px-4 text-gray-600">{med.generic_name || '-'}</td>
                        <td className="py-3 px-4 text-gray-600">{med.generic_salt || '-'}</td>
                      </>
                    )}
                    <td className="py-3 px-4 text-gray-600">{med.manufacturer}</td>
                    {pharmacy.is_hospital === 1 && (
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
                      <span className={med.stock_status === 'In Stock' ? 'badge-green' : 'badge-red'}>
                        {med.stock_status === 'In Stock' ? t('public.in_stock', lang) : t('public.out_of_stock', lang)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6 no-print">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              ← Prev
            </button>
            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Compliance #7: Penalty Warning Footer */}
      <footer className="border-t bg-white mt-12 py-6">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-sm text-gray-500 mb-2">
            {t('public.scan_to_verify', lang)}
          </p>
          <p className="text-xs text-gray-400 italic mb-4">
            {t('public.penalty_notice', lang)}
          </p>
          <p className="text-xs text-gray-400">
            <a href="https://websyntics.com" target="_blank" rel="noopener noreferrer" className="hover:text-primary-600">
              {t('app.powered_by', lang)}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
