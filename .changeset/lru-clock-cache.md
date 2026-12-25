---
"@httpx/lru": minor
---

Add the `clockCacheMs` option to `TimeLruCache`, **1 ms by default**: the time is read once and reused until a timer drops it, which makes `get()`, `has()` and `peek()` faster. It takes a whole number of milliseconds from 1 to 10 (`ClockCacheMs` type), or `false`.

- An expired entry can be returned about 1 ms too long, or longer while the event loop is blocked (synchronous code, chained promises).
- Set `clockCacheMs: false` to read the clock on every access, as before.
- `set()` always reads the clock: an entry keeps its whole ttl, even after a slow synchronous function in `getOrSet()`.
- No effect on Cloudflare Workers, where the clock is read on every access.
