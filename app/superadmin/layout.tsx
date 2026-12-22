'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, Globe, LayoutDashboard } from 'lucide-react';
import Sidebar from '@/components/shell/Sidebar';
import { Alert, Spinner } from '@/components/ui/basics';
import { useLang, useResource } from '@/lib/client/hooks';
import type { SessionInfo } from '@/types';

const BARE_PAGES = ['/superadmin/login', '/superadmin/password'];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [lang, toggleLang] = useLang();
  const bare = BARE_PAGES.includes(pathname);
  const { data, error } = useResource<{ user: SessionInfo }>(bare ? null : '/api/auth/me?portal=superadmin');
  const mustChange = data?.user.mustChangePassword;

  // An ended session is handled by api(), which goes to the login page.
  useEffect(() => {
    if (!bare && mustChange) router.replace('/superadmin/password');
  }, [bare, mustChange, router]);

  if (bare) return <>{children}</>;
  if (error && error.status !== 401) {
    return (
      <main className="mx-auto max-w-md p-8">
        <Alert>{error.message}</Alert>
      </main>
    );
  }
  if (!data || mustChange) return <Spinner />;

  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar
        portal="superadmin"
        title="Websyntics Admin"
        subtitle={data.user.email ?? data.user.phone ?? undefined}
        lang={lang}
        onToggleLang={toggleLang}
        items={[
          { href: '/superadmin', label: 'Dashboard', icon: LayoutDashboard },
          { href: '/superadmin/pharmacies', label: 'Pharmacies', icon: Building2 },
          { href: '/superadmin/custom-domain', label: 'Custom domains', icon: Globe },
        ]}
      />
      <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
