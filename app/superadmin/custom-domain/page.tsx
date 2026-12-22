'use client';

import { useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { Alert, Field, Pager, Spinner } from '@/components/ui/basics';
import { ClientError, api, errorMessage, pageUrl } from '@/lib/client/api';
import { useDebounced, useResource } from '@/lib/client/hooks';
import type { AdminPharmacyRow, Pagination } from '@/types';

const CODE = 'rounded bg-gray-100 px-1.5 py-0.5';

export default function CustomDomainPage() {
  const platform = useResource<{ app_domain: string | null }>('/api/superadmin/custom-domain');
  const appDomain = platform.data?.app_domain ?? null;
  const [search, setSearch] = useState('');
  const query = useDebounced(search.trim());
  const found = useResource<{ pharmacies: AdminPharmacyRow[] }>(`/api/superadmin/pharmacies?${new URLSearchParams({ search: query })}`);
  const [page, setPage] = useState(1);
  const domains = useResource<{ pharmacies: AdminPharmacyRow[]; pagination: Pagination }>(
    `/api/superadmin/pharmacies?custom=1&page=${page}`,
  );
  const [pharmacyId, setPharmacyId] = useState('');
  const [domain, setDomain] = useState('');
  const [result, setResult] = useState<{ custom_domain: string } | null>(null);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setFields({});
    setResult(null);
    try {
      setResult(await api('/api/superadmin/custom-domain', { method: 'POST', body: { pharmacy_id: Number(pharmacyId), custom_domain: domain } }));
      domains.reload();
    } catch (e) {
      if (e instanceof ClientError) setFields(e.fields);
      setError(errorMessage(e));
    }
    setBusy(false);
  };

  /** The address a pharmacy has without its own domain. */
  const fallbackUrl = (p: AdminPharmacyRow) => pageUrl(appDomain && `https://${p.subdomain}.${appDomain}`, p.subdomain);

  const remove = async (p: AdminPharmacyRow) => {
    if (!window.confirm(`Remove ${p.custom_domain} from ${p.name}? The page goes back to ${fallbackUrl(p)}, and QR posters printed with ${p.custom_domain} stop working. Also remove the domain in Cloudflare.`)) return;
    setError('');
    try {
      await api('/api/superadmin/custom-domain', { method: 'DELETE', body: { pharmacy_id: p.id } });
      setPage(1);
      domains.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Custom domains</h1>
      <p className="text-sm text-gray-600">
        Optional. Every pharmacy already has a working address; add a domain only when a client wants their own, such
        as rx.cityhospital.com. The old address and its QR codes keep working.
      </p>
      {platform.error && <Alert>{platform.error.message}</Alert>}
      {platform.data && (
        <Alert kind="info">
          {appDomain
            ? `Pharmacies without their own domain use <name>.${appDomain}.`
            : `Pharmacies without their own domain use the free address ${pageUrl(null, '<name>')}.`}
        </Alert>
      )}

      <form onSubmit={submit} className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Find pharmacy">
            {(id) => <input id={id} type="search" className="input-field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or subdomain" />}
          </Field>
          <Field label="Pharmacy" error={fields.pharmacy_id} required>
            {(id) => (
              <select id={id} className="input-field" value={pharmacyId} onChange={(e) => setPharmacyId(e.target.value)} required>
                <option value="">Select…</option>
                {found.data?.pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.custom_domain ?? p.subdomain})</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Custom domain" error={fields.custom_domain} required>
            {(id) => <input id={id} className="input-field" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="rx.cityhospital.com" required />}
          </Field>
        </div>
        {error && <Alert>{error}</Alert>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Attach domain'}</button>
      </form>

      {result && (
        <section className="card space-y-3 text-sm">
          <Alert kind="success">{result.custom_domain} is saved. Connect it in Cloudflare to make it live:</Alert>
          <div>
            <h2 className="mb-2 font-semibold">If the domain is in your Cloudflare account (free, also works for cityhospital.com)</h2>
            <ol className="list-inside list-decimal space-y-2">
              <li>Not there yet? Cloudflare → Domains → Onboard a domain, then set the nameservers it shows at the registrar.</li>
              <li>
                Workers &amp; Pages → up-fsda-pharmacy → Settings → Domains &amp; Routes → Add → Custom Domain, and enter{' '}
                <code className={CODE}>{result.custom_domain}</code>. Cloudflare adds the DNS record and HTTPS.
              </li>
            </ol>
          </div>
          {appDomain && (
            <div>
              <h2 className="mb-2 font-semibold">If the client manages the DNS (subdomains only)</h2>
              <ol className="list-inside list-decimal space-y-2">
                <li>
                  The client adds this DNS record: <code className={CODE}>{result.custom_domain} CNAME cname.{appDomain}</code>
                </li>
                <li>
                  In Cloudflare open {appDomain} → SSL/TLS → Custom Hostnames → Add Custom Hostname, and enter{' '}
                  <code className={CODE}>{result.custom_domain}</code>.
                </li>
              </ol>
            </div>
          )}
          <p className="text-gray-600">Open the domain once before printing a new QR poster.</p>
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-semibold">Attached domains</h2>
        {!domains.data ? (
          <Spinner />
        ) : domains.data.pharmacies.length === 0 ? (
          <p className="text-sm text-gray-500">No custom domains yet.</p>
        ) : (
          <ul className="divide-y">
            {domains.data.pharmacies.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{p.name}</p>
                  <a href={`https://${p.custom_domain}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary-700">
                    {p.custom_domain} <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                  <p className="break-all text-xs text-gray-500">Also works: {fallbackUrl(p)}</p>
                </div>
                <button type="button" onClick={() => remove(p)} className="p-1.5 text-gray-500 hover:text-red-600" aria-label={`Remove ${p.custom_domain}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Pager pagination={domains.data?.pagination} onPage={setPage} lang="en" />
      </section>
    </div>
  );
}
