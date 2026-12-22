import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

export default defineCloudflareConfig({
  // Pre-rendered pages are served from static assets instead of being rendered again.
  incrementalCache: staticAssetsIncrementalCache,
});
