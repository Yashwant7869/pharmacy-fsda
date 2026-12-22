/** Cloudflare bindings and variables (see wrangler.toml). */
import type { D1Database, R2Bucket, RateLimit } from '@cloudflare/workers-types';

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    BUCKET: R2Bucket;
    LOGIN_LIMITER?: RateLimit;
    PUBLIC_LIMITER?: RateLimit;
    /** Optional platform domain; pharmacies then get <name>.APP_DOMAIN. Empty = free address. */
    APP_DOMAIN?: string;
    /** Extra comma-separated host suffixes that show the platform (e.g. preview hosts). */
    PLATFORM_HOSTS?: string;
    /** "None" only for previews embedded in another site. Defaults to Lax. */
    SESSION_SAMESITE?: string;
    /** CSP frame-ancestors; defaults to 'none'. */
    FRAME_ANCESTORS?: string;
  }
}

export {};
