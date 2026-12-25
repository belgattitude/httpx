---
"@httpx/sieve": minor
---

`TimeSieveCache` now uses a monotonic clock (`performance.now()`) for the ttl, instead of `Date.now()`. Adjustments of the system clock (ntp, manual changes) no longer expire items early, nor keep them longer.

- `expiresAt()` still returns epoch milliseconds. It's computed from the current system time, and can differ by a millisecond between calls.
- **Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the items. Mock `performance` too, and use `vi.advanceTimersByTime()`.
- On some platforms, i.e. Linux, this clock stops while the system is suspended: the time asleep doesn't count in the ttl.
- Cloudflare Workers get a dedicated build that always reads the clock, with the `workerd` export condition. It was a check at runtime.
