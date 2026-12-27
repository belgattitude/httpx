---
"@httpx/lru": minor
---

Add the `clockCacheMs` option to `TimeLruCache`: the time is read once and reused until a timer drops it, which makes `get()` about 3x faster. It takes a whole number of milliseconds from 1 to 10 (`ClockCacheMs` type), or `false`, the default.

- With `false`, the clock is read on every expiry check: `get()`, `has()` and `peek()` don't return expired values. `get()` and `has()` remove expired entries and call `onEviction`; `peek()` returns `undefined` without removing the entry. Iteration doesn't check expiry and may still yield an expired entry until a lookup evicts it.
- When set, an expired entry can be returned about that much too long, or longer while the event loop is blocked (synchronous code, chained promises).
- `set()` always reads the clock: an entry keeps its whole ttl, even after a slow synchronous function in `getOrSet()`.
- No effect on Cloudflare Workers, where a timer is lost at the end of the request: they get a dedicated build selected by the `workerd` export condition. Wrangler selects it; if another tool bundles your Worker, configure that condition too. Without it, the timer can be lost and the cached clock can stay stale, so don't enable `clockCacheMs`.
