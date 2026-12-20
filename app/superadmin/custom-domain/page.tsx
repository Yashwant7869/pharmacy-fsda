'use client';

import { useState, useEffect } from 'react';
import { Globe, CheckCircle, AlertCircle, Copy, ExternalLink } from 'lucide-react';

interface PharmacyItem {
  id: number;
  name: string;
  subdomain: string;
  custom_domain: string | null;
  plan: string;
  status: string;
}

export default function CustomDomainPage() {
  const [pharmacies, setPharmacies] = useState<PharmacyItem[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<number | null>(null);
  const [domain, setDomain] = useState('');
  const [setting, setSetting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPharmacies();
  }, []);

  const fetchPharmacies = async () => {
    const token = localStorage.getItem('superadmin_token');
    try {
      const res = await fetch('/api/superadmin/pharmacies?limit=100', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPharmacies(data.pharmacies);
      }
    } catch (err) {
      console.error('Failed to fetch:', err);
    }
  };

  const handleSetupDomain = async () => {
    if (!selectedPharmacy || !domain) {
      setError('Please select a pharmacy and enter a domain');
      return;
    }

    setSetting(true);
    setError('');
    setResult(null);
    const token = localStorage.getItem('superadmin_token');

    try {
      const res = await fetch('/api/superadmin/custom-domain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pharmacy_id: selectedPharmacy, custom_domain: domain }),
      });

      const data = await res.json();
      if (res.ok) {
        setResult(data);
        fetchPharmacies();
      } else {
        setError(data.error || 'Failed to setup domain');
      }
    } catch (err) {
      setError('Network error');
    }
    setSetting(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Custom Domain Setup</h1>
      <p className="text-gray-600 mb-8">
        Configure dedicated custom domains for hospital/chain pharmacy clients using Cloudflare for SaaS.
      </p>

      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary-600" />
          Setup Custom Domain
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Pharmacy</label>
            <select
              value={selectedPharmacy || ''}
              onChange={(e) => setSelectedPharmacy(parseInt(e.target.value) || null)}
              className="input-field"
            >
              <option value="">-- Select Pharmacy --</option>
              {pharmacies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.custom_domain || `*.${p.subdomain}`})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Custom Domain</label>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="rx.cityhospital.com"
              className="input-field"
            />
            <p className="text-xs text-gray-500 mt-1">
              Enter the full domain that the client wants to use.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          <button onClick={handleSetupDomain} disabled={setting} className="btn-primary">
            {setting ? 'Setting up...' : 'Setup Custom Domain'}
          </button>
        </div>
      </div>

      {/* DNS Instructions */}
      {result && (
        <div className="card border-2 border-green-200 bg-green-50">
          <h3 className="text-lg font-semibold text-green-800 flex items-center gap-2 mb-4">
            <CheckCircle className="h-5 w-5" />
            Domain Configured Successfully!
          </h3>

          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Client DNS Instructions:</h4>
              <div className="bg-white rounded-lg p-4 border">
                <p className="text-sm text-gray-700 mb-2">
                  Client ko ye CNAME record apne DNS provider par add karna hoga:
                </p>
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-b">
                      <td className="py-2 font-medium text-gray-500 w-32">Type</td>
                      <td className="py-2 font-mono">{result.dns_instructions?.type}</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 font-medium text-gray-500">Name/Host</td>
                      <td className="py-2 font-mono flex items-center gap-2">
                        {result.dns_instructions?.name}
                        <button onClick={() => copyToClipboard(result.dns_instructions?.name || '')} className="text-gray-400 hover:text-gray-600">
                          <Copy className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-medium text-gray-500">Value/Target</td>
                      <td className="py-2 font-mono flex items-center gap-2">
                        {result.dns_instructions?.value}
                        <button onClick={() => copyToClipboard(result.dns_instructions?.value || '')} className="text-gray-400 hover:text-gray-600">
                          <Copy className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Cloudflare for SaaS:</h4>
              <div className="bg-white rounded-lg p-4 border text-sm">
                <p className="text-gray-600 mb-2">
                  Cloudflare Dashboard → Zero Trust → WARP Client → Custom Hostnames mein ye domain add karein:
                </p>
                <p className="font-mono text-primary-700 flex items-center gap-2">
                  {result.cloudflare_for_saas?.custom_hostname}
                  <button onClick={() => copyToClipboard(result.cloudflare_for_saas?.custom_hostname || '')} className="text-gray-400 hover:text-gray-600">
                    <Copy className="h-3 w-3" />
                  </button>
                </p>
                <p className="text-gray-500 mt-2">
                  SSL certificate auto-provision hoga Cloudflare se (free).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Existing Custom Domains */}
      <div className="card mt-6">
        <h2 className="text-lg font-semibold mb-4">Existing Custom Domains</h2>
        <div className="space-y-2">
          {pharmacies.filter((p) => p.custom_domain).length === 0 ? (
            <p className="text-gray-500 text-sm py-4 text-center">No custom domains configured yet.</p>
          ) : (
            pharmacies.filter((p) => p.custom_domain).map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{p.name}</p>
                  <p className="text-sm text-purple-600">{p.custom_domain}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${p.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                    {p.status}
                  </span>
                  <a
                    href={`https://${p.custom_domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-800"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
