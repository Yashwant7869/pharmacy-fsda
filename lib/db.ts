import { CloudflareEnv } from '@/cloudflare-types';

export function getDB(env: CloudflareEnv): D1Database {
  return env.DB;
}

export function getBucket(env: CloudflareEnv): R2Bucket {
  return env.BUCKET;
}

export function getKV(env: CloudflareEnv): KVNamespace {
  return env.EDGE_CACHE;
}

// Helper to get bindings from Cloudflare context
export function getBindings(request: Request): CloudflareEnv {
  const ctx = (request as any).__cloudflare__?.env || process.env as any;
  return ctx as CloudflareEnv;
}
