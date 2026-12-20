'use client';

import { useState, useEffect, useRef } from 'react';
import { Upload, Download, Save, CheckCircle, FileSpreadsheet, Eye } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Language, ImportPreset, StockImportRow } from '@/types';
import { t } from '@/lib/i18n';

export default function ExcelImportPage() {
  const [lang, setLang] = useState<Language>('en');
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<any[][]>([]);
  const [mapping, setMapping] = useState<ImportPreset>({
    brandName: '',
    genericName: '',
    genericSalt: '',
    manufacturer: '',
    quantity: '',
    mrp: '',
    ptr: '',
    ptc: '',
    stockStatus: '',
  });
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('merge');
  const [preview, setPreview] = useState<StockImportRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [savedPreset, setSavedPreset] = useState<ImportPreset | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const pharmacyData = localStorage.getItem('pharma_data');
    if (pharmacyData) {
      const p = JSON.parse(pharmacyData);
      if (p.import_preset) {
        try {
          const preset = JSON.parse(p.import_preset);
          setSavedPreset(preset);
        } catch {}
      }
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

        if (jsonData.length < 2) {
          alert('File must have at least a header row and one data row');
          return;
        }

        const headers = (jsonData[0] as string[]).map((h) => String(h || '').trim());
        const dataRows = jsonData.slice(1).filter((row) => row.some((cell) => cell !== null && cell !== ''));

        setHeaders(headers);
        setData(dataRows);
        autoMapColumns(headers);
      } catch (err) {
        console.error('Parse error:', err);
        alert('Failed to parse file. Please check the format.');
      }
    };
    reader.readAsArrayBuffer(selectedFile);
  };

  const autoMapColumns = (headers: string[]) => {
    const lowerHeaders = headers.map((h) => h.toLowerCase());
    
    const findMatch = (keywords: string[]): string => {
      for (const keyword of keywords) {
        const idx = lowerHeaders.findIndex((h) => h.includes(keyword));
        if (idx >= 0) return headers[idx];
      }
      return '';
    };

    setMapping({
      brandName: findMatch(['brand', 'name', 'product', 'medicine', 'item', 'drug']),
      genericName: findMatch(['generic', 'composition', 'molecule']),
      genericSalt: findMatch(['salt', 'salt name', 'molecule name']),
      manufacturer: findMatch(['manufacturer', 'mfr', 'company', 'maker']),
      quantity: findMatch(['qty', 'quantity', 'stock', 'qty.', 'units']),
      mrp: findMatch(['mrp', 'max retail']),
      ptr: findMatch(['ptr', 'price to retailer']),
      ptc: findMatch(['ptc', 'price to consumer']),
      stockStatus: findMatch(['status', 'availability']),
    });
  };

  const applyPreset = () => {
    if (savedPreset) {
      setMapping(savedPreset);
    }
  };

  const savePreset = () => {
    const pharmacyData = localStorage.getItem('pharma_data');
    if (!pharmacyData) return;

    const pharmacy = JSON.parse(pharmacyData);
    pharmacy.import_preset = JSON.stringify(mapping);
    localStorage.setItem('pharma_data', JSON.stringify(pharmacy));
    setSavedPreset(mapping);

    // Also save to server
    const token = localStorage.getItem('pharma_token');
    fetch('/api/pharmacy', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ import_preset: JSON.stringify(mapping) }),
    });
  };

  // Generate preview from mapping
  useEffect(() => {
    if (headers.length === 0 || data.length === 0) return;

    const brandIdx = headers.indexOf(mapping.brandName);
    const genericIdx = mapping.genericName ? headers.indexOf(mapping.genericName) : -1;
    const saltIdx = mapping.genericSalt ? headers.indexOf(mapping.genericSalt) : -1;
    const mfrIdx = headers.indexOf(mapping.manufacturer);
    const qtyIdx = mapping.quantity ? headers.indexOf(mapping.quantity) : -1;
    const mrpIdx = mapping.mrp ? headers.indexOf(mapping.mrp) : -1;
    const ptrIdx = mapping.ptr ? headers.indexOf(mapping.ptr) : -1;
    const ptcIdx = mapping.ptc ? headers.indexOf(mapping.ptc) : -1;

    if (brandIdx < 0 || mfrIdx < 0) {
      setPreview([]);
      return;
    }

    const previewRows: StockImportRow[] = data.slice(0, 5).map((row) => ({
      brand_name: String(row[brandIdx] || ''),
      generic_name: genericIdx >= 0 ? String(row[genericIdx] || '') : undefined,
      generic_salt: saltIdx >= 0 ? String(row[saltIdx] || '') : undefined,
      manufacturer: String(row[mfrIdx] || ''),
      quantity: qtyIdx >= 0 ? parseInt(row[qtyIdx]) || 0 : undefined,
      mrp: mrpIdx >= 0 ? parseFloat(row[mrpIdx]) || undefined : undefined,
      ptr: ptrIdx >= 0 ? parseFloat(row[ptrIdx]) || undefined : undefined,
      ptc: ptcIdx >= 0 ? parseFloat(row[ptcIdx]) || undefined : undefined,
      stock_status: (qtyIdx >= 0 && parseInt(row[qtyIdx]) > 0 ? 'In Stock' : 'Out of Stock') as 'In Stock' | 'Out of Stock',
    })).filter((r) => r.brand_name && r.manufacturer);

    setPreview(previewRows);
  }, [mapping, headers, data]);

  const handleImport = async () => {
    if (preview.length === 0) {
      alert('Please map at least Brand Name and Manufacturer columns');
      return;
    }

    setImporting(true);
    setImportResult(null);

    const brandIdx = headers.indexOf(mapping.brandName);
    const genericIdx = mapping.genericName ? headers.indexOf(mapping.genericName) : -1;
    const saltIdx = mapping.genericSalt ? headers.indexOf(mapping.genericSalt) : -1;
    const mfrIdx = headers.indexOf(mapping.manufacturer);
    const qtyIdx = mapping.quantity ? headers.indexOf(mapping.quantity) : -1;
    const mrpIdx = mapping.mrp ? headers.indexOf(mapping.mrp) : -1;
    const ptrIdx = mapping.ptr ? headers.indexOf(mapping.ptr) : -1;
    const ptcIdx = mapping.ptc ? headers.indexOf(mapping.ptc) : -1;

    const medicines: StockImportRow[] = data.map((row) => ({
      brand_name: String(row[brandIdx] || ''),
      generic_name: genericIdx >= 0 ? String(row[genericIdx] || '') : undefined,
      generic_salt: saltIdx >= 0 ? String(row[saltIdx] || '') : undefined,
      manufacturer: String(row[mfrIdx] || ''),
      quantity: qtyIdx >= 0 ? parseInt(row[qtyIdx]) || 0 : undefined,
      mrp: mrpIdx >= 0 ? parseFloat(row[mrpIdx]) || undefined : undefined,
      ptr: ptrIdx >= 0 ? parseFloat(row[ptrIdx]) || undefined : undefined,
      ptc: ptcIdx >= 0 ? parseFloat(row[ptcIdx]) || undefined : undefined,
      stock_status: (qtyIdx >= 0 && parseInt(row[qtyIdx]) > 0 ? 'In Stock' : 'Out of Stock') as 'In Stock' | 'Out of Stock',
    })).filter((r) => r.brand_name && r.manufacturer);

    const token = localStorage.getItem('pharma_token');
    try {
      const res = await fetch('/api/stock/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ medicines, mode: importMode }),
      });

      const result: any = await res.json();
      if (res.ok) {
        setImportResult(`✅ Import successful! Inserted: ${result.stats.inserted}, Updated: ${result.stats.updated}, Total: ${result.stats.total}`);
      } else {
        setImportResult(`❌ Import failed: ${result.error}`);
      }
    } catch (err) {
      setImportResult('❌ Network error during import');
    }
    setImporting(false);
  };

  const downloadSample = () => {
    const sampleData = [
      ['Brand Name', 'Generic Name', 'Generic Salt/Molecule', 'Manufacturer', 'Quantity', 'MRP', 'PTR', 'PTC'],
      ['Dolo 650', 'Paracetamol', 'Paracetamol 650mg', 'Micro Labs', '100', '30.00', '25.50', '30.00'],
      ['Augmentin 625', 'Amoxicillin + Clavulanate', 'Amox 500mg + Clav 125mg', 'GSK', '50', '142.00', '120.00', '142.00'],
      ['Azithral 500', 'Azithromycin', 'Azithromycin 500mg', 'Alembic', '0', '100.00', '85.00', '100.00'],
      ['Cetzine', 'Cetirizine', 'Cetirizine 10mg', 'Dr. Reddy\'s', '200', '18.00', '15.00', '18.00'],
      ['Pan 40', 'Pantoprazole', 'Pantoprazole 40mg', 'Alkem', '75', '53.00', '45.00', '53.00'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stock');
    XLSX.writeFile(wb, 'pharmacy_stock_sample.xlsx');
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.excel_import', lang)}</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} className="btn-secondary text-sm">
            {t('lang.switch', lang)}
          </button>
          <button onClick={downloadSample} className="btn-secondary text-sm">
            <Download className="h-4 w-4" />
            {t('admin.download_sample', lang)}
          </button>
        </div>
      </div>

      {/* Step 1: Upload File */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Upload className="h-5 w-5 text-primary-600" />
          {lang === 'hi' ? 'चरण 1: फ़ाइल अपलोड करें' : 'Step 1: Upload File'}
        </h2>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-primary-400 hover:bg-primary-50 transition-colors"
        >
          <FileSpreadsheet className="h-10 w-10 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">
            {file ? file.name : (lang === 'hi' ? 'Marg / Vyapar / Busy Excel अपलोड करें' : 'Upload Marg / Vyapar / Busy Excel')}
          </p>
          <p className="text-sm text-gray-400 mt-1">.xlsx, .xls, .csv supported</p>
        </button>
        {file && (
          <div className="mt-3 flex items-center gap-2 text-sm text-green-700">
            <CheckCircle className="h-4 w-4" />
            {data.length} rows loaded from {file.name}
          </div>
        )}
      </div>

      {/* Step 2: Column Mapping */}
      {headers.length > 0 && (
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-primary-600" />
              {t('admin.column_mapper', lang)}
            </h2>
            <div className="flex gap-2">
              {savedPreset && (
                <button onClick={applyPreset} className="btn-secondary text-sm">
                  <Eye className="h-4 w-4" /> Use Saved Preset
                </button>
              )}
              <button onClick={savePreset} className="btn-secondary text-sm">
                <Save className="h-4 w-4" /> {t('admin.save_preset', lang)}
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <MappingSelect
              label={lang === 'hi' ? 'ब्रांड नाम *' : 'Brand Name *'}
              value={mapping.brandName}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, brandName: v })}
            />
            <MappingSelect
              label={lang === 'hi' ? 'जेनरिक नाम' : 'Generic Name'}
              value={mapping.genericName}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, genericName: v })}
              allowEmpty
            />
            <MappingSelect
              label={lang === 'hi' ? 'जेनरिक सॉल्ट/अणु' : 'Generic Salt/Molecule'}
              value={mapping.genericSalt}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, genericSalt: v })}
              allowEmpty
            />
            <MappingSelect
              label={lang === 'hi' ? 'निर्माता *' : 'Manufacturer *'}
              value={mapping.manufacturer}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, manufacturer: v })}
            />
            <MappingSelect
              label={lang === 'hi' ? 'मात्रा' : 'Quantity'}
              value={mapping.quantity}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, quantity: v })}
              allowEmpty
            />
            <MappingSelect
              label="MRP"
              value={mapping.mrp}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, mrp: v })}
              allowEmpty
            />
            <MappingSelect
              label="PTR"
              value={mapping.ptr}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, ptr: v })}
              allowEmpty
            />
            <MappingSelect
              label="PTC"
              value={mapping.ptc}
              options={headers}
              onChange={(v) => setMapping({ ...mapping, ptc: v })}
              allowEmpty
            />
          </div>
        </div>
      )}

      {/* Step 3: Import Mode & Preview */}
      {preview.length > 0 && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary-600" />
            {t('admin.preview', lang)} ({lang === 'hi' ? 'पहली 5 पंक्तियाँ' : 'First 5 rows'})
          </h2>

          {/* Import Mode Toggle */}
          <div className="flex items-center gap-4 mb-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="text-primary-600"
              />
              <span className="text-sm font-medium">{t('admin.merge_update', lang)}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="text-primary-600"
              />
              <span className="text-sm font-medium">{t('admin.full_replace', lang)}</span>
            </label>
          </div>

          {/* Preview Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm border">
              <thead>
                <tr className="bg-gray-50">
                  <th className="py-2 px-3 text-left border">{t('public.brand_name', lang)}</th>
                  <th className="py-2 px-3 text-left border">{t('public.manufacturer', lang)}</th>
                  <th className="py-2 px-3 text-right border">{t('public.quantity', lang)}</th>
                  <th className="py-2 px-3 text-center border">{t('public.stock_status', lang)}</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-2 px-3 border">{row.brand_name}</td>
                    <td className="py-2 px-3 border">{row.manufacturer}</td>
                    <td className="py-2 px-3 border text-right">{row.quantity || '-'}</td>
                    <td className="py-2 px-3 border text-center">
                      <span className={row.stock_status === 'In Stock' ? 'badge-green' : 'badge-red'}>
                        {row.stock_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Import Button */}
          <div className="mt-6 flex items-center gap-4">
            <button onClick={handleImport} disabled={importing} className="btn-primary">
              {importing ? 'Importing...' : `Import ${data.length} medicines`}
            </button>
            <span className="text-sm text-gray-500">
              Mode: {importMode === 'merge' ? t('admin.merge_update', lang) : t('admin.full_replace', lang)}
            </span>
          </div>

          {/* Import Result */}
          {importResult && (
            <div className={`mt-4 p-3 rounded-lg text-sm ${importResult.startsWith('✅') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {importResult}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MappingSelect({
  label,
  value,
  options,
  onChange,
  allowEmpty = false,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  allowEmpty?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field text-sm"
      >
        {allowEmpty && <option value="">-- None --</option>}
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}
