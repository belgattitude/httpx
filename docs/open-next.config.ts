import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  // Pages are prerendered at build time and never revalidated: serve them from
  // the static assets, before loading the Next.js server
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
