'use client';

import { useState, useEffect, useRef } from 'react';
import { Download, QrCode, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Language, Pharmacy } from '@/types';
import { t } from '@/lib/i18n';
import jsPDF from 'jspdf';

export default function QRPosterPage() {
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);
  const [lang, setLang] = useState<Language>('en');
  const [posterSize, setPosterSize] = useState<'A4' | 'A5'>('A4');
  const [publicUrl, setPublicUrl] = useState('');
  const posterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const data = localStorage.getItem('pharma_data');
    if (data) {
      const p = JSON.parse(data);
      setPharmacy(p);
      const domain = process.env.NEXT_PUBLIC_APP_DOMAIN || 'yourdomain.com';
      setPublicUrl(`https://${p.subdomain}.${domain}`);
    }
  }, []);

  const generatePDF = () => {
    if (!posterRef.current || !pharmacy) return;

    const isA4 = posterSize === 'A4';
    const pageWidth = isA4 ? 210 : 148;
    const pageHeight = isA4 ? 297 : 210;
    
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: isA4 ? 'a4' : 'a5',
    });

    const margin = isA4 ? 20 : 12;
    const contentWidth = pageWidth - margin * 2;

    // Border
    pdf.setDrawColor(37, 99, 235);
    pdf.setLineWidth(1);
    pdf.rect(margin - 2, margin - 2, contentWidth + 4, pageHeight - margin * 2 + 4);

    // Header - Shield icon text
    pdf.setFontSize(isA4 ? 12 : 9);
    pdf.setTextColor(5, 150, 105);
    pdf.text('UP FSDA VERIFIED PHARMACY', pageWidth / 2, margin + 10, { align: 'center' });

    // Pharmacy Name
    pdf.setFontSize(isA4 ? 24 : 18);
    pdf.setTextColor(17, 24, 39);
    pdf.setFont('helvetica', 'bold');
    pdf.text(pharmacy.name, pageWidth / 2, margin + 25, { align: 'center' });

    // Address
    pdf.setFontSize(isA4 ? 11 : 9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(75, 85, 99);
    const addressLines = pdf.splitTextToSize(pharmacy.address, contentWidth);
    pdf.text(addressLines, pageWidth / 2, margin + 35, { align: 'center' });

    // Drug License & Compliance #2 Details
    const yAfterAddress = margin + 35 + addressLines.length * 5 + 10;
    pdf.setFontSize(isA4 ? 11 : 9);
    pdf.setTextColor(17, 24, 39);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Drug Licence No: ', margin + 5, yAfterAddress);
    pdf.setFont('helvetica', 'normal');
    pdf.text(pharmacy.drug_license_no, margin + 50, yAfterAddress);

    // License Form Type
    pdf.setFont('helvetica', 'bold');
    pdf.text('Form: ', margin + 5, yAfterAddress + 7);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Form ${pharmacy.license_form_type}`, margin + 50, yAfterAddress + 7);

    // License Holder
    pdf.setFont('helvetica', 'bold');
    pdf.text('License Holder: ', margin + 5, yAfterAddress + 14);
    pdf.setFont('helvetica', 'normal');
    pdf.text(pharmacy.license_holder_name, margin + 50, yAfterAddress + 14);

    // Pharmacist (Compliance #3)
    pdf.setFont('helvetica', 'bold');
    pdf.text('Pharmacist: ', margin + 5, yAfterAddress + 21);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`${pharmacy.pharmacist_name} (${pharmacy.pharmacist_qualification || 'N/A'})`, margin + 50, yAfterAddress + 21);
    pdf.setFont('helvetica', 'bold');
    pdf.text('UPPC Reg: ', margin + 5, yAfterAddress + 28);
    pdf.setFont('helvetica', 'normal');
    pdf.text(pharmacy.pharmacist_reg_no, margin + 50, yAfterAddress + 28);

    // QR Code - centered
    const qrSize = isA4 ? 80 : 55;
    const qrX = (pageWidth - qrSize) / 2;
    const qrY = yAfterAddress + 42;

    // QR code background
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(229, 231, 235);
    pdf.rect(qrX - 5, qrY - 5, qrSize + 10, qrSize + 10);

    // Generate QR as canvas for PDF
    const qrCanvas = document.createElement('canvas');
    const qrSvg = posterRef.current.querySelector('svg');
    
    if (qrSvg) {
      const svgData = new XMLSerializer().serializeToString(qrSvg);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        qrCanvas.width = qrSize * 4;
        qrCanvas.height = qrSize * 4;
        const ctx = qrCanvas.getContext('2d')!;
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, qrCanvas.width, qrCanvas.height);
        ctx.drawImage(img, 0, 0, qrCanvas.width, qrCanvas.height);
        
        const imgData = qrCanvas.toDataURL('image/png');
        pdf.addImage(imgData, 'PNG', qrX, qrY, qrSize, qrSize);
        
        // Text below QR
        const textY = qrY + qrSize + 10;
        pdf.setFontSize(isA4 ? 12 : 10);
        pdf.setTextColor(37, 99, 235);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Scan to Verify Pharmacy Details', pageWidth / 2, textY, { align: 'center' });

        // URL below
        pdf.setFontSize(isA4 ? 9 : 7);
        pdf.setTextColor(107, 114, 128);
        pdf.setFont('helvetica', 'normal');
        pdf.text(publicUrl, pageWidth / 2, textY + 7, { align: 'center' });

        // Pharmacist info at bottom
        const bottomY = pageHeight - margin - 20;
        pdf.setFontSize(isA4 ? 10 : 8);
        pdf.setTextColor(75, 85, 99);
        pdf.text(`Pharmacist: ${pharmacy.pharmacist_name}`, pageWidth / 2, bottomY, { align: 'center' });
        pdf.text(`Reg. No: ${pharmacy.pharmacist_reg_no}`, pageWidth / 2, bottomY + 6, { align: 'center' });

        // Footer
        pdf.setFontSize(7);
        pdf.setTextColor(156, 163, 175);
        pdf.text('Powered by Websyntics Solution', pageWidth / 2, pageHeight - margin + 5, { align: 'center' });

        // Save PDF
        pdf.save(`pharmacy-qr-poster-${pharmacy.subdomain}.pdf`);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    }
  };

  if (!pharmacy) return null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.qr_poster', lang)}</h1>
        <button onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} className="btn-secondary text-sm">
          {t('lang.switch', lang)}
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Settings */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Poster Settings</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Poster Size</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setPosterSize('A4')}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium ${
                    posterSize === 'A4' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-700'
                  }`}
                >
                  A4 (210 × 297 mm)
                </button>
                <button
                  onClick={() => setPosterSize('A5')}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium ${
                    posterSize === 'A5' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-700'
                  }`}
                >
                  A5 (148 × 210 mm)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Public Page URL</label>
              <input type="text" value={publicUrl} readOnly className="input-field bg-gray-50 text-sm" />
            </div>

            <div className="pt-4 space-y-3">
              <button onClick={generatePDF} className="btn-primary w-full">
                <Download className="h-5 w-5" />
                {t('admin.generate_qr', lang)}
              </button>
              <button onClick={generatePDF} className="btn-secondary w-full">
                <Printer className="h-5 w-5" />
                {lang === 'hi' ? 'प्रिंट करें' : 'Print Poster'}
              </button>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 mt-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">
                {lang === 'hi' ? 'काउंटर पर कैसे लगाएं?' : 'How to display at counter?'}
              </h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>1. {lang === 'hi' ? 'PDF डाउनलोड करें' : 'Download the PDF'}</li>
                <li>2. {lang === 'hi' ? 'Color print निकालें' : 'Take a color print'}</li>
                <li>3. {lang === 'hi' ? 'Laminate करवाएं (optional)' : 'Laminate it (optional)'}</li>
                <li>4. {lang === 'hi' ? 'Counter पर फ्रेम में लगाएं' : 'Frame it at the counter'}</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">
            {lang === 'hi' ? 'पूर्वावलोकन' : 'Preview'}
          </h2>
          <div
            ref={posterRef}
            className="border-2 border-primary-200 rounded-xl p-6 bg-white text-center"
          >
            {/* Shield badge */}
            <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 rounded-full px-3 py-1 text-xs font-medium mb-3">
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full" />
              UP FSDA VERIFIED PHARMACY
            </div>

            {/* Pharmacy Name */}
            <h3 className="text-xl font-bold text-gray-900 mb-1">{pharmacy.name}</h3>
            <p className="text-sm text-gray-600 mb-4">{pharmacy.address}</p>

            {/* License Info (Compliance #2) */}
            <div className="text-xs text-gray-600 mb-3 space-y-0.5">
              <p><strong>Drug Licence:</strong> {pharmacy.drug_license_no} (Form {pharmacy.license_form_type})</p>
              <p><strong>License Holder:</strong> {pharmacy.license_holder_name}</p>
            </div>

            {/* Pharmacist Info (Compliance #3) */}
            <div className="text-xs text-gray-600 mb-4 space-y-0.5">
              <p><strong>Pharmacist:</strong> {pharmacy.pharmacist_name} ({pharmacy.pharmacist_qualification || 'N/A'})</p>
              <p><strong>UPPC Reg:</strong> {pharmacy.pharmacist_reg_no}</p>
              <p><strong>Duty:</strong> {pharmacy.pharmacist_duty_start} - {pharmacy.pharmacist_duty_end} ({pharmacy.pharmacist_duty_days})</p>
            </div>

            {/* QR Code */}
            <div className="flex justify-center mb-3">
              <QRCodeSVG
                value={publicUrl}
                size={150}
                level="H"
                includeMargin
                bgColor="#ffffff"
                fgColor="#1e3a8a"
              />
            </div>

            <p className="text-sm font-semibold text-primary-700 mb-1">
              {lang === 'hi' ? 'स्कैन करें - फार्मेसी सत्यापित करें' : 'Scan to Verify Pharmacy Details'}
            </p>
            <p className="text-xs text-gray-400 break-all">{publicUrl}</p>

            <div className="border-t mt-4 pt-3">
              <p className="text-xs text-gray-500">
                Pharmacist: {pharmacy.pharmacist_name} | Reg: {pharmacy.pharmacist_reg_no}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
