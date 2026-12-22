'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  UserCircle,
  Package,
  FileSpreadsheet,
  QrCode,
  LogOut,
  Menu,
  X,
  Globe,
} from 'lucide-react';
import { Language } from '@/types';
import { t } from '@/lib/i18n';

const navItems = [
  { href: '/admin', labelKey: 'admin.dashboard', icon: LayoutDashboard },
  { href: '/admin/profile', labelKey: 'admin.profile', icon: UserCircle },
  { href: '/admin/stock', labelKey: 'admin.stock_management', icon: Package },
  { href: '/admin/excel-import', labelKey: 'admin.excel_import', icon: FileSpreadsheet },
  { href: '/admin/qr-poster', labelKey: 'admin.qr_poster', icon: QrCode },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [pharmacy, setPharmacy] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lang, setLang] = useState<Language>('en');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (pathname === '/admin/login') {
      return;
    }

    const token = localStorage.getItem('pharma_token');
    const userData = localStorage.getItem('pharma_user');
    const pharmacyData = localStorage.getItem('pharma_data');

    if (!token) {
      router.push('/admin/login');
      return;
    }

    if (userData) setUser(JSON.parse(userData));
    if (pharmacyData) {
      setPharmacy(JSON.parse(pharmacyData));
      setLoading(false);
    } else {
      // Fetch pharmacy data from API if not in localStorage
      fetch('/api/pharmacy', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data: any) => {
          if (data.pharmacy) {
            setPharmacy(data.pharmacy);
            localStorage.setItem('pharma_data', JSON.stringify(data.pharmacy));
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [pathname, router]);

  const handleLogout = () => {
    localStorage.removeItem('pharma_token');
    localStorage.removeItem('pharma_user');
    localStorage.removeItem('pharma_data');
    router.push('/admin/login');
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r shadow-sm transform transition-transform lg:translate-x-0 lg:static lg:inset-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-2 p-4 border-b">
            <Globe className="h-6 w-6 text-primary-600" />
            <span className="font-bold text-gray-900 text-sm">
              {pharmacy?.name || 'Pharmacy Admin'}
            </span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {t(item.labelKey, lang)}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t space-y-3">
            <button
              onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
              className="btn-secondary w-full text-sm"
            >
              {t('lang.switch', lang)}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 w-full transition-colors"
            >
              <LogOut className="h-5 w-5" />
              {t('admin.logout', lang)}
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b px-4 py-3 flex items-center gap-4 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden text-gray-600"
          >
            {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">
              {user?.email || user?.phone}
            </span>
            {pharmacy && (
              <a
                href={`https://${pharmacy.subdomain}.${process.env.NEXT_PUBLIC_APP_DOMAIN || 'yourdomain.com'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary-600 hover:underline"
              >
                View Public Page →
              </a>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
