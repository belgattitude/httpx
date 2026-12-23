---
"@httpx/lru": patch
"@httpx/xcache": patch
---

Fix entries that never expire when their `ttl` is `NaN`, i.e. computed from a missing environment variable. `maxTTL` didn't cap them either.

- `TimeLruCache`: `set()` and `getOrSet()` now throw a `TypeError` when the `ttl` isn't a number, and leave the cache unchanged.
- `XMemCache`: `runAsync()` and `runAsyncEntry()` reject with the same error when they have to store an entry.
