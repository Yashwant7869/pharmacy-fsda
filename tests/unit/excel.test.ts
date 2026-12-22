import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { autoMapColumns, buildItems, findHeaderRow, parseNumber, parseStatus, toSheetInput } from '@/lib/excel';

/** Reads a file the way the import page does. */
function rowsOf(bytes: Uint8Array): unknown[][] {
  const { data, ...options } = toSheetInput(bytes);
  const book = XLSX.read(data, options);
  return XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[0]], { header: 1, raw: true, defval: '' });
}

const utf8 = (text: string) => new TextEncoder().encode(text);

describe('column matching', () => {
  it('reads Marg-style headings without mistaking the company for the brand', () => {
    const mapping = autoMapColumns(['Company Name', 'Item Name', 'Closing Stock', 'M.R.P.', 'Item Code', 'Batch']);
    expect(mapping).toMatchObject({ manufacturer: 'Company Name', brandName: 'Item Name', quantity: 'Closing Stock', mrp: 'M.R.P.' });
  });

  it('finds the heading row below the shop name and date range', () => {
    const rows = [['Sharma Medical'], ['Stock as on 01/12/2026'], [], ['Product Name', 'Mfg', 'Qty'], ['A', 'B', 1]];
    expect(findHeaderRow(rows)).toBe(3);
  });

  it('parses prices and availability words', () => {
    expect(parseNumber('₹ 1,234.50')).toBe(1234.5);
    expect(parseNumber('')).toBeNull();
    expect(parseStatus('Not Available')).toBe('Out of Stock');
    expect(parseStatus('उपलब्ध')).toBe('In Stock');
    expect(parseStatus('5')).toBeNull();
  });
});

describe('building items', () => {
  it('combines batches and reports unusable rows with their line numbers', () => {
    const headers = ['Item', 'Company', 'Qty', 'MRP'];
    const mapping = autoMapColumns(headers);
    const result = buildItems(
      [['Dolo', 'Micro', 0, 30], ['dolo', 'MICRO', 5, 0], ['', 'Nobody', 1, 1], ['', '', '', '']],
      headers,
      mapping,
      5,
    );
    expect(result.items).toEqual([
      expect.objectContaining({ brand_name: 'Dolo', quantity: 5, mrp: 30, stock_status: 'In Stock' }),
    ]);
    expect(result.merged).toBe(1);
    expect(result.skipped).toEqual([{ line: 7, reason: 'Brand name is required' }]);
  });
});

describe('file decoding', () => {
  it('keeps Hindi text and date-like names in a UTF-8 CSV without a byte-order mark', () => {
    expect(rowsOf(utf8('Item,Company,Qty\nपैरासिटामोल,1-2,007\nMAY-10,Cipla,4'))).toEqual([
      ['Item', 'Company', 'Qty'],
      ['पैरासिटामोल', '1-2', '007'],
      ['MAY-10', 'Cipla', '4'],
    ]);
  });

  it('falls back to Windows-1252 for older software', () => {
    const latin1 = Uint8Array.from('Item,Company\nMecobalamin 1500µg,Sun', (c) => c.charCodeAt(0));
    expect(rowsOf(latin1)[1]).toEqual(['Mecobalamin 1500µg', 'Sun']);
  });

  it('reads .xlsx files as binary with numbers intact', () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Item', 'Qty'], ['दवा', 12]]), 'S');
    const bytes = new Uint8Array(XLSX.write(book, { type: 'array', bookType: 'xlsx' }));
    expect(toSheetInput(bytes).type).toBe('array');
    expect(rowsOf(bytes)).toEqual([['Item', 'Qty'], ['दवा', 12]]);
  });
});
