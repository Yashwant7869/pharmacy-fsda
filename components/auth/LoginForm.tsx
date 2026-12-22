'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Alert, Field, LanguageToggle } from '@/components/ui/basics';
import { api, errorMessage } from '@/lib/client/api';
import { useLang } from '@/lib/client/hooks';
import { t } from '@/lib/i18n';

export default function LoginForm({ portal }: { portal: 'owner' | 'superadmin' }) {
  const router = useRouter();
  const [lang, toggleLang] = useLang();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const base = portal === 'owner' ? '/admin' : '/superadmin';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { mustChangePassword } = await api<{ mustChangePassword: boolean }>('/api/auth/login', {
        method: 'POST',
        body: { portal, identifier, password },
      });
      router.replace(mustChangePassword ? `${base}/password` : base);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <LanguageToggle lang={lang} onToggle={toggleLang} className="fixed right-4 top-4" />
      <div className="card w-full max-w-md">
        <div className="mb-6 text-center">
          <ShieldCheck className="mx-auto mb-2 h-10 w-10 text-primary-600" aria-hidden />
          <h1 className="text-xl font-bold">
            {portal === 'owner' ? 'Pharmacy' : 'Super Admin'} {t('admin.login', lang)}
          </h1>
          <p className="text-sm text-gray-500">{t('app.title', lang)}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <Field label={t('admin.email_or_phone', lang)} required>
            {(id) => (
              <input
                id={id}
                className="input-field"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                required
              />
            )}
          </Field>
          <Field label={t('admin.password', lang)} required>
            {(id) => (
              <input
                id={id}
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            )}
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? t('common.loading', lang) : t('admin.login', lang)}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-gray-500">
          {portal === 'owner'
            ? lang === 'hi'
              ? 'पासवर्ड भूल गए? वेबसिंटिक्स सपोर्ट से नया अस्थायी पासवर्ड लें।'
              : 'Forgot your password? Ask Websyntics support for a new temporary password.'
            : 'Lost access? Run the create-admin script (see README).'}
        </p>
        {portal === 'owner' && (
          <p className="mt-2 text-center text-xs">
            <Link href="/privacy" className="text-gray-500 underline">Privacy</Link>
          </p>
        )}
      </div>
    </main>
  );
}
