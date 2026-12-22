'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useOwner } from '@/components/admin/OwnerContext';
import { Alert } from '@/components/ui/basics';
import { pageUrl } from '@/lib/client/api';
import { drawPoster } from '@/lib/client/poster';
import { t } from '@/lib/i18n';

export default function QRPosterPage() {
  const { pharmacy, publicUrl, lang } = useOwner();
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const [size, setSize] = useState<'a4' | 'a5'>('a4');
  const [image, setImage] = useState('');
  const posterRef = useRef<HTMLCanvasElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);
  const url = pageUrl(publicUrl, pharmacy.subdomain);

  useEffect(() => {
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled || !posterRef.current || !qrRef.current) return;
      drawPoster(posterRef.current, pharmacy, url, qrRef.current);
      setImage(posterRef.current.toDataURL('image/jpeg', 0.92));
    });
    return () => {
      cancelled = true;
    };
  }, [pharmacy, url]);

  const download = async () => {
    if (!image) return;
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ unit: 'mm', format: size });
    pdf.addImage(image, 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
    pdf.save(`pharmacy-qr-poster-${pharmacy.subdomain}.pdf`);
  };

  return (
    <div className="space-y-5">
      <h1 className="no-print text-2xl font-bold">{t('admin.qr_poster', lang)}</h1>
      {!publicUrl && (
        <div className="no-print">
          <Alert kind="info">
            {L(
              'This is your free web address. You can print the poster now; the QR code keeps working if you add your own domain later.',
              'यह आपका मुफ़्त वेब पता है। पोस्टर अभी प्रिंट कर सकते हैं; बाद में अपना डोमेन जोड़ने पर भी यह QR कोड चलता रहेगा।',
            )}
          </Alert>
        </div>
      )}

      <div className="no-print grid gap-5 md:grid-cols-2">
        <section className="card space-y-4">
          <div>
            <p className="mb-1 text-sm font-medium">{L('PDF size', 'PDF आकार')}</p>
            <div className="flex gap-2">
              {(['a4', 'a5'] as const).map((s) => (
                <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={size === s} className={size === s ? 'btn-primary text-sm' : 'btn-secondary text-sm'}>
                  {s.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium">{L('Public page', 'सार्वजनिक पेज')}</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary-700 underline">{url}</a>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={download} disabled={!image}>
              <Download className="h-4 w-4" aria-hidden /> {L('Download PDF', 'PDF डाउनलोड करें')}
            </button>
            <button type="button" className="btn-secondary" onClick={() => window.print()} disabled={!image}>
              <Printer className="h-4 w-4" aria-hidden /> {L('Print', 'प्रिंट करें')}
            </button>
          </div>
          <p className="text-sm text-gray-600">
            {L(
              'Paste the printed poster where customers can see and scan it, such as at the billing counter.',
              'प्रिंट किया हुआ पोस्टर काउंटर पर ऐसी जगह लगाएँ जहाँ ग्राहक स्कैन कर सकें।',
            )}
          </p>
        </section>
        <canvas ref={posterRef} className="w-full max-w-md rounded-lg border shadow-sm" aria-label={L('Poster preview', 'पोस्टर पूर्वावलोकन')} />
      </div>

      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="print-only w-full" />
      )}
      <QRCodeCanvas ref={qrRef} value={url} size={1024} level="M" marginSize={2} style={{ display: 'none' }} />
    </div>
  );
}
