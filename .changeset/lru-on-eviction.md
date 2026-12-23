---
"@httpx/lru": minor
---

Fix `LruCache` and `TimeLruCache` when the `onEviction` callback uses the cache, or throws:

- The size could grow without limit, above `maxSize`, when it called `get`, `has` or `set` for the evicted key, or when it threw an error.
- An entry added again by the callback was lost, i.e. to keep it in the cache or to refresh an expired one.
- `TimeLruCache` exceeded the call stack when it read an expired key, and iterating could never end in some rare cases.

**The callback is now called after the entry is removed**, like the one of `@httpx/sieve`. It was called before. Inside the callback, `size` is one less, and `peek()` or `expiresAt()` of the evicted key return `undefined`. Use the `value` given to the callback.
