/** Turns rows from a Marg / Vyapar / Busy export into stock items. */
import { cleanText, parseStockItem, stockKey } from '@/lib/validation';
import type { StockInput, StockStatus } from '@/types';

export const COLUMN_KEYS = [
  'brandName', 'genericName', 'genericSalt', 'manufacturer', 'quantity', 'mrp', 'ptr', 'ptc', 'stockStatus',
] as const;
export type ColumnKey = (typeof COLUMN_KEYS)[number];
export type ColumnMapping = Record<ColumnKey, string>;

export const EMPTY_MAPPING: ColumnMapping = {
  brandName: '', genericName: '', genericSalt: '', manufacturer: '', quantity: '',
  mrp: '', ptr: '', ptc: '', stockStatus: '',
};

/** Header names seen in common exports, best first. */
const ALIASES: Record<ColumnKey, string[]> = {
  brandName: ['brand name', 'brand', 'item name', 'product name', 'medicine name', 'drug name', 'item', 'product', 'medicine', 'particulars', 'description', 'name'],
  genericName: ['generic name', 'generic', 'composition', 'molecule'],
  genericSalt: ['generic salt molecule', 'salt name', 'salt molecule', 'generic salt', 'salt', 'content'],
  manufacturer: ['manufacturer', 'manufacturer name', 'mfr', 'mfg by', 'mfg co', 'company name', 'company', 'marketed by', 'mfg'],
  quantity: ['quantity', 'qty', 'current stock', 'closing stock', 'stock qty', 'cl stock', 'closing qty', 'balance qty', 'balance', 'stock', 'units'],
  mrp: ['mrp', 'm r p', 'max retail price'],
  ptr: ['ptr', 'p t r', 'price to retailer'],
  ptc: ['ptc', 'p t c', 'price to consumer'],
  stockStatus: ['stock status', 'status', 'availability'],
};

/** Headers that must never be picked for a column, e.g. "Company Name" as the brand. */
const EXCLUDE: Partial<Record<ColumnKey, RegExp>> = {
  brandName: /company|mfr|mfg|manufacturer|supplier|generic|salt|firm|party|customer|shop|code/,
  genericName: /salt/,
  manufacturer: /date|batch/,
  quantity: /status|value|amount|rate|date|price|free|min|max|reorder/,
};

