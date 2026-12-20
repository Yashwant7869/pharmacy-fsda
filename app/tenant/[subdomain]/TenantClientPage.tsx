'use client';

import { useState, useEffect } from 'react';
import PharmacyPublicPage from '@/components/ui/PharmacyPublicPage';
import { Pharmacy } from '@/types';
import { AlertCircle } from 'lucide-react';

interface TenantClientPageProps {
  subdomain: string;
}

export default function TenantClientPage({ subdomain }: TenantClientPageProps) {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPharmacy() {
      try {
        const res = await fetch(`/api/pharmacy/public?subdomain=${subdomain}`);
        if (!res.ok) {
          if (res.status === 404) {
            setError('Pharmacy not found');
          } else {
            setError('Failed to load pharmacy data');
          }
          setLoading(false);
          return;
        }
        const data = await res.json();
        setPharmacy(data.pharmacy);
      } catch (err) {
        setError('Network error');
      }
      setLoading(false);
    }

    fetchPharmacy();
  }, [subdomain]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading pharmacy details...</p>
        </div>
      </div>
    );
  }

  if (error || !pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="card max-w-md text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Pharmacy Not Found</h1>
          <p className="text-gray-600 mb-4">
            {error || 'This pharmacy does not exist or has been removed.'}
          </p>
          <p className="text-sm text-gray-500">
            Subdomain: <code className="bg-gray-100 px-2 py-0.5 rounded">{subdomain}</code>
          </p>
        </div>
      </div>
    );
  }

  return <PharmacyPublicPage pharmacyId={pharmacy.id} initialPharmacy={pharmacy} />;
}
