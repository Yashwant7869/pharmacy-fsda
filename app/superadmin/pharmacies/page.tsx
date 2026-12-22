'use client';

import { useState } from 'react';
import { ExternalLink, KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import PharmacyFields, { toPharmacyForm } from '@/components/pharmacy/PharmacyFields';
import Credentials from '@/components/superadmin/Credentials';
import { Alert, Field, Modal, Pager, Spinner } from '@/components/ui/basics';
import { ClientError, api, errorMessage, pageUrl } from '@/lib/client/api';
import { useDebounced, useResource } from '@/lib/client/hooks';
import { daysSince, formatDate, isStockOverdue } from '@/lib/dates';
import type { AdminPharmacyRow, Pagination } from '@/types';

type Dialog = { type: 'new' } | { type: 'edit' | 'login' | 'delete'; pharmacy: AdminPharmacyRow } | null;

export default function SuperAdminPharmaciesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('new') ? { type: 'new' } : null,
  );
  const [failure, setFailure] = useState('');
  const query = useDebounced(search.trim());
  const params = new URLSearchParams({ page: String(page), search: query, status });
  const { data, error, reload } = useResource<{ pharmacies: AdminPharmacyRow[]; pagination: Pagination }>(
    `/api/superadmin/pharmacies?${params}`,
  );

  const toggleStatus = async (p: AdminPharmacyRow) => {
    const next = p.status === 'active' ? 'paused' : 'active';
    if (next === 'paused' && !window.confirm(`Pause ${p.name}? Its public page will be hidden.`)) return;
    setFailure('');
    try {
      await api(`/api/superadmin/pharmacies/${p.id}`, { method: 'PUT', body: { status: next } });
      reload();
    } catch (e) {
      setFailure(errorMessage(e));
    }
  };

  const close = () => setDialog(null);
  const saved = () => {
    close();
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Pharmacies</h1>
        <button type="button" className="btn-primary text-sm" onClick={() => setDialog({ type: 'new' })}>
          <Plus className="h-4 w-4" aria-hidden /> Onboard pharmacy
        </button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            type="search"
            className="input-field pl-10"
            placeholder="Search by name, subdomain, licence or domain"
            aria-label="Search pharmacies"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="input-field sm:w-40"
          aria-label="Status filter"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
        </select>
      </div>

      {(failure || error) && <Alert>{failure || error?.message}</Alert>}
      {!data ? (
        !error && <Spinner />
      ) : (
        <>
          <p className="text-sm text-gray-500">{data.pagination.total} pharmacies</p>
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="px-3 py-2">Pharmacy</th>
                  <th className="px-3 py-2">Owner login</th>
                  <th className="px-3 py-2">Stock updated</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.pharmacies.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">No pharmacies found.</td>
                  </tr>
                )}
                {data.pharmacies.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2">
                      <p className="font-medium">
                        {p.name} {p.is_hospital === 1 && <span className="badge bg-violet-100 text-violet-800">Hospital</span>}
                      </p>
                      <a
                        href={pageUrl(p.public_url, p.subdomain)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 break-all text-xs text-primary-700"
                      >
                        {pageUrl(p.public_url, p.subdomain).replace(/^https?:\/\//, '')}
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                      <p className="text-xs text-gray-500">{p.drug_license_no}</p>
                    </td>
                    <td className="px-3 py-2 text-gray-600">
                      {p.owner_phone ?? p.owner_email ?? <span className="text-red-600">No login</span>}
                    </td>
                    <td className="px-3 py-2">
                      <span className={isStockOverdue(p.last_stock_updated_at) ? 'text-red-600' : 'text-gray-600'}>
                        {daysSince(p.last_stock_updated_at) === null ? 'Never' : formatDate(p.last_stock_updated_at)}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => toggleStatus(p)} className={p.status === 'active' ? 'badge-green' : 'badge-yellow'} title="Change status">
                        {p.status === 'active' ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button type="button" className="p-1.5 text-gray-500 hover:text-primary-600" onClick={() => setDialog({ type: 'edit', pharmacy: p })} aria-label={`Edit ${p.name}`} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" className="p-1.5 text-gray-500 hover:text-primary-600" onClick={() => setDialog({ type: 'login', pharmacy: p })} aria-label={`Reset login for ${p.name}`} title="Reset owner password">
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button type="button" className="p-1.5 text-gray-500 hover:text-red-600" onClick={() => setDialog({ type: 'delete', pharmacy: p })} aria-label={`Delete ${p.name}`} title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager pagination={data.pagination} onPage={setPage} lang="en" />
        </>
      )}

      {dialog?.type === 'new' && <OnboardModal onClose={close} onDone={reload} />}
      {dialog?.type === 'edit' && <EditModal pharmacy={dialog.pharmacy} onClose={close} onSaved={saved} />}
      {dialog?.type === 'login' && <LoginModal pharmacy={dialog.pharmacy} onClose={close} onDone={reload} />}
      {dialog?.type === 'delete' && <DeleteModal pharmacy={dialog.pharmacy} onClose={close} onDeleted={saved} />}
    </div>
  );
}

/** Field errors and the message for a failed save. */
function useFormErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  return {
    errors,
    message,
    clear: () => {
      setErrors({});
      setMessage('');
    },
    fail: (e: unknown) => {
      if (e instanceof ClientError) setErrors(e.fields);
      setMessage(errorMessage(e));
    },
  };
}

function OnboardModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState(() => toPharmacyForm());
  const [owner, setOwner] = useState({ owner_phone: '', owner_email: '', owner_password: '' });
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ login: string; temporaryPassword: string; publicUrl: string | null } | null>(null);
  const { errors, message, clear, fail } = useFormErrors();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    clear();
    try {
      setCreated(await api('/api/superadmin/pharmacies', { method: 'POST', body: { ...form, ...owner } }));
      onDone();
    } catch (e) {
      fail(e);
    }
    setBusy(false);
  };

  const ownerInput = (key: keyof typeof owner, label: string, type: string, hint?: string) => (
    <Field label={label} error={errors[key]} hint={hint}>
      {(id) => (
        <input id={id} type={type} className="input-field" value={owner[key]} autoComplete="off" onChange={(e) => setOwner({ ...owner, [key]: e.target.value })} />
      )}
    </Field>
  );

  return (
    <Modal title={created ? 'Pharmacy onboarded' : 'Onboard pharmacy'} onClose={onClose}>
      {created ? (
        <div className="space-y-4">
          <Credentials login={created.login} password={created.temporaryPassword} url={created.publicUrl} />
          <button type="button" className="btn-primary w-full" onClick={onClose}>Done</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <PharmacyFields form={form} onChange={setForm} errors={errors} lang="en" admin isNew />
          <fieldset className="space-y-3">
            <legend className="mb-2 text-base font-semibold">Owner login</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {ownerInput('owner_phone', 'Mobile number', 'tel', '10-digit Indian mobile')}
              {ownerInput('owner_email', 'Email', 'email')}
              {ownerInput('owner_password', 'Temporary password', 'text', 'Leave blank to generate one')}
            </div>
          </fieldset>
          {message && <Alert>{message}</Alert>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Create pharmacy'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function EditModal({ pharmacy, onClose, onSaved }: { pharmacy: AdminPharmacyRow; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState(() => toPharmacyForm(pharmacy));
  const [busy, setBusy] = useState(false);
  const { errors, message, clear, fail } = useFormErrors();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    clear();
    try {
      await api(`/api/superadmin/pharmacies/${pharmacy.id}`, { method: 'PUT', body: form });
      onSaved();
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };

  return (
    <Modal title={`Edit ${pharmacy.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-6">
        <PharmacyFields form={form} onChange={setForm} errors={errors} lang="en" admin />
        {message && <Alert>{message}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

function LoginModal({ pharmacy, onClose, onDone }: { pharmacy: AdminPharmacyRow; onClose: () => void; onDone: () => void }) {
  const [login, setLogin] = useState({ phone: pharmacy.owner_phone ?? '', email: pharmacy.owner_email ?? '' });
  const [result, setResult] = useState<{ login: string; temporaryPassword: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { errors, message, clear, fail } = useFormErrors();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    clear();
    try {
      setResult(await api(`/api/superadmin/pharmacies/${pharmacy.id}/owner`, { method: 'POST', body: login }));
      onDone();
    } catch (e) {
      fail(e);
    }
    setBusy(false);
  };

  return (
    <Modal title={`Owner login · ${pharmacy.name}`} onClose={onClose}>
      {result ? (
        <div className="space-y-4">
          <Credentials login={result.login} password={result.temporaryPassword} url={pharmacy.public_url} />
          <button type="button" className="btn-primary w-full" onClick={onClose}>Done</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-gray-600">Sets a new temporary password and signs the owner out everywhere.</p>
          <Field label="Mobile number" error={errors.owner_phone}>
            {(id) => <input id={id} type="tel" className="input-field" value={login.phone} onChange={(e) => setLogin({ ...login, phone: e.target.value })} />}
          </Field>
          <Field label="Email" error={errors.owner_email}>
            {(id) => <input id={id} type="email" className="input-field" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} />}
          </Field>
          {message && <Alert>{message}</Alert>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function DeleteModal({ pharmacy, onClose, onDeleted }: { pharmacy: AdminPharmacyRow; onClose: () => void; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const { message, clear, fail } = useFormErrors();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    clear();
    try {
      await api(`/api/superadmin/pharmacies/${pharmacy.id}`, { method: 'DELETE', body: { confirm } });
      onDeleted();
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };

  return (
    <Modal title={`Delete ${pharmacy.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>
          This permanently deletes the pharmacy, its stock, photo and owner login. To hide it temporarily, pause it instead.
        </Alert>
        <Field label={`Type "${pharmacy.subdomain}" to confirm`}>
          {(id) => <input id={id} className="input-field" value={confirm} autoComplete="off" onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
        {message && <Alert>{message}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-danger" disabled={busy || confirm !== pharmacy.subdomain}>
            {busy ? 'Deleting…' : 'Delete permanently'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
