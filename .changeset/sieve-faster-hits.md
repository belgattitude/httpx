---
"@httpx/sieve": patch
---

Faster hits and smaller bundles. The visited bit is only written when not already set (a typed array store costs about as much as the map lookup), so `SieveCache.get()` is about 1.5x faster and `TimeSieveCache.get()` with `ttlResolution` about 1.35x. Evicting `set()` reuses the victim's slot directly (5 to 12% faster). The slot arrays now live in the cache classes as private fields: about 7% smaller (`SieveCache` 841 B, `TimeSieveCache` 1.14 kB, brotli). `ttlResolution` now takes `false` (the default, exact clock) or a positive number of ms: `0` is no longer accepted.
