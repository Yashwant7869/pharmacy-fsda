'use client';

import { useState, useEffect } from 'react';
import { Building2, Globe, TrendingUp, AlertTriangle } from 'lucide-react';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    paused: 0,
    hospitals: 0,
    dedicated: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const token = localStorage.getItem('superadmin_token');
    try {
      const res = await fetch('/api/superadmin/pharmacies?limit=1', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats((prev) => ({ ...prev, total: data.pagination.total }));
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Super Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage pharmacies and compliance</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<Building2 className="h-6 w-6 text-blue-600" />} title="Total Pharmacies" value={stats.total.toString()} color="blue" />
        <StatCard icon={<TrendingUp className="h-6 w-6 text-green-600" />} title="Active" value={stats.active.toString()} color="green" />
        <StatCard icon={<AlertTriangle className="h-6 w-6 text-yellow-600" />} title="Paused" value={stats.paused.toString()} color="yellow" />
        <StatCard icon={<Globe className="h-6 w-6 text-purple-600" />} title="Custom Domains" value={stats.dedicated.toString()} color="purple" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <a href="/superadmin/pharmacies" className="block p-4 rounded-lg border hover:border-primary-300 hover:bg-primary-50 transition-colors">
              <h3 className="font-medium text-gray-900">Onboard New Pharmacy</h3>
              <p className="text-sm text-gray-500 mt-1">Add pharmacy, assign subdomain, create owner account</p>
            </a>
            <a href="/superadmin/custom-domain" className="block p-4 rounded-lg border hover:border-primary-300 hover:bg-primary-50 transition-colors">
              <h3 className="font-medium text-gray-900">Setup Custom Domain</h3>
              <p className="text-sm text-gray-500 mt-1">Configure dedicated domain for hospital clients</p>
            </a>
            <a href="/superadmin/pharmacies" className="block p-4 rounded-lg border hover:border-primary-300 hover:bg-primary-50 transition-colors">
              <h3 className="font-medium text-gray-900">Manage Subscriptions</h3>
              <p className="text-sm text-gray-500 mt-1">Activate/Pause pharmacy subscriptions</p>
            </a>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">System Info</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Platform</span>
              <span className="font-medium">Cloudflare Pages + D1 + R2</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Hosting Cost</span>
              <span className="font-medium text-green-600">₹0/month</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Free Custom Domains</span>
              <span className="font-medium">100 (Cloudflare for SaaS)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">D1 Storage Used</span>
              <span className="font-medium">5 GB free tier</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">R2 Storage Used</span>
              <span className="font-medium">10 GB free tier</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Compliance Circular</span>
              <span className="font-medium text-xs">FSDA/OC/2026-27/3208</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, color }: { icon: React.ReactNode; title: string; value: string; color: string }) {
  const bgColors: Record<string, string> = {
    blue: 'bg-blue-50',
    green: 'bg-green-50',
    yellow: 'bg-yellow-50',
    purple: 'bg-purple-50',
  };

  return (
    <div className={`rounded-xl border p-4 ${bgColors[color] || 'bg-gray-50'}`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-sm text-gray-600">{title}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
