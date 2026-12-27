---
"@httpx/xcache": minor
---

The ttl of `XMemCache` now relies on an independent monotonic clock (`performance.now()`), from `@httpx/lru`, when the runtime provides one. Runtimes without a usable `performance.now()` fall back to `Date.now()`, where system clock adjustments (ntp, manual changes) can expire entries early or keep them longer. Some runtimes, including deployed Cloudflare Workers, don't provide an independent performance clock.

The new `lru.clockCacheMs` option (1 to 10) reuses the time for a few milliseconds, for faster reads. It's `false` by default: `get()`, `has()` and `peek()` check expiry on every call; `get()` and `has()` remove expired entries, but `peek()` only returns `undefined`. With clock caching enabled, expiry checks can use a stale time until the timer refreshes it. Iteration can still yield expired entries until a lookup evicts them. `getConfig()` returns the option when set.

**Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`. If `lru.clockCacheMs` is enabled, fake `setTimeout` as well so advancing timers clears the cached clock.

Hono weak ETags now use per-entry revisions rather than the wall-clock creation timestamp, so a clock rollback can't make a replacement entry reuse an earlier validator.
