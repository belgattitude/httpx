# @httpx/sieve

## 0.2.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 14.1 kB | 10.3 kB | -27%   |
  | Download         | 19.8 kB | 19.4 kB | -2%    |
  
  The code is the same, and the size of your bundles doesn't change.

## 0.2.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 22.12.0 | 22.15.0 |
  | Chrome            | 109     | 116     |
  | Edge              | 156     | 156     |
  | Firefox           | 153     | 121     |
  | Safari            | 26.6    | 17.6    |
  | Safari on iOS     | 18.5    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes are unchanged (size-limit, minified and brotlied).

## 0.1.3

### Patch Changes

- [#3079](https://github.com/belgattitude/httpx/pull/3079) [`41d6783`](https://github.com/belgattitude/httpx/commit/41d6783c7db02a1855e9ff9cd46baff89a20e476) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix `TimeSieveCache` on Cloudflare Workers with the `ttlResolution` option:
  
  - Entries could never expire in a cache shared between requests. The time is reused until a timer clears it, but Workers cancels the timers at the end of the request that created them.
  - Using the cache in the global scope, i.e. to fill it at startup, threw an error as timers aren't allowed there.
  
  The clock is now always exact on Workers. Nothing changes without `ttlResolution`, and on the other runtimes.

## 0.1.2

### Patch Changes

- [#3063](https://github.com/belgattitude/httpx/pull/3063) [`dac0716`](https://github.com/belgattitude/httpx/commit/dac07161d803e7120672d795667fa89dc1f2a03c) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix `TimeSieveCache` entries that never expire when their `ttl` is `NaN`, i.e. computed from a missing environment variable. `maxTTL` didn't cap them either. `set()` and `getOrSet()` now throw a `TypeError` when the `ttl` isn't a number, and leave the cache unchanged.

## 0.1.1

### Patch Changes

- [#3026](https://github.com/belgattitude/httpx/pull/3026) [`0ddbbc4`](https://github.com/belgattitude/httpx/commit/0ddbbc455120978b4bf485648b8120b7bff4723b) Thanks [@belgattitude](https://github.com/belgattitude)! - Faster hits and smaller bundles. The visited bit is only written when not already set (a typed array store costs about as much as the map lookup), so `SieveCache.get()` is about 1.5x faster and `TimeSieveCache.get()` with `ttlResolution` about 1.35x. Evicting `set()` reuses the victim's slot directly (5 to 12% faster). The slot arrays now live in the cache classes as private fields: about 7% smaller (`SieveCache` 841 B, `TimeSieveCache` 1.14 kB, brotli). `ttlResolution` now takes `false` (the default, exact clock) or a positive number of ms: `0` is no longer accepted.

- [#3022](https://github.com/belgattitude/httpx/pull/3022) [`01ca2b5`](https://github.com/belgattitude/httpx/commit/01ca2b51448579872a1744cdf8bee10a79ea08a1) Thanks [@belgattitude](https://github.com/belgattitude)! - Index based `SieveCache` and `TimeSieveCache`: entries are stored in parallel arrays (typed arrays for the queue links, visited bit and expiry) addressed by a slot index instead of one linked node object per entry. About 34% (`SieveCache`) to 40% (`TimeSieveCache`) less memory per entry and 27 to 50% faster `set()` when the cache is evicting. The public API and behaviour are unchanged, except that `maxSize` must now fit in a signed 32-bit integer.

## 0.1.0

### Minor Changes

- [#3009](https://github.com/belgattitude/httpx/pull/3009) [`002ec59`](https://github.com/belgattitude/httpx/commit/002ec5998b993c50a636cb8c0fa383975b9405f1) Thanks [@belgattitude](https://github.com/belgattitude)! - New package `@httpx/sieve`: `SieveCache` and `TimeSieveCache` (with TTL), O(1) SIEVE eviction with an API compatible with `@httpx/lru`.
