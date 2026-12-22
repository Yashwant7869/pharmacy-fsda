'use client';

import { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Save, Upload } from 'lucide-react';
import { useOwner } from '@/components/admin/OwnerContext';
import { Alert } from '@/components/ui/basics';
import { api, errorMessage } from '@/lib/client/api';
import {
  COLUMN_KEYS,
  EMPTY_MAPPING,
  autoMapColumns,
  buildItems,
  findHeaderRow,
  type ColumnKey,
  type ColumnMapping,
  toSheetInput,
} from '@/lib/excel';
import { t } from '@/lib/i18n';
import { cleanText } from '@/lib/validation';

const CHUNK = 500;
const MAX_ROWS = 50_000;

const COLUMN_LABELS: Record<ColumnKey, [string, string]> = {
  brandName: ['Brand name *', 'ब्रांड नाम *'],
  manufacturer: ['Manufacturer *', 'निर्माता *'],
  quantity: ['Quantity', 'मात्रा'],
  stockStatus: ['Availability / status', 'उपलब्धता'],
  genericName: ['Generic name', 'जेनरिक नाम'],
  genericSalt: ['Salt / molecule', 'सॉल्ट / अणु'],
  mrp: ['MRP', 'MRP'],
  ptr: ['PTR', 'PTR'],
  ptc: ['PTC', 'PTC'],
};

const HOSPITAL_ONLY: ColumnKey[] = ['genericName', 'genericSalt', 'ptr', 'ptc'];

interface Sheet {
  fileName: string;
  headers: string[];
  rows: unknown[][];
  firstLine: number;
}

interface Progress {
  done: number;
  total: number;
  saved: number;
  removed: number;
}

function applyPreset(headers: string[], preset: string | null): ColumnMapping {
  const auto = autoMapColumns(headers);
  if (!preset) return auto;
  try {
    const saved = JSON.parse(preset) as Partial<ColumnMapping>;
    const used = COLUMN_KEYS.filter((k) => saved[k]);
    if (used.length && used.every((k) => headers.includes(saved[k]!))) return { ...EMPTY_MAPPING, ...saved };
  } catch {
    // An unreadable preset falls back to automatic matching.
  }
  return auto;
}

