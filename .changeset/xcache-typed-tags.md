---
"@httpx/xcache": minor
---

Typed cache tags: `defineCacheTags()` defines the tags in one place (`tags.users`, `tags.user(1)`), and `XMemCache<InferCacheTag<typeof tags>>` only accepts those tags in `runAsync()`, `runAsyncEntry()` and `invalidateTags()`. The tags returned by `getTags()`, `getStats()`, `getEntryInfo()`, `entries()` and `meta.tags` are typed as well. Also supported by `createCacheFn()` and `createHonoXCache()` (inferred from an existing `cache`). Types only for existing code: any string is accepted by default.
