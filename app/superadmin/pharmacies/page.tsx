'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, X, ToggleLeft, ToggleRight, Edit, ExternalLink } from 'lucide-react';

interface PharmacyListItem {
  id: number;
  name: string;
  subdomain: string;
  custom_domain: string | null;
  drug_license_no: string;
  pharmacist_name: string;
  is_hospital: number;
  status: string;
  plan: string;
  last_stock_updated_at: string | null;
  created_at: string;
}

export default function SuperAdminPharmaciesPage() {
  const [pharmacies, setPharmacies] = useState<PharmacyListItem[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showOnboard, setShowOnboard] = useState(false);

  const fetchPharmacies = useCallback(async () => {
    const token = localStorage.getItem('superadmin_token');
    const params = new URLSearchParams({ page: page.toString(), limit: '20' });
    if (search) params.set('search', search);

    try {
      const res = await fetch(`/api/superadmin/pharmacies?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPharmacies(data.pharmacies);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      console.error('Failed to fetch pharmacies:', err);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPharmacies();
  }, [fetchPharmacies]);

  const handleToggleStatus = async (pharmacy: PharmacyListItem) => {
    const token = localStorage.getItem('superadmin_token');
    const newStatus = pharmacy.status === 'active' ? 'paused' : 'active';

    try {
      const res = await fetch('/api/superadmin/pharmacies', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pharmacy_id: pharmacy.id, status: newStatus }),
      });

      if (res.ok) {
        fetchPharmacies();
      }
    } catch (err) {
      console.error('Toggle failed:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Manage Pharmacies</h1>
        <button onClick={() => setShowOnboard(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Onboard New Pharmacy
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name, subdomain, or license number..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="input-field pl-10"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left py-3 px-4 font-semibold">Pharmacy</th>
                <th className="text-left py-3 px-4 font-semibold">Domain</th>
                <th className="text-left py-3 px-4 font-semibold">License</th>
                <th className="text-left py-3 px-4 font-semibold">Type</th>
                <th className="text-center py-3 px-4 font-semibold">Status</th>
                <th className="text-center py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pharmacies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    No pharmacies found. Click &quot;Onboard New Pharmacy&quot; to add one.
                  </td>
                </tr>
              ) : (
                pharmacies.map((p) => (
                  <tr key={p.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-900">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.pharmacist_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      {p.custom_domain ? (
                        <span className="text-purple-600 font-medium">{p.custom_domain}</span>
                      ) : (
                        <span className="text-blue-600">{p.subdomain}.yourdomain.com</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{p.drug_license_no}</td>
                    <td className="py-3 px-4">
                      <span className={p.is_hospital ? 'badge-red' : 'badge-green'}>
                        {p.is_hospital ? 'Hospital' : 'Retail'}
                      </span>
                      {p.plan === 'dedicated' && (
                        <span className="badge-yellow ml-1">Dedicated</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button onClick={() => handleToggleStatus(p)} className="inline-flex items-center gap-1">
                        {p.status === 'active' ? (
                          <ToggleRight className="h-5 w-5 text-green-600" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-red-500" />
                        )}
                        <span className={`text-xs ${p.status === 'active' ? 'text-green-700' : 'text-red-700'}`}>
                          {p.status}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <a
                        href={p.custom_domain ? `https://${p.custom_domain}` : `https://${p.subdomain}.yourdomain.com`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:text-primary-800"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-50">
            ← Prev
          </button>
          <span className="text-sm text-gray-600">{page} / {totalPages}</span>
          <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="btn-secondary text-sm disabled:opacity-50">
            Next →
          </button>
        </div>
      )}

      {/* Onboard Modal */}
      {showOnboard && (
        <OnboardModal onClose={() => setShowOnboard(false)} onCreated={() => { fetchPharmacies(); setShowOnboard(false); }} />
      )}
    </div>
  );
}

function OnboardModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: '',
    subdomain: '',
    drug_license_no: '',
    license_form_type: '21',
    license_issue_date: '',
    license_expiry_date: '',
    license_holder_name: '',
    proprietor_name: '',
    address: '',
    licensed_premises_type: 'Retail',
    pharmacist_name: '',
    pharmacist_qualification: '',
    pharmacist_reg_no: '',
    pharmacist_council: 'UPPC',
    pharmacist_duty_start: '09:00',
    pharmacist_duty_end: '21:00',
    pharmacist_duty_days: 'Mon-Sat',
    is_hospital: false,
    plan: 'subdomain',
    owner_email: '',
    owner_phone: '',
    owner_password: 'Pharma@123',
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const autoSubdomain = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
  };

  const handleCreate = async () => {
    if (!form.name || !form.drug_license_no || !form.license_form_type || !form.license_holder_name || !form.address || !form.pharmacist_name || !form.pharmacist_reg_no || !form.pharmacist_qualification) {
      setError('Please fill all required fields (marked with *)');
      return;
    }

    setCreating(true);
    setError('');
    const token = localStorage.getItem('superadmin_token');

    try {
      const res = await fetch('/api/superadmin/pharmacies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          subdomain: form.subdomain || autoSubdomain(form.name),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        onCreated();
      } else {
        setError(data.error || 'Failed to create pharmacy');
      }
    } catch (err) {
      setError('Network error');
    }
    setCreating(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 my-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Onboard New Pharmacy</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pharmacy Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  if (!form.subdomain) setForm({ ...form, subdomain: autoSubdomain(e.target.value) });
                }}
                className="input-field"
                placeholder="Sharma Medical Store"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subdomain *</label>
              <div className="flex">
                <input
                  type="text"
                  value={form.subdomain}
                  onChange={(e) => setForm({ ...form, subdomain: e.target.value })}
                  className="input-field rounded-r-none"
                  placeholder="sharmamedical"
                />
                <span className="inline-flex items-center px-3 bg-gray-100 border border-l-0 rounded-r-lg text-sm text-gray-500">.yourdomain.com</span>
              </div>
            </div>
          </div>

          {/* Compliance #2: Licence Details */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Drug Licence No. *</label>
              <input type="text" value={form.drug_license_no} onChange={(e) => setForm({ ...form, drug_license_no: e.target.value })} className="input-field" placeholder="21A-UP-2024-001234" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Licence Form *</label>
              <select value={form.license_form_type} onChange={(e) => setForm({ ...form, license_form_type: e.target.value })} className="input-field">
                <option value="20">Form 20 (Retail)</option>
                <option value="21">Form 21 (Retail - Drugs)</option>
                <option value="20B">Form 20B (Wholesale)</option>
                <option value="21B">Form 21B (Wholesale - Drugs)</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date</label>
              <input type="date" value={form.license_issue_date} onChange={(e) => setForm({ ...form, license_issue_date: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
              <input type="date" value={form.license_expiry_date} onChange={(e) => setForm({ ...form, license_expiry_date: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Premises Type</label>
              <select value={form.licensed_premises_type} onChange={(e) => setForm({ ...form, licensed_premises_type: e.target.value })} className="input-field">
                <option value="Retail">Retail</option>
                <option value="Wholesale">Wholesale</option>
                <option value="Hospital">Hospital</option>
                <option value="Dispensing">Dispensing</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">License Holder Name *</label>
              <input type="text" value={form.license_holder_name} onChange={(e) => setForm({ ...form, license_holder_name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Proprietor Name</label>
              <input type="text" value={form.proprietor_name} onChange={(e) => setForm({ ...form, proprietor_name: e.target.value })} className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address *</label>
            <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" rows={2} />
          </div>

          {/* Compliance #3: Pharmacist Credentials */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pharmacist Name *</label>
              <input type="text" value={form.pharmacist_name} onChange={(e) => setForm({ ...form, pharmacist_name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Qualification *</label>
              <select value={form.pharmacist_qualification} onChange={(e) => setForm({ ...form, pharmacist_qualification: e.target.value })} className="input-field">
                <option value="">Select</option>
                <option value="B.Pharm">B.Pharm</option>
                <option value="D.Pharm">D.Pharm</option>
                <option value="M.Pharm">M.Pharm</option>
                <option value="Pharm.D">Pharm.D</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">UPPC Reg. No. *</label>
              <input type="text" value={form.pharmacist_reg_no} onChange={(e) => setForm({ ...form, pharmacist_reg_no: e.target.value })} className="input-field" placeholder="UPPC/2024/12345" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pharmacy Council</label>
              <select value={form.pharmacist_council} onChange={(e) => setForm({ ...form, pharmacist_council: e.target.value })} className="input-field">
                <option value="UPPC">UPPC (Uttar Pradesh)</option>
                <option value="PCI">PCI (India)</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duty Start</label>
              <input type="time" value={form.pharmacist_duty_start} onChange={(e) => setForm({ ...form, pharmacist_duty_start: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duty End</label>
              <input type="time" value={form.pharmacist_duty_end} onChange={(e) => setForm({ ...form, pharmacist_duty_end: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duty Days</label>
              <input type="text" value={form.pharmacist_duty_days} onChange={(e) => setForm({ ...form, pharmacist_duty_days: e.target.value })} className="input-field" placeholder="Mon-Sat" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select value={form.is_hospital ? 'hospital' : 'retail'} onChange={(e) => setForm({ ...form, is_hospital: e.target.value === 'hospital' })} className="input-field">
                <option value="retail">Retail Store</option>
                <option value="hospital">Hospital Pharmacy</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Plan</label>
              <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} className="input-field">
                <option value="subdomain">Subdomain (₹499/yr)</option>
                <option value="dedicated">Dedicated Domain (₹2,999/yr)</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Owner Login Credentials</h4>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={form.owner_email} onChange={(e) => setForm({ ...form, owner_email: e.target.value })} className="input-field" placeholder="owner@email.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input type="tel" value={form.owner_phone} onChange={(e) => setForm({ ...form, owner_phone: e.target.value })} className="input-field" placeholder="9XXXXXXXXX" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Temp Password</label>
                <input type="text" value={form.owner_password} onChange={(e) => setForm({ ...form, owner_password: e.target.value })} className="input-field" />
              </div>
            </div>
          </div>

          {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{error}</div>}
        </div>

        <div className="flex items-center gap-3 mt-6 pt-4 border-t">
          <button onClick={handleCreate} disabled={creating} className="btn-primary flex-1">
            {creating ? 'Creating...' : 'Create Pharmacy'}
          </button>
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        </div>
      </div>
    </div>
  );
}
