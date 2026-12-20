'use client';

import { useState, useEffect } from 'react';
import PharmacyPublicPage from '@/components/ui/PharmacyPublicPage';
import { Pharmacy } from '@/types';
import { AlertCircle } from 'lucide-react';

interface TenantDomainClientPageProps {
  host: string;
}

export default function TenantDomainClientPage({ host }: TenantDomainClientPageProps) {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPharmacy() {
      try {
        const res = await fetch(`/api/pharmacy/public?host=${host}`);
        if (!res.ok) {
          if (res.status === 404) {
            setError('Pharmacy not found on this domain');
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
  }, [host]);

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
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Domain Not Configured</h1>
          <p className="text-gray-600 mb-4">
            {error || 'No pharmacy is configured for this domain.'}
          </p>
          <p className="text-sm text-gray-500">
            Domain: <code className="bg-gray-100 px-2 py-0.5 rounded">{host}</code>
          </p>
        </div>
      </div>
    );
  }

  return <PharmacyPublicPage pharmacyId={pharmacy.id} initialPharmacy={pharmacy} />;
}
