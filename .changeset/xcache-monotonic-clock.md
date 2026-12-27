---
"@httpx/xcache": minor
---

The ttl of `XMemCache` now relies on a monotonic clock (`performance.now()`), from `@httpx/lru`, when available. Runtimes without a usable `performance.now()` fall back to `Date.now()`, where system clock adjustments (ntp, manual changes) can expire entries early or keep them longer.

The new `lru.clockCacheMs` option (1 to 10) reuses the time for a few milliseconds, for faster reads. It's `false` by default: an expired entry is never returned. `getConfig()` returns it when set.

**Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`.
