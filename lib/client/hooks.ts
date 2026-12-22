'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ClientError, api } from '@/lib/client/api';
import type { Language } from '@/types';

const LANG_KEY = 'fsda_lang';
const listeners = new Set<() => void>();

function readLang(): Language {
  try {
    return localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

function subscribeLang(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The visitor's language, remembered across pages. */
export function useLang(): [Language, () => void] {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => 'en' as Language);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const toggle = useCallback(() => {
    try {
      localStorage.setItem(LANG_KEY, readLang() === 'hi' ? 'en' : 'hi');
    } catch {
      // Storage can be blocked; the toggle then lasts for this page view only.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [lang, toggle];
}

/** Loads JSON from the API and reloads when the URL changes or reload() is called. */
export function useResource<T>(url: string | null) {
  const [result, setResult] = useState<{ url: string | null; data?: T; error?: ClientError }>({ url: null });
  const [version, setVersion] = useState(0);
  const [lastUrl, setLastUrl] = useState(url);

  // A new URL starts fresh so an old error never applies to it. With no URL
  // nothing is kept: the next one may belong to another sign-in.
  if (url !== lastUrl) {
    setLastUrl(url);
    setResult((previous) => ({ url: null, data: url === null ? undefined : previous.data }));
  }

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    api<T>(url, { signal: controller.signal })
      .then((data) => setResult({ url, data }))
      .catch((error: ClientError) => {
        if (!controller.signal.aborted) setResult((previous) => ({ url, data: previous.data, error }));
      });
    return () => controller.abort();
  }, [url, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return {
    data: result.data,
    error: result.url === url ? result.error : undefined,
    loading: url !== null && result.url !== url,
    reload,
  };
}

/** The value after it has stopped changing for `delay` ms (for search boxes). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
