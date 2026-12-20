// Cloudflare Bindings for Next.js on Pages
export interface CloudflareEnv {
  DB: D1Database;
  BUCKET: R2Bucket;
  EDGE_CACHE: KVNamespace;
  APP_DOMAIN: string;
  JWT_SECRET: string;
}
