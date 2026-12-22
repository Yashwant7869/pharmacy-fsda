'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound, LogOut, Menu, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { LanguageToggle } from '@/components/ui/basics';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';
import type { Language } from '@/types';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export default function Sidebar({
  portal,
  title,
  subtitle,
  items,
  lang,
  onToggleLang,
}: {
  portal: 'owner' | 'superadmin';
  title: string;
  subtitle?: string;
  items: NavItem[];
  lang: Language;
  onToggleLang: () => void;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const base = portal === 'owner' ? '/admin' : '/superadmin';

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST', body: { portal } }).catch(() => {});
    // A full load clears any account data held in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${base}/login`);
  };

  const link = 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium';

  return (
    <>
      <header className="no-print flex items-center justify-between border-b bg-white px-4 py-3 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-6 w-6" />
        </button>
        <span className="truncate font-semibold">{title}</span>
        <LanguageToggle lang={lang} onToggle={onToggleLang} />
      </header>
      {open && <div className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-white transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between border-b p-4">
          <div className="flex min-w-0 items-center gap-2">
            <ShieldCheck className="h-7 w-7 shrink-0 text-primary-600" aria-hidden />
            <div className="min-w-0">
              <p className="truncate font-semibold">{title}</p>
              {subtitle && <p className="truncate text-xs text-gray-500">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map(({ href, label, icon: Icon }) => {
            const active = href === base ? pathname === base : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`${link} ${active ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t p-3">
          <LanguageToggle lang={lang} onToggle={onToggleLang} className="hidden w-full lg:inline-flex" />
          <Link href={`${base}/password`} className={`${link} text-gray-600 hover:bg-gray-50`}>
            <KeyRound className="h-5 w-5" aria-hidden />
            {t('admin.change_password', lang)}
          </Link>
          <button type="button" onClick={logout} className={`${link} w-full text-red-600 hover:bg-red-50`}>
            <LogOut className="h-5 w-5" aria-hidden />
            {t('admin.logout', lang)}
          </button>
        </div>
      </aside>
    </>
  );
}
