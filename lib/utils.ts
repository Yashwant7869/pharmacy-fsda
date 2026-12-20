import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(dateStr: string | null, lang: 'en' | 'hi' = 'en'): string {
  if (!dateStr) return lang === 'hi' ? 'अपडेट नहीं' : 'Not Updated';
  const date = new Date(dateStr);
  const months_en = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const months_hi = ['जन', 'फर', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्ट', 'नव', 'दिस'];
  const months = lang === 'hi' ? months_hi : months_en;
  return `${date.getDate().toString().padStart(2, '0')} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function daysSince(dateStr: string | null): number {
  if (!dateStr) return 999;
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export function generateSubdomain(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/\s+/g, '')
    .slice(0, 30);
}

export function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

// Rate limiting using KV (simplified)
export async function checkRateLimit(
  kv: KVNamespace,
  key: string,
  maxRequests: number = 10,
  windowSeconds: number = 60
): Promise<boolean> {
  const now = Date.now();
  const cacheKey = `rate:${key}`;
  
  try {
    const data = await kv.get(cacheKey, 'json') as { count: number; resetAt: number } | null;
    
    if (!data || now > data.resetAt) {
      await kv.put(cacheKey, JSON.stringify({ count: 1, resetAt: now + windowSeconds * 1000 }), {
        expirationTtl: windowSeconds + 10,
      });
      return true;
    }
    
    if (data.count >= maxRequests) {
      return false;
    }
    
    await kv.put(cacheKey, JSON.stringify({ count: data.count + 1, resetAt: data.resetAt }), {
      expirationTtl: windowSeconds + 10,
    });
    return true;
  } catch {
    return true; // Allow on error
  }
}

// Cache helpers
export async function getCached(
  kv: KVNamespace,
  key: string
): Promise<any | null> {
  try {
    return await kv.get(key, 'json');
  } catch {
    return null;
  }
}

export async function setCached(
  kv: KVNamespace,
  key: string,
  value: any,
  ttlSeconds: number = 3600
): Promise<void> {
  try {
    await kv.put(key, JSON.stringify(value), {
      expirationTtl: ttlSeconds,
    });
  } catch {
    // Ignore cache errors
  }
}

export async function invalidateCache(
  kv: KVNamespace,
  pharmacyId: number
): Promise<void> {
  try {
    await kv.delete(`pharmacy:${pharmacyId}`);
    await kv.delete(`pharmacy:subdomain:${pharmacyId}`);
  } catch {
    // Ignore
  }
}
