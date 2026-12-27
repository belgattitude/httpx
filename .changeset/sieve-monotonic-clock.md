---
"@httpx/sieve": minor
---

`TimeSieveCache` now uses `performance.now()` for the ttl when available, falling back to `Date.now()` in runtimes without a usable performance clock. With an independent performance clock, adjustments of the system clock (ntp, manual changes) don't expire items early or keep them longer; the fallback follows those adjustments. Some performance clocks, including Node's on Linux, stop while the system is suspended, so suspended time may not count toward the ttl. Deployed Cloudflare Workers also don't provide an independent performance clock, so adjustments can affect ttl expiry there.

- `expiresAt()` still returns epoch milliseconds. It is converted using the current system time and can differ by a millisecond between calls.
- **Tests with fake timers**: with a performance clock, changing the date (`vi.setSystemTime()`) no longer expires items. Mock `performance.now()` too and use `vi.advanceTimersByTime()`; when `clockCacheMs` is enabled, fake `setTimeout` as well so advancing timers clears the cached clock. The `Date.now()` fallback follows fake system time.
- Cloudflare Workers get a dedicated build that always reads the clock, with the `workerd` export condition. Wrangler selects it; other bundlers must configure the condition. In deployed Workers, `performance.now()` is not independent of `Date.now()`.
