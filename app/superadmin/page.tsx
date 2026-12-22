'use client';

import Link from 'next/link';
import { AlertTriangle, Building2, CheckCircle2, Globe, PauseCircle, Plus } from 'lucide-react';
import { Alert, Spinner } from '@/components/ui/basics';
import { useResource } from '@/lib/client/hooks';

interface Stats {
  total: number;
  active: number;
  paused: number;
  domains: number;
  overdue: number;
}

export default function SuperAdminDashboard() {
  const { data, error } = useResource<{ stats: Stats }>('/api/superadmin/pharmacies?page=1');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link href="/superadmin/pharmacies?new=1" className="btn-primary text-sm">
          <Plus className="h-4 w-4" aria-hidden /> Onboard pharmacy
        </Link>
      </div>
      {error && <Alert>{error.message}</Alert>}
      {!data ? (
        !error && <Spinner />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Pharmacies', value: data.stats.total, icon: Building2, color: 'text-primary-600' },
            { label: 'Active', value: data.stats.active, icon: CheckCircle2, color: 'text-emerald-600' },
            { label: 'Paused', value: data.stats.paused, icon: PauseCircle, color: 'text-amber-600' },
            { label: 'Custom domains', value: data.stats.domains, icon: Globe, color: 'text-violet-600' },
            { label: 'Stock overdue', value: data.stats.overdue, icon: AlertTriangle, color: 'text-red-600' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card">
              <Icon className={`h-6 w-6 ${color}`} aria-hidden />
              <p className="mt-2 text-2xl font-bold">{value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      )}
      <section className="card text-sm text-gray-600">
        <h2 className="mb-2 font-semibold text-gray-900">Operations</h2>
        <ul className="list-inside list-disc space-y-1">
          <li>Hosted on Cloudflare Workers with a D1 database and R2 photo storage.</li>
          <li>Follow up with pharmacies whose stock is overdue: the circular requires weekly updates.</li>
          <li>Reset an owner&apos;s password from the pharmacy list; they must change it at next login.</li>
        </ul>
      </section>
    </div>
  );
}
