---
"@httpx/lru": minor
---

`TimeLruCache` now uses an independent monotonic clock (`performance.now()`) for the ttl when the runtime provides one, instead of `Date.now()`. Runtimes without a usable `performance.now()` fall back to `Date.now()`, where system clock adjustments (ntp, manual changes) can expire entries early or keep them longer. Some runtimes, including deployed Cloudflare Workers, don't provide an independent performance clock.

- `expiresAt()` still returns epoch milliseconds. It's computed from the current system time, and can differ by a millisecond between calls.
- **Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`. If `clockCacheMs` is enabled, fake `setTimeout` as well so advancing timers clears the cached clock.
- Reading this clock costs the same on Node, and about 5 ns more on Bun: `get()` is about 20% slower there. See `clockCacheMs` for faster reads.
- On some platforms, i.e. Linux, this clock stops while the system is suspended: the time asleep doesn't count in the ttl.
