'use client';

import { useEffect, useId, useRef } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Info, Loader2, X } from 'lucide-react';
import { t } from '@/lib/i18n';
import type { Language, Pagination as PageInfo } from '@/types';

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-gray-500">
      <Loader2 className="h-6 w-6 animate-spin text-primary-600" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

const ALERTS = {
  error: { icon: AlertCircle, box: 'bg-red-50 border-red-200 text-red-800' },
  success: { icon: CheckCircle2, box: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  warning: { icon: AlertCircle, box: 'bg-amber-50 border-amber-200 text-amber-900' },
  info: { icon: Info, box: 'bg-blue-50 border-blue-200 text-blue-800' },
};

export function Alert({ kind = 'error', children }: { kind?: keyof typeof ALERTS; children: React.ReactNode }) {
  const { icon: Icon, box } = ALERTS[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded-lg border p-3 text-sm ${box}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function Field({
  label,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children(id)}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="w-[min(42rem,calc(100vw-2rem))] max-h-[90vh] rounded-xl p-0 shadow-xl backdrop:bg-black/40"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-5 py-3">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-gray-500 hover:bg-gray-100">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Pager({ pagination, onPage, lang }: { pagination?: PageInfo; onPage: (page: number) => void; lang: Language }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages } = pagination;
  return (
    <nav className="no-print mt-4 flex items-center justify-center gap-3" aria-label="Pagination">
      <button type="button" className="btn-secondary text-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft className="h-4 w-4" aria-hidden /> {t('common.prev', lang)}
      </button>
      <span className="text-sm text-gray-600">{page} / {totalPages}</span>
      <button type="button" className="btn-secondary text-sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        {t('common.next', lang)} <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}

export function LanguageToggle({ lang, onToggle, className = '' }: { lang: Language; onToggle: () => void; className?: string }) {
  return (
    <button type="button" onClick={onToggle} className={`btn-secondary text-sm ${className}`} lang={lang === 'en' ? 'hi' : 'en'}>
      {t('lang.switch', lang)}
    </button>
  );
}
