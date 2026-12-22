'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { FileSpreadsheet, LayoutDashboard, Package, QrCode, UserCircle } from 'lucide-react';
import Sidebar from '@/components/shell/Sidebar';
import { OwnerContext } from '@/components/admin/OwnerContext';
import { Alert, Spinner } from '@/components/ui/basics';
import { useLang, useResource } from '@/lib/client/hooks';
import { t } from '@/lib/i18n';
import type { OwnerMe } from '@/types';

const BARE_PAGES = ['/admin/login', '/admin/password'];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [lang, toggleLang] = useLang();
  const bare = BARE_PAGES.includes(pathname);
  const { data, error, reload } = useResource<OwnerMe>(bare ? null : '/api/pharmacy');

  // An ended session is handled by api(), which goes to the login page.
  useEffect(() => {
    if (!bare && error?.code === 'password_change_required') router.replace('/admin/password');
  }, [bare, error, router]);

  if (bare) return <>{children}</>;

  if (!data) {
    if (error && error.status !== 401 && error.code !== 'password_change_required') {
      return (
        <main className="mx-auto max-w-md p-8 text-center">
          <Alert>{error.message}</Alert>
          <button type="button" className="btn-primary mt-4" onClick={reload}>
            {t('common.retry', lang)}
          </button>
        </main>
      );
    }
    return <Spinner label={t('common.loading', lang)} />;
  }

  return (
    <OwnerContext.Provider value={{ ...data, lang, reload }}>
      <div className="min-h-screen lg:pl-64">
        <Sidebar
          portal="owner"
          title={data.pharmacy.name}
          subtitle={data.user.phone ?? data.user.email ?? undefined}
          lang={lang}
          onToggleLang={toggleLang}
          items={[
            { href: '/admin', label: t('admin.dashboard', lang), icon: LayoutDashboard },
            { href: '/admin/profile', label: t('admin.profile', lang), icon: UserCircle },
            { href: '/admin/stock', label: t('admin.stock_management', lang), icon: Package },
            { href: '/admin/excel-import', label: t('admin.excel_import', lang), icon: FileSpreadsheet },
            { href: '/admin/qr-poster', label: t('admin.qr_poster', lang), icon: QrCode },
          ]}
        />
        <main className="mx-auto max-w-5xl p-4 sm:p-6">
          {data.pharmacy.status === 'paused' && (
            <div className="mb-4">
              <Alert kind="warning">
                {lang === 'hi'
                  ? 'आपका सार्वजनिक पेज अभी बंद है। कृपया वेबसिंटिक्स सपोर्ट से संपर्क करें।'
                  : 'Your public page is paused. Contact Websyntics support.'}
              </Alert>
            </div>
          )}
          {children}
        </main>
      </div>
    </OwnerContext.Provider>
  );
}
