# @httpx/sieve

## 0.1.1

### Patch Changes

- [#3026](https://github.com/belgattitude/httpx/pull/3026) [`0ddbbc4`](https://github.com/belgattitude/httpx/commit/0ddbbc455120978b4bf485648b8120b7bff4723b) Thanks [@belgattitude](https://github.com/belgattitude)! - Faster hits and smaller bundles. The visited bit is only written when not already set (a typed array store costs about as much as the map lookup), so `SieveCache.get()` is about 1.5x faster and `TimeSieveCache.get()` with `ttlResolution` about 1.35x. Evicting `set()` reuses the victim's slot directly (5 to 12% faster). The slot arrays now live in the cache classes as private fields: about 7% smaller (`SieveCache` 841 B, `TimeSieveCache` 1.14 kB, brotli). `ttlResolution` now takes `false` (the default, exact clock) or a positive number of ms: `0` is no longer accepted.

- [#3022](https://github.com/belgattitude/httpx/pull/3022) [`01ca2b5`](https://github.com/belgattitude/httpx/commit/01ca2b51448579872a1744cdf8bee10a79ea08a1) Thanks [@belgattitude](https://github.com/belgattitude)! - Index based `SieveCache` and `TimeSieveCache`: entries are stored in parallel arrays (typed arrays for the queue links, visited bit and expiry) addressed by a slot index instead of one linked node object per entry. About 34% (`SieveCache`) to 40% (`TimeSieveCache`) less memory per entry and 27 to 50% faster `set()` when the cache is evicting. The public API and behaviour are unchanged, except that `maxSize` must now fit in a signed 32-bit integer.

## 0.1.0

### Minor Changes

- [#3009](https://github.com/belgattitude/httpx/pull/3009) [`002ec59`](https://github.com/belgattitude/httpx/commit/002ec5998b993c50a636cb8c0fa383975b9405f1) Thanks [@belgattitude](https://github.com/belgattitude)! - New package `@httpx/sieve`: `SieveCache` and `TimeSieveCache` (with TTL), O(1) SIEVE eviction with an API compatible with `@httpx/lru`.
