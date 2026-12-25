---
"@httpx/sieve": minor
---

**Breaking**: the `ttlResolution` option of `TimeSieveCache` is replaced by `clockCacheMs`, the name used by `@httpx/lru`. It works the same way, but only accepts whole milliseconds from 1 to 10 (`ClockCacheMs` type), or `false` (default).

```diff
 new TimeSieveCache({
   maxSize: 1000,
   defaultTTL: 60_000,
-  ttlResolution: 1,
+  clockCacheMs: 1,
 });
```

- Above 10, the constructor throws a `TypeError`: use 10 or less.
- In JavaScript, `ttlResolution` is now ignored: the clock is read on every access.
- `params` returns `clockCacheMs` instead of `ttlResolution`.
