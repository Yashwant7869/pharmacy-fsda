'use client';

import { useState, useEffect } from 'react';
import {
  Package,
  AlertTriangle,
  Clock,
  CheckCircle,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { Pharmacy, Language } from '@/types';
import { t } from '@/lib/i18n';
import { formatDate, daysSince } from '@/lib/utils';

export default function AdminDashboard() {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [stats, setStats] = useState({ total: 0, inStock: 0, outOfStock: 0 });
  const [lang, setLang] = useState<Language>('en');
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const data = localStorage.getItem('pharma_data');
    if (data) setPharmacy(JSON.parse(data));

    fetchStats();
  }, []);

  const fetchStats = async () => {
    const token = localStorage.getItem('pharma_token');
    const pharmacyData = localStorage.getItem('pharma_data');
    if (!pharmacyData) return;

    const pharmacy = JSON.parse(pharmacyData);
    try {
      const res = await fetch(`/api/stock?pharmacy_id=${pharmacy.id}&limit=1`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats({
          total: data.pagination.total,
          inStock: 0,
          outOfStock: 0,
        });
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const handleConfirmStock = async () => {
    const token = localStorage.getItem('pharma_token');
    if (!token || !pharmacy) return;

    setConfirming(true);
    try {
      const res = await fetch('/api/stock/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setConfirmed(true);
        // Update local data
        const updatedPharmacy = {
          ...pharmacy,
          last_stock_updated_at: new Date().toISOString(),
        };
        setPharmacy(updatedPharmacy);
        localStorage.setItem('pharma_data', JSON.stringify(updatedPharmacy));
        setTimeout(() => setConfirmed(false), 3000);
      }
    } catch (err) {
      console.error('Failed to confirm stock:', err);
    }
    setConfirming(false);
  };

  const daysSinceUpdate = daysSince(pharmacy?.last_stock_updated_at || null);
  const showWarning = daysSinceUpdate >= 7;

  return (
    <div className="max-w-6xl mx-auto">
      {/* Warning Banner */}
      {showWarning && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-800 mb-1">
                {t('admin.stock_warning', lang)}
              </h3>
              <p className="text-sm text-red-700 mb-3">
                Last updated {daysSinceUpdate} days ago ({formatDate(pharmacy?.last_stock_updated_at, lang)})
              </p>
              <button
                onClick={handleConfirmStock}
                disabled={confirming}
                className="btn-secondary text-sm bg-white border-red-300 text-red-700 hover:bg-red-50"
              >
                <RefreshCw className={`h-4 w-4 ${confirming ? 'animate-spin' : ''}`} />
                {t('admin.confirm_no_change', lang)}
              </button>
              {confirmed && (
                <span className="ml-3 text-sm text-green-700 flex items-center gap-1">
                  <CheckCircle className="h-4 w-4" /> Confirmed!
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {t('admin.dashboard', lang)}
        </h1>
        <p className="text-gray-600 mt-1">
          {pharmacy?.name || 'Loading...'}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={<Package className="h-6 w-6 text-blue-600" />}
          title={lang === 'hi' ? 'कुल दवाइयाँ' : 'Total Medicines'}
          value={stats.total.toString()}
          bgColor="bg-blue-50"
        />
        <StatCard
          icon={<TrendingUp className="h-6 w-6 text-emerald-600" />}
          title={lang === 'hi' ? 'स्टॉक अपडेट' : 'Stock Status'}
          value={formatDate(pharmacy?.last_stock_updated_at, lang)}
          bgColor="bg-emerald-50"
          small
        />
        <StatCard
          icon={<Clock className="h-6 w-6 text-purple-600" />}
          title={lang === 'hi' ? 'दिन से अपडेट नहीं' : 'Days Since Update'}
          value={daysSinceUpdate.toString()}
          bgColor={showWarning ? 'bg-red-50' : 'bg-purple-50'}
          highlight={showWarning}
        />
        <StatCard
          icon={<CheckCircle className="h-6 w-6 text-green-600" />}
          title={lang === 'hi' ? 'स्टेटस' : 'Status'}
          value={pharmacy?.status === 'active' ? (lang === 'hi' ? 'सक्रिय' : 'Active') : (lang === 'hi' ? 'रोका गया' : 'Paused')}
          bgColor={pharmacy?.status === 'active' ? 'bg-green-50' : 'bg-yellow-50'}
        />
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {lang === 'hi' ? 'त्वरित कार्य' : 'Quick Actions'}
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <QuickAction
            href="/admin/stock"
            title={lang === 'hi' ? 'स्टॉक मैनेजमेंट' : 'Stock Management'}
            description={lang === 'hi' ? 'दवाइयों का स्टॉक देखें और अपडेट करें' : 'View and update medicine stock'}
          />
          <QuickAction
            href="/admin/excel-import"
            title={lang === 'hi' ? 'एक्सेल इम्पोर्ट' : 'Excel Import'}
            description={lang === 'hi' ? 'Marg/Vyapar से 1-click import' : '1-click import from Marg/Vyapar'}
          />
          <QuickAction
            href="/admin/qr-poster"
            title={lang === 'hi' ? 'QR पोस्टर बनाएं' : 'Generate QR Poster'}
            description={lang === 'hi' ? 'काउंटर पर लगाने के लिए PDF' : 'Printable PDF for counter display'}
          />
        </div>
      </div>

      {/* Pharmacy Info */}
      {pharmacy && (
        <div className="card mt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {lang === 'hi' ? 'फार्मेसी जानकारी' : 'Pharmacy Information'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <InfoRow label={lang === 'hi' ? 'ड्रग लाइसेंस' : 'Drug License'} value={pharmacy.drug_license_no} />
            <InfoRow label={lang === 'hi' ? 'लाइसेंस धारक' : 'License Holder'} value={pharmacy.license_holder_name} />
            <InfoRow label={lang === 'hi' ? 'फार्मासिस्ट' : 'Pharmacist'} value={pharmacy.pharmacist_name} />
            <InfoRow label={lang === 'hi' ? 'रजिस्ट्रेशन नं.' : 'Reg. Number'} value={pharmacy.pharmacist_reg_no} />
            <InfoRow label={lang === 'hi' ? 'सबडोमेन' : 'Subdomain'} value={`${pharmacy.subdomain}.${process.env.NEXT_PUBLIC_APP_DOMAIN || 'yourdomain.com'}`} />
            <InfoRow label={lang === 'hi' ? 'प्रकार' : 'Type'} value={pharmacy.is_hospital ? (lang === 'hi' ? 'अस्पताल' : 'Hospital') : (lang === 'hi' ? 'रिटेल' : 'Retail')} />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  title,
  value,
  bgColor,
  highlight = false,
  small = false,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  bgColor: string;
  highlight?: boolean;
  small?: boolean;
}) {
  return (
    <div className={`rounded-xl border p-4 ${bgColor} ${highlight ? 'ring-2 ring-red-300' : ''}`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-sm text-gray-600">{title}</span>
      </div>
      <p className={`font-bold ${small ? 'text-sm' : 'text-2xl'} ${highlight ? 'text-red-700' : 'text-gray-900'}`}>
        {value}
      </p>
    </div>
  );
}

function QuickAction({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <a href={href} className="block p-4 rounded-lg border hover:border-primary-300 hover:bg-primary-50 transition-colors">
      <h3 className="font-medium text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-500">{description}</p>
    </a>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-gray-500">{label}:</span>{' '}
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}
