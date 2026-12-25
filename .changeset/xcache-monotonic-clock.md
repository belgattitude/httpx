---
"@httpx/xcache": minor
---

The ttl of `XMemCache` now relies on a monotonic clock (`performance.now()`), from `@httpx/lru`. Adjustments of the system clock (ntp, manual changes) no longer expire entries early, nor keep them longer.

**Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`.
