'use client';

import { useState, useEffect, useRef } from 'react';
import { Camera, Upload, CheckCircle, Award, Calendar, Clock, User } from 'lucide-react';
import { Pharmacy, Language } from '@/types';
import { t } from '@/lib/i18n';

export default function AdminProfilePage() {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [lang, setLang] = useState<Language>('en');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    // Compliance #2: Licence Details
    name: '',
    drug_license_no: '',
    license_form_type: '21',
    license_issue_date: '',
    license_expiry_date: '',
    license_holder_name: '',
    proprietor_name: '',
    proprietor_designation: 'Proprietor',
    address: '',
    licensed_premises_type: 'Retail',
    // Compliance #3: Pharmacist Credentials
    pharmacist_name: '',
    pharmacist_qualification: '',
    pharmacist_reg_no: '',
    pharmacist_council: 'UPPC',
    pharmacist_duty_start: '09:00',
    pharmacist_duty_end: '21:00',
    pharmacist_duty_days: 'Mon-Sat',
  });

  useEffect(() => {
    const data = localStorage.getItem('pharma_data');
    if (data) {
      const p = JSON.parse(data);
      setPharmacy(p);
      setForm({
        name: p.name || '',
        drug_license_no: p.drug_license_no || '',
        license_form_type: p.license_form_type || '21',
        license_issue_date: p.license_issue_date || '',
        license_expiry_date: p.license_expiry_date || '',
        license_holder_name: p.license_holder_name || '',
        proprietor_name: p.proprietor_name || '',
        proprietor_designation: p.proprietor_designation || 'Proprietor',
        address: p.address || '',
        licensed_premises_type: p.licensed_premises_type || 'Retail',
        pharmacist_name: p.pharmacist_name || '',
        pharmacist_qualification: p.pharmacist_qualification || '',
        pharmacist_reg_no: p.pharmacist_reg_no || '',
        pharmacist_council: p.pharmacist_council || 'UPPC',
        pharmacist_duty_start: p.pharmacist_duty_start || '09:00',
        pharmacist_duty_end: p.pharmacist_duty_end || '21:00',
        pharmacist_duty_days: p.pharmacist_duty_days || 'Mon-Sat',
      });
      if (p.pharmacist_photo_url) {
        setPhotoPreview(p.pharmacist_photo_url);
      }
    }
  }, []);

  const compressImage = async (file: File, maxWidth = 800, quality = 0.7): Promise<Blob> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();
      img.onload = () => {
        const ratio = img.height / img.width;
        canvas.width = Math.min(maxWidth, img.width);
        canvas.height = canvas.width * ratio;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => resolve(blob!), 'image/webp', quality);
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Compress image client-side
      const compressed = await compressImage(file);
      const compressedFile = new File([compressed], 'photo.webp', { type: 'image/webp' });

      // Show preview
      setPhotoPreview(URL.createObjectURL(compressedFile));

      // Upload
      const formData = new FormData();
      formData.append('file', compressedFile);
      formData.append('type', 'photo');

      const token = localStorage.getItem('pharma_token');
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        const updatedPharmacy = { ...pharmacy!, pharmacist_photo_url: data.url };
        setPharmacy(updatedPharmacy);
        localStorage.setItem('pharma_data', JSON.stringify(updatedPharmacy));
      }
    } catch (err) {
      console.error('Upload failed:', err);
    }
    setUploading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    const token = localStorage.getItem('pharma_token');
    try {
      const res = await fetch('/api/pharmacy', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        const data = await res.json();
        const updated = { ...pharmacy, ...data.pharmacy };
        setPharmacy(updated);
        localStorage.setItem('pharma_data', JSON.stringify(updated));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error('Save failed:', err);
    }
    setSaving(false);
  };

  if (!pharmacy) return null;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.profile', lang)}</h1>
        <button onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} className="btn-secondary text-sm">
          {t('lang.switch', lang)}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pharmacist Photo Upload */}
        <div className="card flex flex-col items-center">
          <h3 className="font-semibold text-gray-900 mb-4 self-start flex items-center gap-2">
            <User className="h-5 w-5 text-primary-600" />
            {t('public.pharmacist', lang)}
          </h3>
          <div className="relative">
            <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-200">
              {photoPreview ? (
                <img src={photoPreview} alt="Pharmacist" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Camera className="h-8 w-8 text-gray-400" />
                </div>
              )}
            </div>
            <button
              onClick={() => photoInputRef.current?.click()}
              disabled={uploading}
              className="absolute bottom-0 right-0 bg-primary-600 text-white rounded-full p-2 shadow-lg hover:bg-primary-700 transition-colors"
            >
              <Upload className="h-4 w-4" />
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>
          <p className="text-xs text-gray-500 mt-3 text-center">
            {uploading ? 'Uploading & compressing...' : 'Auto-compressed to WebP'}
          </p>

          {/* Subdomain info */}
          <div className="mt-6 w-full border-t pt-4">
            <p className="text-xs text-gray-500 mb-1">{lang === 'hi' ? 'सबडोमेन' : 'Subdomain'}</p>
            <p className="font-mono text-sm text-primary-700">{pharmacy.subdomain}.{process.env.NEXT_PUBLIC_APP_DOMAIN || 'yourdomain.com'}</p>
          </div>
        </div>

        {/* Compliance #2: Drug Licence & Premises Details */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Award className="h-5 w-5 text-primary-600" />
            {lang === 'hi' ? 'ड्रग लाइसेंस व प्रतिष्ठान विवरण' : 'Drug Licence & Premises Details'}
            <span className="text-xs text-gray-400">(Compliance #2)</span>
          </h3>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'hi' ? 'फार्मेसी का नाम' : 'Pharmacy Name'} *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'hi' ? 'ड्रग लाइसेंस नंबर' : 'Drug Licence Number'} *
                </label>
                <input
                  type="text"
                  value={form.drug_license_no}
                  onChange={(e) => setForm({ ...form, drug_license_no: e.target.value })}
                  className="input-field"
                  placeholder="21A-UP-2024-001234"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'hi' ? 'लाइसेंस फॉर्म' : 'Licence Form Type'} *
                </label>
                <select
                  value={form.license_form_type}
                  onChange={(e) => setForm({ ...form, license_form_type: e.target.value })}
                  className="input-field"
                >
                  <option value="20">Form 20 (Retail)</option>
                  <option value="21">Form 21 (Retail - Drugs)</option>
                  <option value="20B">Form 20B (Wholesale)</option>
                  <option value="21B">Form 21B (Wholesale - Drugs)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'hi' ? 'प्रतिष्ठान प्रकार' : 'Premises Type'}
                </label>
                <select
                  value={form.licensed_premises_type}
                  onChange={(e) => setForm({ ...form, licensed_premises_type: e.target.value })}
                  className="input-field"
                >
                  <option value="Retail">Retail Store</option>
                  <option value="Wholesale">Wholesale</option>
                  <option value="Hospital">Hospital Pharmacy</option>
                  <option value="Dispensing">Dispensing</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {t('public.license_issue_date', lang)}
                </label>
                <input
                  type="date"
                  value={form.license_issue_date}
                  onChange={(e) => setForm({ ...form, license_issue_date: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {t('public.license_expiry_date', lang)}
                </label>
                <input
                  type="date"
                  value={form.license_expiry_date}
                  onChange={(e) => setForm({ ...form, license_expiry_date: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('public.license_holder', lang)} *
                </label>
                <input
                  type="text"
                  value={form.license_holder_name}
                  onChange={(e) => setForm({ ...form, license_holder_name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('public.proprietor', lang)}
                </label>
                <input
                  type="text"
                  value={form.proprietor_name}
                  onChange={(e) => setForm({ ...form, proprietor_name: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('public.licensed_address', lang)} *
              </label>
              <textarea
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field"
                rows={2}
              />
            </div>
          </div>

          {/* Compliance #3: Pharmacist Credentials */}
          <h3 className="text-lg font-semibold text-gray-900 mb-4 mt-8 pt-6 border-t flex items-center gap-2">
            <User className="h-5 w-5 text-primary-600" />
            {lang === 'hi' ? 'फार्मासिस्ट विवरण' : 'Pharmacist Credentials'}
            <span className="text-xs text-gray-400">(Compliance #3)</span>
          </h3>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'hi' ? 'फार्मासिस्ट का नाम' : 'Pharmacist Name'} *
                </label>
                <input
                  type="text"
                  value={form.pharmacist_name}
                  onChange={(e) => setForm({ ...form, pharmacist_name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('public.pharmacist_qualification', lang)} *
                </label>
                <select
                  value={form.pharmacist_qualification}
                  onChange={(e) => setForm({ ...form, pharmacist_qualification: e.target.value })}
                  className="input-field"
                >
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
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('public.reg_number', lang)} *
                </label>
                <input
                  type="text"
                  value={form.pharmacist_reg_no}
                  onChange={(e) => setForm({ ...form, pharmacist_reg_no: e.target.value })}
                  className="input-field"
                  placeholder="UPPC/2024/12345"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('public.pharmacist_council', lang)}
                </label>
                <select
                  value={form.pharmacist_council}
                  onChange={(e) => setForm({ ...form, pharmacist_council: e.target.value })}
                  className="input-field"
                >
                  <option value="UPPC">UPPC (Uttar Pradesh Pharmacy Council)</option>
                  <option value="PCI">PCI (Pharmacy Council of India)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {t('public.duty_timings', lang)}
              </label>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500">Start</label>
                  <input
                    type="time"
                    value={form.pharmacist_duty_start}
                    onChange={(e) => setForm({ ...form, pharmacist_duty_start: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500">End</label>
                  <input
                    type="time"
                    value={form.pharmacist_duty_end}
                    onChange={(e) => setForm({ ...form, pharmacist_duty_end: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500">{t('public.duty_days', lang)}</label>
                  <input
                    type="text"
                    value={form.pharmacist_duty_days}
                    onChange={(e) => setForm({ ...form, pharmacist_duty_days: e.target.value })}
                    className="input-field"
                    placeholder="Mon-Sat"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex items-center gap-3 mt-6 pt-4 border-t">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : t('admin.save', lang)}
            </button>
            {saved && (
              <span className="text-sm text-green-600 flex items-center gap-1">
                <CheckCircle className="h-4 w-4" /> Saved!
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
