---
"@httpx/stable-hash": minor
"@httpx/xcache": patch
---

Fix different values having the same key. The most important one is `undefined` and the text `"[undefined]"`: when a cache key contains an optional query param, a request to `?category=[undefined]` could fill the entry of the page without filter, for everyone.

These had the same key too, or the same hash:

- `1n` and `"[1n]"`.
- `NaN`, `Infinity`, `-Infinity`, an invalid `Date` and `null`.
- An object with a `__proto__` key, i.e. from `JSON.parse`, and the same one without it.
- `[undefined, true]` and `[true, undefined]`.

Arrays of 3 bigints or more are now sorted, as documented.

**The keys and hashes of these values change**: `NaN`, `Infinity`, invalid dates, strings starting with a `[`, objects with a `__proto__` key, arrays of bigints and some arrays containing `undefined`. If you persist them, i.e. in redis, these entries will be computed again. The others are the same.
