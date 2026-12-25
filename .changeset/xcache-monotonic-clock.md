---
"@httpx/xcache": minor
---

The ttl of `XMemCache` now relies on a monotonic clock (`performance.now()`), from `@httpx/lru`. Adjustments of the system clock (ntp, manual changes) no longer expire entries early, nor keep them longer.

The new `lru.clockCacheMs` option (1 to 10) reuses the time for a few milliseconds, for faster reads. It's `false` by default: an expired entry is never returned. `getConfig()` returns it when set.

**Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`.
