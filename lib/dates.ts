/**
 * Date helpers. The business runs on India Standard Time (UTC+5:30, no DST).
 * D1's datetime('now') returns "YYYY-MM-DD HH:MM:SS" in UTC without a zone.
 */
import type { Language } from '@/types';

/** A stock list older than this many days is overdue (the circular asks for weekly updates). */
export const STOCK_UPDATE_DAYS = 7;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTHS: Record<Language, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
};

export function parseTimestamp(value: string | null | undefined): Date | null {
  if (!value) return null;
  const sqlite = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value);
  const date = new Date(sqlite ? `${value.replace(' ', 'T')}Z` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Calendar date (YYYY-MM-DD) in India for an instant. */
export function istDate(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function todayIST(now = new Date()): string {
  return istDate(now);
}

export function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "05 Jan 2026" for a date-only value, or the IST date of a timestamp. */
export function formatDate(value: string | null | undefined, lang: Language = 'en'): string {
  if (!value) return lang === 'hi' ? 'उपलब्ध नहीं' : 'Not provided';
  let ymd = value;
  if (!isDateOnly(value)) {
    const date = parseTimestamp(value);
    if (!date) return value;
    ymd = istDate(date);
  }
  const [year, month, day] = ymd.split('-').map(Number);
  return `${String(day).padStart(2, '0')} ${MONTHS[lang][month - 1]} ${year}`;
}

/** Whole calendar days (IST) since a timestamp; null if there is none. */
export function daysSince(value: string | null | undefined, now = new Date()): number | null {
  const date = parseTimestamp(value);
  return date ? Math.max(0, dayDiff(istDate(date), todayIST(now))) : null;
}

/** Whole calendar days from today (IST) until a date; negative once it has passed. */
export function daysUntil(dateOnly: string | null | undefined, now = new Date()): number | null {
  return dateOnly && isDateOnly(dateOnly) ? dayDiff(todayIST(now), dateOnly) : null;
}

export function isStockOverdue(lastUpdated: string | null | undefined, now = new Date()): boolean {
  const days = daysSince(lastUpdated, now);
  return days === null || days >= STOCK_UPDATE_DAYS;
}
