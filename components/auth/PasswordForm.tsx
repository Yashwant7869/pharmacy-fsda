'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { Alert, Field, LanguageToggle } from '@/components/ui/basics';
import { ClientError, api, errorMessage } from '@/lib/client/api';
import { useLang, useResource } from '@/lib/client/hooks';
import { t } from '@/lib/i18n';
import { passwordProblem } from '@/lib/validation';
import type { SessionInfo } from '@/types';

export default function PasswordForm({ portal }: { portal: 'owner' | 'superadmin' }) {
  const router = useRouter();
  const [lang, toggleLang] = useLang();
  const base = portal === 'owner' ? '/admin' : '/superadmin';
  const { data } = useResource<{ user: SessionInfo }>(`/api/auth/me?portal=${portal}`);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', repeat: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const forced = data?.user.mustChangePassword ?? false;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found: Record<string, string> = {};
    const problem = passwordProblem(form.newPassword);
    if (problem) found.newPassword = problem;
    if (form.newPassword !== form.repeat) found.repeat = 'Passwords do not match';
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await api('/api/auth/password', {
        method: 'POST',
        body: { portal, currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      router.replace(base);
    } catch (e) {
      if (e instanceof ClientError && Object.keys(e.fields).length) setErrors(e.fields);
      else setFailure(errorMessage(e));
      setBusy(false);
    }
  };

  const input = (key: keyof typeof form, label: string, autoComplete: string, hint?: string) => (
    <Field label={label} error={errors[key]} hint={hint} required>
      {(id) => (
        <input
          id={id}
          type="password"
          className="input-field"
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          autoComplete={autoComplete}
          required
        />
      )}
    </Field>
  );

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <LanguageToggle lang={lang} onToggle={toggleLang} className="fixed right-4 top-4" />
      <div className="card w-full max-w-md">
        <div className="mb-4 text-center">
          <KeyRound className="mx-auto mb-2 h-10 w-10 text-primary-600" aria-hidden />
          <h1 className="text-xl font-bold">{t('admin.change_password', lang)}</h1>
        </div>
        {forced && (
          <div className="mb-4">
            <Alert kind="info">
              {lang === 'hi'
                ? 'जारी रखने के लिए अपने अस्थायी पासवर्ड की जगह नया पासवर्ड चुनें।'
                : 'Choose your own password to replace the temporary one before continuing.'}
            </Alert>
          </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          {failure && <Alert>{failure}</Alert>}
          {input('currentPassword', forced ? 'Temporary password' : 'Current password', 'current-password')}
          {input('newPassword', 'New password', 'new-password', 'At least 8 characters with letters and numbers')}
          {input('repeat', 'Repeat new password', 'new-password')}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? t('common.loading', lang) : t('admin.save', lang)}
          </button>
          {!forced && (
            <button type="button" className="btn-secondary w-full" onClick={() => router.push(base)}>
              {t('admin.cancel', lang)}
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
