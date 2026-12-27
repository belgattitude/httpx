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
- In JavaScript, `ttlResolution` is now ignored: the clock is read on every expiry check.
- `params` returns `clockCacheMs` instead of `ttlResolution`.
- With `false` (the default), each expiry check reads the clock. With a value from 1 to 10, `get()`, `has()` and `peek()` may treat an expired item as live until the cached time is refreshed, or longer while the event loop is blocked. `set()` always reads a fresh time.
- The Cloudflare Workers build ignores `clockCacheMs` because timers are lost at the end of a request. Wrangler selects it with the `workerd` export condition; configure that condition when using another bundler.
