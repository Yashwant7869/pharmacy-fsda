'use client';

import { useRef, useState } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import { useOwner } from '@/components/admin/OwnerContext';
import PharmacyFields, { toPharmacyForm } from '@/components/pharmacy/PharmacyFields';
import { Alert } from '@/components/ui/basics';
import { ClientError, api, errorMessage, pageUrl } from '@/lib/client/api';
import { t } from '@/lib/i18n';

/** Shrinks a photo in the browser so uploads stay small (falls back to JPEG). */
async function compressPhoto(file: File, maxSide = 800): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot process images');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await encode('image/webp');
  const blob = webp?.type === 'image/webp' ? webp : await encode('image/jpeg');
  if (!blob) throw new Error('Could not read this photo');
  return blob;
}

export default function AdminProfilePage() {
  const { pharmacy, publicUrl, lang, reload } = useOwner();
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const [form, setForm] = useState(() => toPharmacyForm(pharmacy));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setErrors({});
    try {
      await api('/api/pharmacy', { method: 'PUT', body: form });
      setMessage({ kind: 'success', text: L('Saved. Your public page is updated.', 'सेव हो गया।') });
      reload();
    } catch (e) {
      if (e instanceof ClientError) setErrors(e.fields);
      setMessage({ kind: 'error', text: errorMessage(e) });
    }
    setBusy(false);
  };

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setPhotoError('');
    try {
      const blob = await compressPhoto(file);
      const data = new FormData();
      data.append('file', blob, blob.type === 'image/webp' ? 'photo.webp' : 'photo.jpg');
      await api('/api/upload', { method: 'POST', form: data });
      reload();
    } catch (e) {
      setPhotoError(errorMessage(e));
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const removePhoto = async () => {
    setPhotoError('');
    try {
      await api('/api/upload', { method: 'DELETE' });
      reload();
    } catch (e) {
      setPhotoError(errorMessage(e));
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t('admin.profile', lang)}</h1>

      <section className="card flex flex-wrap items-center gap-4">
        {pharmacy.pharmacist_photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pharmacy.pharmacist_photo_url} alt={pharmacy.pharmacist_name} className="h-28 w-28 rounded-lg border object-cover" />
        ) : (
          <div className="flex h-28 w-28 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
            <Camera className="h-8 w-8" aria-hidden />
          </div>
        )}
        <div className="space-y-2">
          <p className="font-medium">{L('Pharmacist photograph (required on the public page)', 'फार्मासिस्ट की फोटो (सार्वजनिक पेज पर आवश्यक)')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary text-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Upload className="h-4 w-4" aria-hidden />
              {uploading ? t('common.loading', lang) : L('Upload photo', 'फोटो अपलोड करें')}
            </button>
            {pharmacy.pharmacist_photo_url && (
              <button type="button" className="btn-secondary text-sm text-red-600" onClick={removePhoto}>
                <Trash2 className="h-4 w-4" aria-hidden /> {L('Remove', 'हटाएँ')}
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => uploadPhoto(e.target.files?.[0])}
          />
          {photoError && <p className="text-sm text-red-600">{photoError}</p>}
        </div>
        <div className="ml-auto text-sm text-gray-600">
          <p className="text-xs text-gray-500">{L('Your web address', 'आपका वेब पता')}</p>
          <p className="break-all font-medium">{pageUrl(publicUrl, pharmacy.subdomain)}</p>
        </div>
      </section>

      <form onSubmit={save} className="card space-y-6">
        <PharmacyFields form={form} onChange={setForm} errors={errors} lang={lang} />
        {message && <Alert kind={message.kind}>{message.text}</Alert>}
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? t('common.loading', lang) : t('admin.save', lang)}
        </button>
      </form>
    </div>
  );
}