export default function ExcelImportPage() {
  const { pharmacy, lang, reload } = useOwner();
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const hospital = pharmacy.is_hospital === 1;
  const fileRef = useRef<HTMLInputElement>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const result = useMemo(
    () => (sheet && mapping.brandName && mapping.manufacturer ? buildItems(sheet.rows, sheet.headers, mapping, sheet.firstLine) : null),
    [sheet, mapping],
  );

  const columns = COLUMN_KEYS.filter((k) => hospital || !HOSPITAL_ONLY.includes(k));
  const ordered = (Object.keys(COLUMN_LABELS) as ColumnKey[]).filter((k) => columns.includes(k));

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setNotice('');
    setProgress(null);
    setSheet(null);
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error(L('The file is larger than 10 MB', 'फ़ाइल 10 MB से बड़ी है'));
      const XLSX = await import('xlsx');
      const { data, ...options } = toSheetInput(new Uint8Array(await file.arrayBuffer()));
      const workbook = XLSX.read(data, options);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, raw: true, defval: '', blankrows: true });
      if (rows.length === 0) throw new Error(L('The sheet is empty', 'शीट खाली है'));
      if (rows.length > MAX_ROWS) throw new Error(L(`The sheet has more than ${MAX_ROWS} rows`, 'शीट में बहुत अधिक पंक्तियाँ हैं'));

      const headerIndex = findHeaderRow(rows);
      const seen = new Map<string, number>();
      const headers = rows[headerIndex].map((cell, i) => {
        const name = cleanText(cell) || `Column ${i + 1}`;
        const count = (seen.get(name) ?? 0) + 1;
        seen.set(name, count);
        return count > 1 ? `${name} (${count})` : name;
      });
      const startRow = worksheet['!ref'] ? XLSX.utils.decode_range(worksheet['!ref']).s.r : 0;
      setSheet({ fileName: file.name, headers, rows: rows.slice(headerIndex + 1), firstLine: startRow + headerIndex + 2 });
      setMapping(applyPreset(headers, pharmacy.import_preset));
    } catch (e) {
      setError(errorMessage(e));
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const savePreset = async () => {
    setError('');
    try {
      await api('/api/pharmacy', { method: 'PUT', body: { import_preset: JSON.stringify(mapping) } });
      setNotice(L('Column mapping saved for next time.', 'कॉलम मैपिंग सेव हो गई।'));
      reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const runImport = async () => {
    if (!result || result.items.length === 0) return;
    setImporting(true);
    setError('');
    setNotice('');
    const importId = crypto.randomUUID();
    const state: Progress = { done: 0, total: result.items.length, saved: 0, removed: 0 };
    setProgress({ ...state });
    try {
      for (let start = 0; start < result.items.length; start += CHUNK) {
        const items = result.items.slice(start, start + CHUNK);
        const response = await api<{ saved: number; removed: number }>('/api/stock/bulk', {
          method: 'POST',
          body: { mode, importId, items, finalize: start + CHUNK >= result.items.length },
        });
        state.done += items.length;
        state.saved += response.saved;
        state.removed += response.removed;
        setProgress({ ...state });
      }
      setNotice(
        L(
          `Imported ${state.saved} medicines${mode === 'replace' ? `, removed ${state.removed} not in the file` : ''}.`,
          `${state.saved} दवाइयाँ इम्पोर्ट हुईं${mode === 'replace' ? `, ${state.removed} हटाई गईं` : ''}।`,
        ),
      );
      reload();
    } catch (e) {
      setError(
        L(
          `Import stopped after ${state.done} of ${state.total} rows: ${errorMessage(e)} Nothing was deleted; run the import again.`,
          `${state.total} में से ${state.done} पंक्तियों के बाद इम्पोर्ट रुक गया: ${errorMessage(e)} कुछ भी नहीं हटाया गया; दोबारा इम्पोर्ट करें।`,
        ),
      );
    }
    setImporting(false);
  };

  const downloadSample = async () => {
    const XLSX = await import('xlsx');
    const rows = [
      ['Brand Name', 'Manufacturer', 'Quantity', 'MRP', 'Generic Name', 'Salt / Molecule', 'PTR', 'PTC'],
      ['Dolo 650', 'Micro Labs', 100, 30.0, 'Paracetamol', 'Paracetamol 650mg', 25.5, 30.0],
      ['Augmentin 625', 'GSK', 50, 142.0, 'Amoxicillin + Clavulanate', 'Amox 500mg + Clav 125mg', 120.0, 142.0],
      ['Azithral 500', 'Alembic', 0, 100.0, 'Azithromycin', 'Azithromycin 500mg', 85.0, 100.0],
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), 'Stock');
    XLSX.writeFile(workbook, 'pharmacy_stock_sample.xlsx');
  };

  const noAvailability = !mapping.quantity && !mapping.stockStatus;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.excel_import', lang)}</h1>
        <button type="button" className="btn-secondary text-sm" onClick={downloadSample}>
          <Download className="h-4 w-4" aria-hidden /> {L('Sample Excel', 'सैम्पल एक्सेल')}
        </button>
      </div>

      <section className="card">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={importing}
          className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-gray-600 hover:border-primary-400"
        >
          <Upload className="h-8 w-8" aria-hidden />
          <span className="font-medium">{sheet?.fileName ?? L('Choose a Marg / Vyapar / Busy export', 'Marg / Vyapar / Busy फ़ाइल चुनें')}</span>
          <span className="text-xs">.xlsx, .xls, .csv</span>
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} />
      </section>

      {error && <Alert>{error}</Alert>}
      {notice && <Alert kind="success">{notice}</Alert>}

      {sheet && (
        <section className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <FileSpreadsheet className="h-5 w-5" aria-hidden /> {L('Match your columns', 'अपने कॉलम मिलाएँ')}
            </h2>
            <button type="button" className="btn-secondary text-sm" onClick={savePreset}>
              <Save className="h-4 w-4" aria-hidden /> {L('Save mapping', 'मैपिंग सेव करें')}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ordered.map((key) => (
              <label key={key} className="text-sm">
                <span className="mb-1 block font-medium text-gray-700">{L(...COLUMN_LABELS[key])}</span>
                <select className="input-field" value={mapping[key]} onChange={(e) => setMapping({ ...mapping, [key]: e.target.value })}>
                  <option value="">{L('— Not in file —', '— फ़ाइल में नहीं —')}</option>
                  {sheet.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {!result && <Alert kind="info">{L('Select the brand name and manufacturer columns to continue.', 'आगे बढ़ने के लिए ब्रांड नाम और निर्माता कॉलम चुनें।')}</Alert>}
        </section>
      )}

      {result && (
        <section className="card space-y-4">
          <h2 className="font-semibold">
            {L('Preview', 'पूर्वावलोकन')}: {result.items.length.toLocaleString('en-IN')} {t('public.medicines', lang)}
          </h2>
          {(result.merged > 0 || result.skipped.length > 0) && (
            <p className="text-sm text-gray-600">
              {result.merged > 0 && L(`${result.merged} repeated rows (batches) were combined. `, `${result.merged} दोहराई गई पंक्तियाँ जोड़ी गईं। `)}
              {result.skipped.length > 0 &&
                L(
                  `${result.skipped.length} rows skipped: ${result.skipped.slice(0, 5).map((s) => `line ${s.line} (${s.reason})`).join(', ')}`,
                  `${result.skipped.length} पंक्तियाँ छोड़ी गईं।`,
                )}
            </p>
          )}
          {noAvailability && (
            <Alert kind="warning">
              {L(
                'No quantity or status column selected, so every medicine will be marked In Stock.',
                'मात्रा या स्थिति कॉलम नहीं चुना गया, इसलिए सभी दवाइयाँ "उपलब्ध" मानी जाएँगी।',
              )}
            </Alert>
          )}
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="px-3 py-2">{t('public.brand_name', lang)}</th>
                  <th className="px-3 py-2">{t('public.manufacturer', lang)}</th>
                  <th className="px-3 py-2 text-right">{t('public.quantity', lang)}</th>
                  <th className="px-3 py-2 text-right">{t('public.mrp', lang)}</th>
                  <th className="px-3 py-2">{t('public.stock_status', lang)}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.items.slice(0, 8).map((item) => (
                  <tr key={`${item.brand_name}|${item.manufacturer}`}>
                    <td className="px-3 py-2">{item.brand_name}</td>
                    <td className="px-3 py-2 text-gray-600">{item.manufacturer}</td>
                    <td className="px-3 py-2 text-right">{item.quantity ?? '-'}</td>
                    <td className="px-3 py-2 text-right">{item.mrp ?? '-'}</td>
                    <td className="px-3 py-2">
                      <span className={item.stock_status === 'In Stock' ? 'badge-green' : 'badge-red'}>
                        {item.stock_status === 'In Stock' ? t('public.in_stock', lang) : t('public.out_of_stock', lang)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <fieldset className="space-y-2 text-sm">
            <legend className="mb-1 font-medium">{L('Import mode', 'इम्पोर्ट का तरीका')}</legend>
            <label className="flex items-start gap-2">
              <input type="radio" className="mt-1" checked={mode === 'merge'} onChange={() => setMode('merge')} />
              <span>{L('Merge: add new medicines and update existing ones', 'मर्ज: नई जोड़ें और पुरानी अपडेट करें')}</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" className="mt-1" checked={mode === 'replace'} onChange={() => setMode('replace')} />
              <span>{L('Full replace: the file becomes your whole stock list', 'पूरी तरह बदलें: यही फ़ाइल आपकी पूरी सूची होगी')}</span>
            </label>
            {mode === 'replace' && (
              <label className="ml-6 flex items-start gap-2 text-red-700">
                <input type="checkbox" className="mt-1" checked={confirmReplace} onChange={(e) => setConfirmReplace(e.target.checked)} />
                <span>{L('Delete medicines that are not in this file', 'जो दवाइयाँ इस फ़ाइल में नहीं हैं उन्हें हटाएँ')}</span>
              </label>
            )}
          </fieldset>

          <button
            type="button"
            className="btn-primary"
            onClick={runImport}
            disabled={importing || result.items.length === 0 || (mode === 'replace' && !confirmReplace)}
          >
            {importing && progress
              ? `${L('Importing…', 'इम्पोर्ट हो रहा है…')} ${progress.done}/${progress.total}`
              : L(`Import ${result.items.length} medicines`, `${result.items.length} दवाइयाँ इम्पोर्ट करें`)}
          </button>
        </section>
      )}
    </div>
  );
}
