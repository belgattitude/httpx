---
"@httpx/lru": minor
---

Add the `clockCacheMs` option to `TimeLruCache`: the time is read once and reused until a timer drops it, which makes `get()` about 3x faster. It takes a whole number of milliseconds from 1 to 10 (`ClockCacheMs` type), or `false`, the default.

- With `false`, the clock is read on every access as before: an expired entry is never returned.
- When set, an expired entry can be returned about that much too long, or longer while the event loop is blocked (synchronous code, chained promises).
- `set()` always reads the clock: an entry keeps its whole ttl, even after a slow synchronous function in `getOrSet()`.
- No effect on Cloudflare Workers, where a timer is lost at the end of the request: they get a dedicated build, with the `workerd` export condition.
