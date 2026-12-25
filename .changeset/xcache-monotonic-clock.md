---
"@httpx/xcache": minor
---

The ttl of `XMemCache` now relies on a monotonic clock (`performance.now()`), from `@httpx/lru`. Adjustments of the system clock (ntp, manual changes) no longer expire entries early, nor keep them longer.

The time is also reused for 1 ms: an expired entry can be returned about that much too long, or longer while the event loop is blocked. Set the new `lru.ttlResolution` option to `false` to read the clock on every access, as before. `getConfig()` returns it, unless it's `false`.

**Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` and `setTimeout` too, and use `vi.advanceTimersByTime()`.