function normalizeHeader(value: unknown): string {
  return cleanText(value).toLowerCase().replace(/[._\-/()*:]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function autoMapColumns(headers: string[]): ColumnMapping {
  const normalized = headers.map(normalizeHeader);
  const mapping: ColumnMapping = { ...EMPTY_MAPPING };
  const used = new Set<number>();

  const pick = (key: ColumnKey, matches: (header: string, alias: string) => boolean) => {
    if (mapping[key]) return;
    for (const alias of ALIASES[key]) {
      const index = normalized.findIndex(
        (header, i) => !used.has(i) && header && !EXCLUDE[key]?.test(header) && matches(header, alias),
      );
      if (index >= 0) {
        mapping[key] = headers[index];
        used.add(index);
        return;
      }
    }
  };

  // Exact names first for every column, then whole-word partial matches.
  const order: ColumnKey[] = ['genericSalt', 'genericName', 'manufacturer', 'stockStatus', 'mrp', 'ptr', 'ptc', 'quantity', 'brandName'];
  for (const key of order) pick(key, (header, alias) => header === alias);
  for (const key of order) pick(key, (header, alias) => ` ${header} `.includes(` ${alias} `));

  return mapping;
}

type SheetInput = { data: Uint8Array; type: 'array' } | { data: string; type: 'string'; raw: true };

/**
 * How to hand a file to SheetJS. Text exports (CSV, TSV, or an HTML table saved as
 * .xls) are decoded here so Hindi and other non-ASCII names survive, and are kept
 * as text so that values like "1-2" or "007" are not turned into dates or numbers.
 */
export function toSheetInput(bytes: Uint8Array): SheetInput {
  const startsWith = (...magic: number[]) => magic.every((byte, i) => bytes[i] === byte);
  // .xlsx is a zip archive and .xls an OLE2 compound file (or a bare BIFF stream).
  const binary =
    startsWith(0x50, 0x4b) || startsWith(0xd0, 0xcf, 0x11, 0xe0) || (bytes[0] === 0x09 && [0, 2, 4, 8].includes(bytes[1]));
  if (binary) return { data: bytes, type: 'array' };

  const decode = (encoding: string, fatal = false) => new TextDecoder(encoding, { fatal }).decode(bytes);
  let text: string;
  if (startsWith(0xff, 0xfe)) text = decode('utf-16le');
  else if (startsWith(0xfe, 0xff)) text = decode('utf-16be');
  else {
    try {
      text = decode('utf-8', true);
    } catch {
      text = decode('windows-1252'); // older Windows billing software
    }
  }
  return { data: text, type: 'string', raw: true };
}

/**
 * Exports often start with a shop name, address and date range. Finds the row that
 * looks most like column headings among the first rows.
 */
export function findHeaderRow(rows: unknown[][]): number {
  let best = 0;
  let bestScore = 0;
  rows.slice(0, 25).forEach((row, index) => {
    const mapping = autoMapColumns(row.map((cell) => cleanText(cell)));
    const score = mapping.brandName ? Object.values(mapping).filter(Boolean).length : 0;
    if (score > bestScore) {
      best = index;
      bestScore = score;
    }
  });
  return best;
}

export function parseNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = cleanText(value).replace(/₹|rs\.?|inr|,|\s/gi, '');
  if (!text) return null;
  const number = Number.parseFloat(text);
  return Number.isFinite(number) ? number : null;
}

export function parseStatus(value: unknown): StockStatus | null {
  const text = cleanText(value).toLowerCase();
  if (!text) return null;
  if (/^(out of stock|out|unavailable|not available|no|n|nil|false|0|उपलब्ध नहीं)$/.test(text)) return 'Out of Stock';
  if (/^(in stock|in|available|yes|y|true|1|उपलब्ध)$/.test(text)) return 'In Stock';
  return null;
}

export interface BuildResult {
  items: StockInput[];
  skipped: { line: number; reason: string }[];
  merged: number;
}

/**
 * Builds validated items. Rows for the same brand and manufacturer (for example
 * several batches) are merged and their quantities added up.
 * `firstLine` is the spreadsheet line number of the first data row.
 */
export function buildItems(rows: unknown[][], headers: string[], mapping: ColumnMapping, firstLine = 2): BuildResult {
  const index = (key: ColumnKey) => (mapping[key] ? headers.indexOf(mapping[key]) : -1);
  const columns = Object.fromEntries(COLUMN_KEYS.map((key) => [key, index(key)])) as Record<ColumnKey, number>;
  const items = new Map<string, StockInput>();
  const skipped: BuildResult['skipped'] = [];
  let merged = 0;

  rows.forEach((row, i) => {
    if (row.every((cell) => cleanText(cell) === '')) return;
    const cell = (key: ColumnKey) => (columns[key] >= 0 ? row[columns[key]] : undefined);

    const rawQuantity = parseNumber(cell('quantity'));
    const quantity = columns.quantity >= 0 ? Math.max(0, Math.floor(rawQuantity ?? 0)) : null;
    const price = (key: ColumnKey) => {
      const value = parseNumber(cell(key));
      return value !== null && value > 0 ? value : null;
    };

    const { item, errors } = parseStockItem({
      brand_name: cell('brandName'),
      manufacturer: cell('manufacturer'),
      generic_name: cell('genericName'),
      generic_salt: cell('genericSalt'),
      quantity,
      mrp: price('mrp'),
      ptr: price('ptr'),
      ptc: price('ptc'),
      stock_status: parseStatus(cell('stockStatus')) ?? (quantity === 0 ? 'Out of Stock' : 'In Stock'),
    });
    if (!item) {
      skipped.push({ line: firstLine + i, reason: Object.values(errors)[0] });
      return;
    }

    const key = stockKey(item);
    const existing = items.get(key);
    if (!existing) {
      items.set(key, item);
      return;
    }
    merged += 1;
    items.set(key, {
      ...existing,
      generic_name: item.generic_name ?? existing.generic_name,
      generic_salt: item.generic_salt ?? existing.generic_salt,
      mrp: item.mrp ?? existing.mrp,
      ptr: item.ptr ?? existing.ptr,
      ptc: item.ptc ?? existing.ptc,
      quantity: existing.quantity === null && item.quantity === null ? null : (existing.quantity ?? 0) + (item.quantity ?? 0),
      stock_status: existing.stock_status === 'In Stock' || item.stock_status === 'In Stock' ? 'In Stock' : 'Out of Stock',
    });
  });

  return { items: [...items.values()], skipped, merged };
}
