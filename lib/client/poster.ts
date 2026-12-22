/**
 * Draws the counter QR poster on a canvas (A-series proportions). Canvas text
 * uses the device's fonts, so Hindi renders correctly; the image goes into the PDF.
 */
import type { Pharmacy } from '@/types';

export const POSTER_WIDTH = 1654; // A4 at 200 dpi
export const POSTER_HEIGHT = 2339;

const FONT = "'Noto Sans', 'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', system-ui, sans-serif";

function graphemes(word: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return Array.from(new Intl.Segmenter().segment(word), (s) => s.segment);
  }
  return Array.from(word);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const part of graphemes(word)) {
      if (ctx.measureText(line + part).width > maxWidth) {
        lines.push(line);
        line = '';
      }
      line += part;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawPoster(canvas: HTMLCanvasElement, pharmacy: Pharmacy, url: string, qr: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const center = POSTER_WIDTH / 2;
  const width = POSTER_WIDTH - 240;
  let y = 150;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 10;
  ctx.strokeRect(60, 60, POSTER_WIDTH - 120, POSTER_HEIGHT - 120);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const paragraph = (text: string, size: number, color: string, { bold = false, maxLines = 3 } = {}) => {
    let fontSize = size;
    let lines: string[];
    do {
      ctx.font = `${bold ? 700 : 400} ${fontSize}px ${FONT}`;
      lines = wrap(ctx, text, width);
      fontSize -= 4;
    } while (lines.length > maxLines && fontSize > size / 2);
    const lineHeight = (fontSize + 4) * 1.35;
    ctx.fillStyle = color;
    for (const line of lines) {
      ctx.fillText(line, center, y);
      y += lineHeight;
    }
  };

  paragraph('UP FSDA Circular FSDA/OC/2026-27/3208', 36, '#059669', { bold: true });
  y += 20;
  paragraph(pharmacy.name, 92, '#111827', { bold: true, maxLines: 2 });
  y += 10;
  paragraph(pharmacy.address, 40, '#4b5563');
  y += 30;

  const forms = (pharmacy.license_forms ?? '').split(',').filter(Boolean).map((f) => `Form ${f}`).join(', ');
  const details: [string, string][] = [
    ['ड्रग लाइसेंस / Drug Licence', `${pharmacy.drug_license_no}${forms ? ` (${forms})` : ''}`],
    ['लाइसेंस धारक / Licence Holder', pharmacy.license_holder_name],
    [
      'फार्मासिस्ट / Pharmacist',
      [pharmacy.pharmacist_name, pharmacy.pharmacist_qualification].filter(Boolean).join(', '),
    ],
    ['पंजीकरण संख्या / Registration No.', `${pharmacy.pharmacist_reg_no} (${pharmacy.pharmacist_council ?? 'UPPC'})`],
  ];
  for (const [label, value] of details) {
    paragraph(label, 30, '#6b7280', { maxLines: 1 });
    paragraph(value, 42, '#111827', { bold: true, maxLines: 2 });
    y += 14;
  }

  // The QR code takes the space left above the footer text.
  const footer = 470;
  const size = Math.max(420, Math.min(760, POSTER_HEIGHT - y - footer));
  y += 20;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, center - size / 2, y, size, size);
  y += size + 30;

  paragraph('स्कैन करें और दवा स्टॉक व फार्मेसी विवरण देखें', 46, '#2563eb', { bold: true, maxLines: 2 });
  paragraph('Scan to view pharmacy details and medicine availability', 40, '#2563eb', { maxLines: 2 });
  y += 10;
  paragraph(url, 34, '#374151', { maxLines: 2 });

  ctx.font = `400 26px ${FONT}`;
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('Powered by Websyntics Solution', center, POSTER_HEIGHT - 130);
}
