# @httpx/xcache

## 0.25.1

### Patch Changes

- Updated dependencies [[`c72eecf`](https://github.com/belgattitude/httpx/commit/c72eecf7b56ebfbc5f8977bc5fa86404184edb2d)]:
  - @httpx/encode@0.7.0
  - @httpx/compress@0.8.2

## 0.25.0

### Minor Changes

- [#3111](https://github.com/belgattitude/httpx/pull/3111) [`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea) Thanks [@belgattitude](https://github.com/belgattitude)! - The ttl of `XMemCache` now relies on an independent monotonic clock (`performance.now()`), from `@httpx/lru`, when the runtime provides one. Runtimes without a usable `performance.now()` fall back to `Date.now()`, where system clock adjustments (ntp, manual changes) can expire entries early or keep them longer. Some runtimes, including deployed Cloudflare Workers, don't provide an independent performance clock.
  
  The new `lru.clockCacheMs` option (1 to 10) reuses the time for a few milliseconds, for faster reads. It's `false` by default: `get()`, `has()` and `peek()` check expiry on every call; `get()` and `has()` remove expired entries, but `peek()` only returns `undefined`. With clock caching enabled, expiry checks can use a stale time until the timer refreshes it. Iteration can still yield expired entries until a lookup evicts them. `getConfig()` returns the option when set.
  
  **Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`. If `lru.clockCacheMs` is enabled, fake `setTimeout` as well so advancing timers clears the cached clock.
  
  Hono weak ETags now use per-entry revisions rather than the wall-clock creation timestamp, so a clock rollback can't make a replacement entry reuse an earlier validator.

### Patch Changes

- Updated dependencies [[`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea), [`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea)]:
  - @httpx/lru@0.22.0

## 0.24.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 56.3 kB | 35.5 kB | -37%   |
  | Download         | 86.9 kB | 80.6 kB | -7%    |
  
  The code is the same, and the size of your bundles doesn't change.
- Updated dependencies [[`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7), [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7), [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7), [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7)]:
  - @httpx/compress@0.8.1
  - @httpx/encode@0.6.1
  - @httpx/lru@0.21.1
  - @httpx/stable-hash@0.8.1

## 0.24.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before | Now     |
  | ----------------- | ------ | ------- |
  | Node.js           | 22.0.0 | 22.15.0 |
  | Chrome            | 109    | 116     |
  | Edge              | 156    | 156     |
  | Firefox           | 153    | 121     |
  | Safari            | 26.6   | 17.6    |
  | Safari on iOS     | 18.5   | 16.6    |
  | JavaScript syntax | ES2023 | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  `toSorted()`, already used to order the tags, is now supported by every browser of `.browserslistrc`. Chrome 109 and 110 lacked it.
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -53 B over all the measured imports:
  
  | Import                            | Before | After  | Change |
  | --------------------------------- | ------ | ------ | ------ |
  | import { XMemCache } (ESM)        | 4772 B | 4762 B | -10 B  |
  | import { createHonoXCache } (ESM) | 8377 B | 8334 B | -43 B  |
  
  The other 3 measured imports keep their size.

### Patch Changes

- Updated dependencies [[`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19), [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19), [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19), [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19)]:
  - @httpx/compress@0.8.0
  - @httpx/encode@0.6.0
  - @httpx/lru@0.21.0
  - @httpx/stable-hash@0.8.0

## 0.23.0

### Minor Changes

- [#3075](https://github.com/belgattitude/httpx/pull/3075) [`e8286cf`](https://github.com/belgattitude/httpx/commit/e8286cf3c9b1f49722c99e78bbf670c19429ef10) Thanks [@belgattitude](https://github.com/belgattitude)! - New `retry` option, for `XMemCache`, `createCacheFn`, `createHonoXCache` and each call: the function is executed again when it fails because of a short outage. It's off by default.
  
  ```typescript
  const xMemCache = new XMemCache({
    lru: { maxSize: 50, defaultTTL: 60_000 },
    retry: {
      maxAttempts: 3,
      shouldRetry: (error) => error instanceof HttpServiceUnavailable,
    },
  });
  
  await xMemCache.runAsync({ key, fn, retry: { maxAttempts: 5 } });
  await xMemCache.runAsync({ key, fn, retry: false });
  ```
  
  The delay is random and its maximum doubles for each retry: 0-250ms, 0-500ms, then 0-1s by default (`baseDelayMs`, `maxDelayMs`). `shouldRetry` is required, as only you know if the function can safely run again.
  
  The attempts are shared between concurrent calls, and an aborted `signal` ends them. The number of retries is in `meta.retries` and in the `totals` of `getStats()`.
  
  Also, a call now rejects when its `signal` is aborted by the function itself before its first `await`. It was ignored.

### Patch Changes

- [#3072](https://github.com/belgattitude/httpx/pull/3072) [`02a084a`](https://github.com/belgattitude/httpx/commit/02a084aa7b2a11d137cb786efd45663e7e701bb8) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix different values having the same key. The most important one is `undefined` and the text `"[undefined]"`: when a cache key contains an optional query param, a request to `?category=[undefined]` could fill the entry of the page without filter, for everyone.
  
  These had the same key too, or the same hash:
  
  - `1n` and `"[1n]"`.
  - `NaN`, `Infinity`, `-Infinity`, an invalid `Date` and `null`.
  - An object with a `__proto__` key, i.e. from `JSON.parse`, and the same one without it.
  - `[undefined, true]` and `[true, undefined]`.
  
  Arrays of 3 bigints or more are now sorted, as documented.
  
  **The keys and hashes of these values change**: `NaN`, `Infinity`, invalid dates, strings starting with a `[`, objects with a `__proto__` key, arrays of bigints and some arrays containing `undefined`. If you persist them, i.e. in redis, these entries will be computed again. The others are the same.
- Updated dependencies [[`7856762`](https://github.com/belgattitude/httpx/commit/785676205d1136054279c310be8057d6da26b0ee), [`02a084a`](https://github.com/belgattitude/httpx/commit/02a084aa7b2a11d137cb786efd45663e7e701bb8)]:
  - @httpx/lru@0.20.0
  - @httpx/stable-hash@0.7.0

## 0.22.1

### Patch Changes

- [#3056](https://github.com/belgattitude/httpx/pull/3056) [`4ac0e17`](https://github.com/belgattitude/httpx/commit/4ac0e17e2338ed8e80fd2185a93075c4ec7ba078) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Require devalue 5.9.3 or later within 5.x (was 5.4.2), or 6.x. Previous 5.x versions have known vulnerabilities when parsing or serializing untrusted data: [CVE-2026-22774](https://github.com/advisories?query=CVE-2026-22774), [CVE-2026-22775](https://github.com/advisories?query=CVE-2026-22775), [CVE-2026-30226](https://github.com/advisories?query=CVE-2026-30226), [CVE-2026-42570](https://github.com/advisories?query=CVE-2026-42570) and [CVE-2026-92708](https://github.com/advisories?query=CVE-2026-92708).
  
  This only concerns `@httpx/xcache/devalue`: devalue is an optional peer dependency.

- [#3061](https://github.com/belgattitude/httpx/pull/3061) [`37b65b8`](https://github.com/belgattitude/httpx/commit/37b65b833ef15ae075ef0316896f691cc368c268) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix entries that never expire when their `ttl` is `NaN`, i.e. computed from a missing environment variable. `maxTTL` didn't cap them either.
  
  - `TimeLruCache`: `set()` and `getOrSet()` now throw a `TypeError` when the `ttl` isn't a number, and leave the cache unchanged.
  - `XMemCache`: `runAsync()` and `runAsyncEntry()` reject with the same error when they have to store an entry.

- [#3062](https://github.com/belgattitude/httpx/pull/3062) [`0791cb9`](https://github.com/belgattitude/httpx/commit/0791cb9874dab156a40c295f1b245d46f542db8b) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix the `Vary` header of the middlewares being lost in `createHonoXCache()` responses. With a middleware setting `Vary: Cookie`, the response only had `Vary: Accept-Encoding` (or only `Vary: Cookie`, depending on how it was set): a CDN or a proxy could serve the response of a user to another one.
  
  The `Vary` of the middlewares, of the `headers` option and `Accept-Encoding` are now merged, without duplicates. `Vary: *` is preserved.
- Updated dependencies [[`aef6c84`](https://github.com/belgattitude/httpx/commit/aef6c8476a7193fc01be0cfe3830331b89fb02bc), [`37b65b8`](https://github.com/belgattitude/httpx/commit/37b65b833ef15ae075ef0316896f691cc368c268)]:
  - @httpx/compress@0.7.0
  - @httpx/lru@0.19.1

## 0.22.0

### Minor Changes

- [#3029](https://github.com/belgattitude/httpx/pull/3029) [`a4121fd`](https://github.com/belgattitude/httpx/commit/a4121fd10397136c685d55affedebb5d5f02acf5) Thanks [@belgattitude](https://github.com/belgattitude)! - Typed cache tags: `defineCacheTags()` defines the tags in one place (`tags.users`, `tags.user(1)`), and `XMemCache<InferCacheTag<typeof tags>>` only accepts those tags in `runAsync()`, `runAsyncEntry()` and `invalidateTags()`. The tags returned by `getTags()`, `getStats()`, `getEntryInfo()`, `entries()` and `meta.tags` are typed as well. Also supported by `createCacheFn()` and `createHonoXCache()` (inferred from an existing `cache`). Types only for existing code: any string is accepted by default.

### Patch Changes

- [#3029](https://github.com/belgattitude/httpx/pull/3029) [`a4121fd`](https://github.com/belgattitude/httpx/commit/a4121fd10397136c685d55affedebb5d5f02acf5) Thanks [@belgattitude](https://github.com/belgattitude)! - Export the `SupportedCacheValues` type, to fix the TS2883 error ("The inferred type of ... cannot be named") in projects generating declarations and exporting the result of `createCacheFn()`, or a destructured `runAsync`.

## 0.21.1

### Patch Changes

- Updated dependencies [[`d1dd718`](https://github.com/belgattitude/httpx/commit/d1dd718abd92cf01acf44677c68e1258adef8d12)]:
  - @httpx/encode@0.5.0
  - @httpx/compress@0.6.1

## 0.21.0

### Minor Changes

- [#3012](https://github.com/belgattitude/httpx/pull/3012) [`a5569ca`](https://github.com/belgattitude/httpx/commit/a5569ca955ada6e583494e8a1092b9d1079f6e0e) Thanks [@belgattitude](https://github.com/belgattitude)! - Extend the optional `hono` peer dependency range to support v5 (`^4.0.0 || ^5.0.0`).

## 0.20.0

### Minor Changes

- [#3010](https://github.com/belgattitude/httpx/pull/3010) [`062e642`](https://github.com/belgattitude/httpx/commit/062e6426d00615687412f30b0c1c534dae1626f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Depends on the next `@httpx/lru` minor, the typed arrays based `TimeLruCache` (about 45% less memory per cached entry on Node, and faster `get` and `set`). No API change. The `@httpx/lru` range moves to the new minor, which is not satisfied by the previous 0.x one.
  
  Bundle size grew slightly: `XMemCache` about 4.57 kB and `createHonoXCache` about 7.96 kB (minified and brotlied).

### Patch Changes

- Updated dependencies [[`062e642`](https://github.com/belgattitude/httpx/commit/062e6426d00615687412f30b0c1c534dae1626f7)]:
  - @httpx/lru@0.19.0

## 0.19.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts
- Updated dependencies [[`98a671c`](https://github.com/belgattitude/httpx/commit/98a671ca2410a5886afd8479a9aab0abbf8555c5), [`7aec830`](https://github.com/belgattitude/httpx/commit/7aec830fec85fc4fbb14d092f42bca427b816364), [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142)]:
  - @httpx/compress@0.6.0
  - @httpx/encode@0.4.2
  - @httpx/lru@0.18.2
  - @httpx/stable-hash@0.6.2

## 0.19.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change
- Updated dependencies [[`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751)]:
  - @httpx/compress@0.5.1
  - @httpx/encode@0.4.1
  - @httpx/lru@0.18.1
  - @httpx/stable-hash@0.6.1

## 0.19.0

### Minor Changes

- [#2958](https://github.com/belgattitude/httpx/pull/2958) [`9251f37`](https://github.com/belgattitude/httpx/commit/9251f379a97be7c518e0fb3392a800a4d5cb4484) Thanks [@belgattitude](https://github.com/belgattitude)! - Minimum cbor-x to 1.6.9 and supersjon to 2.2.6

## 0.18.1

### Patch Changes

- Updated dependencies [[`1dec031`](https://github.com/belgattitude/httpx/commit/1dec031acaaf805c46dfc9f7eb9c3861207bc699)]:
  - @httpx/stable-hash@0.6.0

## 0.18.0

### Minor Changes

- [#2902](https://github.com/belgattitude/httpx/pull/2902) [`299eff1`](https://github.com/belgattitude/httpx/commit/299eff171833d5e7cc2caa2f1bd88e3251eb875d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add the `lru.maxTTL` option to cap the time to live of all the entries (`defaultTTL` and `runAsync({ ttl })`), ie: a very short cache in development while still creating the entries (serializer, compressor). Returned by `getConfig()`.

### Patch Changes

- Updated dependencies [[`299eff1`](https://github.com/belgattitude/httpx/commit/299eff171833d5e7cc2caa2f1bd88e3251eb875d), [`0d7f260`](https://github.com/belgattitude/httpx/commit/0d7f2604474774f76cb4d175c21f326365497b2c)]:
  - @httpx/lru@0.18.0

## 0.17.0

### Minor Changes

- [#2900](https://github.com/belgattitude/httpx/pull/2900) [`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `XMemCache.expiredEntries()` to iterate over the expired entries not removed yet.
  
  Breaking: `XMemCache` is no longer iterable, use `entries()` instead of `for (const [key, entry] of xMemCache)` or `[...xMemCache]`.

- [#2900](https://github.com/belgattitude/httpx/pull/2900) [`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `expiresAt` (epoch milliseconds) to the entry info (`getEntryInfo()`, `getStats().entries`, where `expiresIn` and `expiresAt` are now always set) and `XMemCache.expiresAt(generatedKey)`, which also returns the expiry time of expired entries not removed yet (see `expiredEntries()`).

### Patch Changes

- [#2900](https://github.com/belgattitude/httpx/pull/2900) [`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `TimeLruCache.expiresAt()` to get the expiry time of an entry (epoch milliseconds), also for expired entries not evicted yet.
  
  `TimeLruCache.expiresIn()` is deprecated, use `expiresAt()` instead (see UPGRADE.md). XMemCache now uses `expiresAt()` internally.

- [#2900](https://github.com/belgattitude/httpx/pull/2900) [`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd) Thanks [@belgattitude](https://github.com/belgattitude)! - `getStats()`, `getEntryInfo()` and `getConfig()` omit undefined values reported by custom compressors (meta and config), so they're always JSON serializable.
- Updated dependencies [[`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd)]:
  - @httpx/lru@0.17.0

## 0.16.0

### Minor Changes

- [#2898](https://github.com/belgattitude/httpx/pull/2898) [`92aa8c6`](https://github.com/belgattitude/httpx/commit/92aa8c62823cfd94b2bc9e1d1a7d6cce4f7e2afe) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `XMemCache.delete()` to remove one or several entries by generated key (ie: `meta.generatedKey`).

## 0.15.0

### Minor Changes

- [#2895](https://github.com/belgattitude/httpx/pull/2895) [`66facf4`](https://github.com/belgattitude/httpx/commit/66facf479d8515b9ea32a2727c9829a580870e0e) Thanks [@belgattitude](https://github.com/belgattitude)! - Add tags support (`runAsync({ tags })` and `invalidateTags()`), the lru is now created by XMemCache.
  
  **Breaking:** the `lru` option takes the lru options instead of an instance (same for `createHonoXCache`). The lru can't be shared anymore (use namespaces instead):
  
  ```diff
  - import { XMemCache, TimeLruCache } from "@httpx/xcache";
  + import { XMemCache } from "@httpx/xcache";
  
    const xMemCache = new XMemCache({
  -   lru: new TimeLruCache({ maxSize: 500, defaultTTL: 60_000 }),
  +   lru: { maxSize: 500, defaultTTL: 60_000 },
    });
  ```
  
  Also removed: the `TimeLruCache` re-export (import it from `@httpx/lru`), and the optional `isCompatible` method of `ICacheCompressor` (no longer used by XMemCache, `CacheCompress.isCompatible` is kept). `timings` and `usage` are now always set in `meta.timings` and in the `getEntryInfo()` / `getStats()` entries.
  
  Tags:
  
  ```typescript
  await xMemCache.runAsync({
    key: ["/api/user", { id: 1 }],
    fn: () => fetchUser(1),
    tags: ["users", "user:1"], // or (user) => [`org:${user.orgId}`]
  });
  
  xMemCache.invalidateTags("user:1"); // returns the number of removed entries
  ```
  
  - Invalidated entries are removed immediately, and functions executing while one of their tags is invalidated don't store their (possibly stale) result.
  - Tags are returned in `meta.tags`, `getEntryInfo()` and `getStats()` entries, `getStats().totals.invalidated` counts the removed entries.
  - New `size` getter, `entries()` iterator, also iterable with `for...of` (replaces iterating over the lru), `getTags()` and the `onEviction` lru option.
  - Fix: a result is no longer stored over an entry created by an execution started after it (ie: a slow execution completing after a `forceRevalidate` one).

## 0.14.0

### Minor Changes

- [#2882](https://github.com/belgattitude/httpx/pull/2882) [`93db209`](https://github.com/belgattitude/httpx/commit/93db209ae548733bd30fefdd027824cf1282ddfe) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `compressionSavings` and `totals.peakSize` to `XMemCache.getStats()`.
  
  - `compressionSavings`: size saved by compression for the current entries (`originalSize - compressedSize`).
  - `totals.peakSize`: highest measured size of the entries (`compressedSize + nativeOriginalSize`) encountered since the instance creation (or `resetStats()`). It's sampled when calling `getStats()`, `clear()` and `clearExpired()`.
  
  Both are estimates based on lengths (string chars or bytes, as for the compression `ratio`).
  
  ```typescript
  const { compressionSavings, totals } = xMemCache.getStats();
  console.log(compressionSavings, totals.peakSize);
  ```

## 0.13.0

### Minor Changes

- [#2872](https://github.com/belgattitude/httpx/pull/2872) [`88e60da`](https://github.com/belgattitude/httpx/commit/88e60dae8f439c8c14cd5b45a0a35be2b5742c24) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `XMemCache.clearExpired()`, `XMemCache.getConfig()` and report the original size of native entries in the statistics.
  
  `clearExpired()` removes the expired entries from the lru (they're otherwise only removed when accessed or evicted) and returns the number of removed entries. Values not created by `XMemCache` (shared lru) are kept.
  
  ```typescript
  setInterval(() => xMemCache.clearExpired(), 60_000).unref();
  ```
  
  `getConfig()` returns the configuration of the instance: namespace, default ttl and maxSize (from the lru), enabled toggles and the compressor configuration (id, algorithm, encoding, serializer, binarySerializer, jsonDetection, thresholds). `CacheCompress` exposes it through the new optional `ICacheCompressor.getConfig()` method.
  
  ```typescript
  const { ttl, compressor } = xMemCache.getConfig();
  // compressor: { id: "cache-compress:superjson", algorithm: "gzip", encoding: "binary", serializer: "superjson", ... }
  ```
  
  The original size is now reported whenever it was computed:
  
  - `CacheCompress.compress()` returns the serialized length in the skipped meta (`meta.originalSize`) when compression was skipped after serialization (ie: `minimum_byte_saving_not_met`).
  - `getEntryInfo()` and `getStats().entries` include `originalSize` for compressed entries, and for native entries when known (compression skipped after serialization, strings and `Uint8Array`).
  - `getStats()` includes `nativeOriginalSize`, the total original size of the native entries having one.

### Patch Changes

- Updated dependencies [[`88e60da`](https://github.com/belgattitude/httpx/commit/88e60dae8f439c8c14cd5b45a0a35be2b5742c24)]:
  - @httpx/lru@0.16.1

## 0.12.0

### Minor Changes

- [#2868](https://github.com/belgattitude/httpx/pull/2868) [`7a456f9`](https://github.com/belgattitude/httpx/commit/7a456f98b560ca2ec27663392abdeb8daa4847bd) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `CborxSerializer`, a binary serializer based on [cbor-x](https://github.com/kriszyp/cbor-x) (optional peer dependency).
  
  ```typescript
  import { CacheCompress } from "@httpx/xcache";
  import { CborxSerializer } from "@httpx/xcache/cbor-x";
  
  const compressor = new CacheCompress({
    serializer: new CborxSerializer(),
    algorithm: "gzip",
  });
  ```
  
  It supports extended types (Date, BigInt, Map, Set, undefined, NaN, typed arrays, shared and cyclic references) and is the fastest and smallest serializer with them. Defaults: `useRecords: true` (only readable by cbor-x) and `structuredClone: true`, other cbor-x options can be passed to the constructor.
  
  - New `ICacheBinarySerializer` interface (`binary: true`, `serialize` returns a `Uint8Array`), supported by `CacheCompress` (not as the `createHonoXCache` response serializer).
  - `ICacheSerializer` gets an optional `binary?: false` discriminant.

- [#2870](https://github.com/belgattitude/httpx/pull/2870) [`73bc155`](https://github.com/belgattitude/httpx/commit/73bc155442d24cb61ef99c6545181314b5d683dc) Thanks [@belgattitude](https://github.com/belgattitude)! - The namespace of the cache key is available in the `runAsync` meta (`meta.namespace`), the `runAsyncEntry` result (`namespace`, and `entry.namespace`) and the entry info returned by `getEntryInfo` and `getStats` (`namespace`).
  
  ```typescript
  const cache = new XMemCache({ lru, namespace: "shop" });
  const { meta } = await cache.runAsync({ key: ["/api/products"], fn });
  // meta.namespace: "shop"
  // meta.generatedKey: '{"key":["/api/products"],"ns":"shop"}'
  
  cache.getStats().entries; // [{ key: '{"key":["/api/products"],"ns":"shop"}', namespace: "shop", ... }]
  ```
  
  It's undefined for an empty namespace (not part of the generated key either), and for entries created by older versions in a shared lru. As `getStats()` lists the entries of every `XMemCache` instance sharing the lru, the namespace tells which instance created them.

- [#2868](https://github.com/belgattitude/httpx/pull/2868) [`7a456f9`](https://github.com/belgattitude/httpx/commit/7a456f98b560ca2ec27663392abdeb8daa4847bd) Thanks [@belgattitude](https://github.com/belgattitude)! - Breaking: serializers requiring an optional peer dependency moved to their own entry.
  
  The root entry imported `superjson` and `devalue`, so importing `@httpx/xcache` failed (ie: node, `ERR_MODULE_NOT_FOUND`) when one of these optional peer dependencies wasn't installed. The root entry now has no peer dependency import.
  
  ```typescript
  // Before
  import { SuperjsonSerializer, DevalueSerializer } from "@httpx/xcache";
  // After
  import { SuperjsonSerializer } from "@httpx/xcache/superjson";
  import { DevalueSerializer } from "@httpx/xcache/devalue";
  ```
  
  `JsonSerializer` and the interfaces (`ICacheSerializer`, `ICacheBinarySerializer`...) are still exported by `@httpx/xcache`.

- [#2868](https://github.com/belgattitude/httpx/pull/2868) [`7a456f9`](https://github.com/belgattitude/httpx/commit/7a456f98b560ca2ec27663392abdeb8daa4847bd) Thanks [@belgattitude](https://github.com/belgattitude)! - JSON detection with superjson: plain data is stored as JSON and read with `JSON.parse`.
  
  `CacheCompress` has a new `detectJson` option (default `true`): with `SuperjsonSerializer`, data without extended types is stored as plain JSON (`meta.content: "json"`) and read with `JSON.parse`. The detection has no extra cost (superjson only adds a meta when it encountered extended types). `DevalueSerializer` doesn't support it (its output is never plain JSON).
  
  - `ICacheSerializer` gets an optional `serializeWithJsonDetection`, implemented by `SuperjsonSerializer`.
  - `ICacheCompressor` gets an optional `supportsJsonDetection()`.
  - `createHonoXCache` sends plain JSON entries as-is (`Content-Encoding`) to json responses, ie: an `XMemCache` instance with a superjson compressor. The caches it creates don't detect JSON, the compressed bytes always match the response serializer.

- [#2864](https://github.com/belgattitude/httpx/pull/2864) [`a33908f`](https://github.com/belgattitude/httpx/commit/a33908fad68e10e19457323a0452892ce75833c6) Thanks [@belgattitude](https://github.com/belgattitude)! - Timings, usage and savings statistics, strings compressed without serializer.
  
  #### Timings
  
  The time spent creating cache entries (cache miss) is stored in `timings`, returned in the `runAsync` meta (on a cache hit: the timings of the execution that created the entry) and by `getStats()` / `getEntryInfo()`. On cache hits of compressed entries, `meta.readTimings` returns the time spent reading the entry for this call.
  
  ```typescript
  const { meta } = await xMemCache.runAsync({ key: ["/api/data"], fn });
  // meta.timings (milliseconds, max 2 decimals)
  // {
  //   fn: 152.37,      // time taken by the cached function
  //   serialize: 3.12, // absent when not serialized (no compressor, strings...)
  //   compress: 8.4,   // absent when compression wasn't attempted
  // }
  
  // compressed cache hits (deserialize is absent for strings)
  // meta.readTimings: { decompress: 1.05, deserialize: 2.3 }
  ```
  
  `CacheCompress.compress()` returns the serialization and compression times in `timings`, and `CacheCompress.decompress(data, timings?)` fills the provided object with the decompression and deserialization times (both optional for custom `ICacheCompressor`). `XMemCache.readEntry(entry, timings?)` accepts the same object.
  
  #### Usage and savings
  
  ```typescript
  const { entries, totals } = xMemCache.getStats();
  // entries[0].timings: { fn: 152.37, serialize: 3.12, compress: 8.4 }
  // entries[0].usage (since the entry creation, dropped when it expires)
  // { hits: 42, deduped: 3, avgReadTime: 1.12, savedTime: 6798.09 }
  
  // totals (since the instance creation, kept when entries expire or on clear)
  // { hits: 1250, misses: 80, deduped: 12, bypassed: 5, savedTime: 184320.12 }
  
  xMemCache.resetStats(); // reset the totals
  ```
  
  `savedTime` (milliseconds) is the function time of hits and deduped calls, minus the read time of hits (decompress + deserialize) and the time spent serializing / compressing on misses. It can be negative when caching a key costs more than it saves.
  
  #### Strings and numbers are never serialized
  
  `CacheCompress` never calls the serializer for strings and numbers: numbers are never compressed (trivial values), strings are compressed as-is (`meta.content: "string"`) and returned without deserialization. Compressed strings are smaller and faster to read (ie: no JSON quoting/escaping).
  
  Note for `createHonoXCache`: compressed string results (`content: "string"`) are decompressed and serialized for the response, the compressed bytes are only sent as-is (`Content-Encoding`) for data compressed with the response serializer.

## 0.11.0

### Minor Changes

- [#2861](https://github.com/belgattitude/httpx/pull/2861) [`5223157`](https://github.com/belgattitude/httpx/commit/52231572a445a470c6f947c84b02babf614e53cb) Thanks [@belgattitude](https://github.com/belgattitude)! - Add abort signal support to `runAsync` and `runAsyncEntry`.
  
  ```typescript
  const { data } = await xMemCache.runAsync({
    key: ["/api/products", { id }],
    // 👇 the function receives the signal
    fn: ({ signal }) =>
      fetch(`/api/products/${id}`, { signal }).then((r) => r.json()),
    signal: AbortSignal.timeout(5_000),
  });
  ```
  
  - The call rejects with the signal reason as soon as it's aborted (even if the function ignores the signal), already aborted signals reject immediately, cache hits included.
  - Results of aborted executions are never stored.
  - With dedupe, aborting a call only rejects that call: the shared execution is aborted when all the waiting calls are aborted, and an aborted execution is never joined.
  - Hono: pass `signal: c.req.raw.signal` to abort when the client disconnects, a `499` response is returned instead of throwing.

- [#2859](https://github.com/belgattitude/httpx/pull/2859) [`0153ce9`](https://github.com/belgattitude/httpx/commit/0153ce9402cf1b2fdf7ea51ee7506f5986c49ba6) Thanks [@belgattitude](https://github.com/belgattitude)! - Deduplicate concurrent calls (cache stampede protection), enabled by default.
  
  On a cache miss, concurrent calls having the same generated key now share the in-flight function execution: the function runs once and all the callers get its result (or its error, errors are still not cached).
  
  ```typescript
  const xMemCache = new XMemCache({
    lru: new TimeLruCache({ maxSize: 50, defaultTTL: 120_000 }),
    dedupe: true, // 👈 default, can be disabled globally
  });
  
  const [a, b] = await Promise.all([
    xMemCache.runAsync({ key: ["/api/data"], fn: () => fetchThings() }),
    xMemCache.runAsync({ key: ["/api/data"], fn: () => fetchThings() }),
  ]);
  // 👆 fetchThings is called once, b.meta.deduped === true
  
  // 👇 or per call
  await xMemCache.runAsync({ key: ["/api/data"], fn, dedupe: false });
  ```
  
  - `runAsync` returns `meta.deduped: true` and `runAsyncEntry` returns `deduped: boolean`.
  - Calls with `forceRevalidate: true` never wait for an in-flight execution, and bypassed calls (`enabled: false`) are never deduplicated.
  - Hono: `createHonoXCache` accepts the `dedupe` option (and `dedupe` param per call). With `debugHeaders`, deduplicated responses have a `X-XCache: DEDUPED` header. They share the entry of the original response (same `ETag`), and are sent compressed only when their own `Accept-Encoding` allows it.
  - Docs: browsers don't allow setting `Accept-Encoding` (forbidden header), requests created in a browser (ie: hono in a service worker, `app.request()` in browser tests) never get a `Content-Encoding` response.

## 0.10.0

### Minor Changes

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Performance improvements for `XMemCache` and `CacheCompress`.
  
  - Faster cache key generation (~40% faster), `runAsync` cache hits are ~25% faster. Generated keys are unchanged.
  - `CacheCompress` now stores the compressed data as a `Uint8Array` by default (new `encoding: "binary"` option), saving ~25% memory and the base64 encoding/decoding cost. Use `encoding: "base64"` or `"base64_urlsafe"` to keep the previous string output.
  
  **Breaking (types)**: `CacheCompressResult.data` on success is now `string | Uint8Array`.

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Raise `CacheCompress` defaults to avoid compressing small payloads, where the cpu cost outweighs the memory saving:
  
  - `minimumByteSaving`: 32 KB (was 16 KB), compression is skipped when it saves less than 32 KB.
  - `minimumStringLength`: 16K characters (was 1000). It's now also checked on the serialized data (not only on string data): payloads serializing to less than this are never compressed.
  
  Small payloads are skipped before compression (no gzip/deflate work) when the serialized data is shorter than `minimumStringLength`, or shorter than `minimumByteSaving` (the saving can't exceed it).
  
  To keep the previous behaviour:
  
  ```typescript
  new CacheCompress({
    serializer,
    algorithm: "gzip",
    minimumByteSaving: 16_384,
    minimumStringLength: 1000,
  });
  ```

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Store compression meta with compressed cache entries and prevent reading incompatible entries.
  
  - Compressed entries now record the `algorithm`, `encoding`, `serializer`, `originalSize`, `compressedSize` and `ratio` used to store them. They are returned by `XMemCache.runAsync()` in `meta.compression`.
  - On a cache hit, an existing compressed entry created with a different algorithm, encoding or serializer is treated as a cache miss (function executed again, entry replaced) instead of being decoded with the wrong settings.
  - New optional `ICacheCompressor.isCompatible(meta)` method, implemented by `CacheCompress`. `CacheCompress.decompress()` throws a `TypeError` for incompatible data.
  - New exported types: `CacheCompressAlgorithm`, `CacheCompressEncoding`, `CacheCompressResult`, `CacheCompressSuccessMeta`.
  
  **Breaking (types)**: `CacheCompressSuccessMeta` now requires `algorithm`, `encoding` and `serializer` (only relevant for custom `ICacheCompressor` implementations).

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add global and per call `enabled` / `compressionEnabled` options to `XMemCache` and `createHonoXCache`.
  
  ```typescript
  const xMemCache = new XMemCache({
    lru,
    compressor,
    // Global
    enabled: process.env.XCACHE_ENABLED !== "false",
    compressionEnabled: process.env.NODE_ENV === "production",
  });
  
  const { data, meta } = await xMemCache.runAsync({
    key: ["/api/data", params],
    fn: () => fetchThings(params),
    // Per call, overrides the global options
    enabled: !params.preview,
    compressionEnabled: false,
  });
  ```
  
  - `enabled: false`: the function is always executed and the cache is neither read nor written. `runAsync` returns `meta.bypassed: true`, `runAsyncEntry` returns `bypassed`, the hono helper sends `X-XCache: BYPASS` (debug headers) and no `ETag`.
  - `compressionEnabled: false`: entries are stored as-is (reported with `skippedReason: "compression_disabled"` in stats). Cache keys are unchanged and existing compressed entries can still be read.
  - New readonly `XMemCache.enabled` and `XMemCache.compressionEnabled` getters.

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add a `cacheControl` option to the hono helper (global or per call). No `Cache-Control` header is sent by default.
  
  ```typescript
  const xcache = createHonoXCache({
    lru,
    // max-age = remaining ttl of the server cache entry
    cacheControl: { maxAge: "ttl", scope: "private", staleWhileRevalidate: 30 },
  });
  
  app.get("/api/products/:id", (c) =>
    xcache.json(c, {
      key: ["/api/products", { id: c.req.param("id") }],
      fn: () => fetchProduct(c.req.param("id")),
      cacheControl: "public, max-age=60", // per call override
    })
  );
  ```
  
  - `false` (default): no header, `string`: sent as-is, `{ maxAge: number | "ttl", scope?: "private" | "public", staleWhileRevalidate?: number }`: built header, `scope` defaults to `private`.
  - A `Cache-Control` provided in `headers` takes precedence. Nothing is sent when the cache is bypassed, `304` responses keep the header.
  - `XMemCache.runAsyncEntry()` now also returns `expiresIn`, the remaining time to live of the entry.
  - New exported types: `HonoXCacheControl`, `HonoXCacheControlOptions`.
  
  Documented error handling: errors thrown by `fn` are not cached (retried on the next call) and an existing entry is kept when a revalidation fails.

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - `createHonoXCache` accepts an existing `XMemCache` instance, and hono cache keys now include their origin.
  
  ```typescript
  const xcache = createHonoXCache({ cache: xMemCache });
  ```
  
  - With an instance, its lru, namespace, compressor and enabled options are used. Compressed entries created with the same serializer are sent as-is (base64 entries are decoded first), entries compressed with another serializer are re-serialized with the helper serializer.
  - Keys created by the hono helper include an `"origin":"hono"` part, so routes and `runAsync()` calls with the same key on the same instance don't share entries. Keys created by `runAsync()` are unchanged.
  - New `origin` param on `runAsync()`, `runAsyncEntry()` and `getEntryInfo()`, new `XMemCache.readEntry(entry)` to get the data of an entry returned by `runAsyncEntry()`, new `HonoXCache.getEntryInfo()`.
  - New exports: `honoXCacheOrigin`, `HonoXCacheLruOptions`, `HonoXCacheInstanceOptions` types.

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add a hono helper, exported from `@httpx/xcache/hono` (`hono` is an optional peer dependency).
  
  ```typescript
  import { TimeLruCache } from "@httpx/xcache";
  import { createHonoXCache } from "@httpx/xcache/hono";
  import { Hono } from "hono";
  
  const xcache = createHonoXCache({
    lru: new TimeLruCache({ maxSize: 500, defaultTTL: 60_000 }),
  });
  
  const app = new Hono();
  
  app.get("/api/products/:id", (c) =>
    xcache.json(c, {
      key: ["/api/products", { id: c.req.param("id") }],
      fn: () => fetchProduct(c.req.param("id")),
    })
  );
  ```
  
  - Compressed entries are sent as-is (`Content-Encoding: gzip|deflate`) when the client accepts the algorithm, without decompression nor serialization. Otherwise they are decompressed.
  - Weak `ETag` with `304 Not Modified` support (`If-None-Match`), `Vary: Accept-Encoding`, optional `X-XCache: HIT|MISS` debug header.
  - Works with any serializer (`contentType` option), compression can be disabled.
  
  Also new in the core:
  
  - `XMemCache.runAsyncEntry()` returns the stored entry as-is (compressed data is not decompressed).
  - Cache entries record their creation time (`createdAt`), also returned by `getStats()` and `getEntryInfo()`.
  - New exported types: `XMemCacheRunAsyncParams`, `XMemCacheRunAsyncEntryResult`.

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `XMemCache.getStats()` and `XMemCache.getEntryInfo()`.
  
  ```typescript
  const {
    items,
    nativeItems,
    compressedItems,
    compressedSize,
    originalSize,
    entries,
  } = xMemCache.getStats();
  
  const info = xMemCache.getEntryInfo({ key: ["/api/data", params] });
  // { key, format: "compressed", size, compression: { algorithm, encoding, serializer, originalSize, compressedSize, ratio } }
  ```
  
  - Each entry exposes its generated key, its format (`native` or `compressed`), its size and compression meta when compressed, or the reason compression was skipped, and its remaining time to live (`expiresIn`, from the new `TimeLruCache.expiresIn()`).
  - Expired entries are ignored, the lru order is not affected.
  - Values stored by `XMemCache` are now branded: when the lru is shared with other code, values not created by `XMemCache` (even if they look alike) are ignored by the stats and treated as a cache miss by `runAsync()`. The `isXMemCacheEntry()` typeguard is exported.
  - New exported types: `XMemCacheStats`, `XMemCacheEntryInfo`, `XMemCacheEntry`.

### Patch Changes

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Faster `runAsync()` / `runAsyncEntry()` cache hits (~+25%): the hit is resolved without awaiting an intermediate async function, and the result meta is built without object spreads.

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Hono helper fixes (from review):
  
  - `Vary: Accept-Encoding` is now merged with a caller-provided `Vary` header (any casing) instead of overwriting it, ie: `Vary: Cookie` becomes `Vary: Cookie, Accept-Encoding`.
  - A replacement cache entry (ie: `forceRevalidate`) always gets a more recent `createdAt` than the entry it replaces, so the ETag changes even when revalidated within the same millisecond (no stale `304`).

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Document how to choose a serializer in the README.
  
  - A serializer is only needed when compression is enabled, without a compressor values are stored as-is.
  - Memory gains per serializer (json, superjson, superjson+dedupe, devalue) versus uncompressed live objects: from -86% to -96% on the benchmarked datasets.
  - Performance and size comparison table with recommendations, advantages and drawbacks of each serializer, and how to enable superjson `dedupe` with a custom serializer.
  - Benchmarks updated for Node 26.12.0 and Bun 1.4.3.
- Updated dependencies [[`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a)]:
  - @httpx/lru@0.16.0

## 0.9.0

### Minor Changes

- [#2836](https://github.com/belgattitude/httpx/pull/2836) [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae) Thanks [@belgattitude](https://github.com/belgattitude)! - ESM only (drop CJS) and require node >= 22.
  
  Remove official support for the Vercel edge-runtime. It is still expected to work, but compatibility is not enforced on CI anymore (`test-unit-edge` removed).
  
  Faster cache hits with compression, thanks to the faster base64 decoding of `@httpx/compress`:
  
  | Runtime    | json + deflate | superjson + deflate | devalue + deflate |
  | ---------- | -------------: | ------------------: | ----------------: |
  | Node 24.21 |           1.9x |                2.0x |              2.2x |
  | Node 26.10 |           2.2x |                2.1x |              2.1x |
  | Bun 1.4.3  |           1.1x |                1.4x |              1.4x |
  
  > `XMemCache.runAsync()` cache hits on a 46.7 MB payload (see `bench/x-mem-cache.bench.ts`).

### Patch Changes

- Updated dependencies [[`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae)]:
  - @httpx/compress@0.5.0

## 0.8.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23
- Updated dependencies [[`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007), [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007)]:
  - @httpx/compress@0.4.1
  - @httpx/lru@0.15.1
  - @httpx/stable-hash@0.5.1

## 0.8.0

### Minor Changes

- [#2821](https://github.com/belgattitude/httpx/pull/2821) [`c637df8`](https://github.com/belgattitude/httpx/commit/c637df8bc04f18f22077120eba9d88a3177331f0) Thanks [@belgattitude](https://github.com/belgattitude)! - Support devalue v6

## 0.7.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

- Updated dependencies [[`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7), [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7), [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7)]:
  - @httpx/stable-hash@0.5.0
  - @httpx/compress@0.4.0
  - @httpx/lru@0.15.0

## 0.6.1

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

- Updated dependencies [[`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458), [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458)]:
  - @httpx/stable-hash@0.4.2
  - @httpx/compress@0.3.14
  - @httpx/lru@0.14.1

## 0.6.0

### Minor Changes

- [#2773](https://github.com/belgattitude/httpx/pull/2773) [`4536b07`](https://github.com/belgattitude/httpx/commit/4536b07f768df9b391af9872e2a7ef17e7031474) Thanks [@belgattitude](https://github.com/belgattitude)! - Support forceRevalidate in runAsync

### Patch Changes

- Updated dependencies [[`4536b07`](https://github.com/belgattitude/httpx/commit/4536b07f768df9b391af9872e2a7ef17e7031474)]:
  - @httpx/lru@0.14.0

## 0.5.2

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

- Updated dependencies [[`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac), [`bf7d1ae`](https://github.com/belgattitude/httpx/commit/bf7d1ae5a8038d0207f7cb390e799f1c07ebf8ef)]:
  - @httpx/stable-hash@0.4.1
  - @httpx/compress@0.3.13
  - @httpx/lru@0.13.4

## 0.5.1

### Patch Changes

- Updated dependencies [[`f73db14`](https://github.com/belgattitude/httpx/commit/f73db1403560cbc26a07afd1bc9dd4134ab994eb)]:
  - @httpx/stable-hash@0.4.0

## 0.5.0

### Minor Changes

- [#2675](https://github.com/belgattitude/httpx/pull/2675) [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5) Thanks [@belgattitude](https://github.com/belgattitude)! - Build with tsdown - update benchmarks

### Patch Changes

- Updated dependencies [[`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5), [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5), [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5)]:
  - @httpx/compress@0.3.12
  - @httpx/lru@0.13.2

## 0.4.12

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

- Updated dependencies [[`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48)]:
  - @httpx/stable-hash@0.3.8
  - @httpx/compress@0.3.11
  - @httpx/lru@0.13.1

## 0.4.11

### Patch Changes

- [#2659](https://github.com/belgattitude/httpx/pull/2659) [`b05d4f6`](https://github.com/belgattitude/httpx/commit/b05d4f60f06da0a33235345dd932ed9cd6467b48) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix jsdoc and improve readme

## 0.4.10

### Patch Changes

- Updated dependencies [[`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748)]:
  - @httpx/lru@0.13.0

## 0.4.9

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b)]:
  - @httpx/stable-hash@0.3.7
  - @httpx/compress@0.3.10
  - @httpx/lru@0.12.4

## 0.4.8

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75)]:
  - @httpx/stable-hash@0.3.6
  - @httpx/compress@0.3.9
  - @httpx/lru@0.12.3

## 0.4.7

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

- Updated dependencies [[`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee)]:
  - @httpx/stable-hash@0.3.5
  - @httpx/compress@0.3.8
  - @httpx/lru@0.12.2

## 0.4.6

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

- Updated dependencies [[`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c)]:
  - @httpx/stable-hash@0.3.4
  - @httpx/compress@0.3.7
  - @httpx/lru@0.12.1

## 0.4.5

### Patch Changes

- [#2632](https://github.com/belgattitude/httpx/pull/2632) [`087482a`](https://github.com/belgattitude/httpx/commit/087482a0c7d29441d40e1c044717299ccb8a0653) Thanks [@belgattitude](https://github.com/belgattitude)! - Update minimum peer-deps for devalue and superjson to latest. They bring fixes and some
  speedup.

  ```json
  {
    "peerDependencies": {
      "devalue": "^5.4.2",
      "superjson": "^2.2.5"
    },
    "peerDependenciesMeta": {
      "devalue": {
        "optional": true
      },
      "superjson": {
        "optional": true
      }
    }
  }
  ```

## 0.4.4

### Patch Changes

- Updated dependencies [[`6c2486e`](https://github.com/belgattitude/httpx/commit/6c2486e082cdeacee0969a359213570aef512a04)]:
  - @httpx/lru@0.12.0

## 0.4.3

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

- Updated dependencies [[`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db)]:
  - @httpx/stable-hash@0.3.3
  - @httpx/compress@0.3.6
  - @httpx/lru@0.11.5

## 0.4.2

### Patch Changes

- [#2482](https://github.com/belgattitude/httpx/pull/2482) [`e4eae87`](https://github.com/belgattitude/httpx/commit/e4eae87f118ea6f0fbd46611e4dd2697b8adf9a1) Thanks [@belgattitude](https://github.com/belgattitude)! - Base64 perf improvements by using "uint8array-extras:^1.5.0"

  See: https://github.com/sindresorhus/uint8array-extras/releases/tag/v1.5.0

- Updated dependencies [[`e4eae87`](https://github.com/belgattitude/httpx/commit/e4eae87f118ea6f0fbd46611e4dd2697b8adf9a1)]:
  - @httpx/compress@0.3.5

## 0.4.1

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

- Updated dependencies [[`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22)]:
  - @httpx/stable-hash@0.3.2
  - @httpx/compress@0.3.4
  - @httpx/lru@0.11.4

## 0.4.0

### Minor Changes

- [#2432](https://github.com/belgattitude/httpx/pull/2432) [`27c391a`](https://github.com/belgattitude/httpx/commit/27c391abcd562888a7b615f342353fa02a0f0383) Thanks [@belgattitude](https://github.com/belgattitude)! - Add compression utilities

### Patch Changes

- [#2434](https://github.com/belgattitude/httpx/pull/2434) [`eb09668`](https://github.com/belgattitude/httpx/commit/eb0966865e27885ade11d46bb533be3223eb4176) Thanks [@belgattitude](https://github.com/belgattitude)! - Cache compression: add support deflate (slightly faster than gzip).

- Updated dependencies [[`eb09668`](https://github.com/belgattitude/httpx/commit/eb0966865e27885ade11d46bb533be3223eb4176)]:
  - @httpx/compress@0.3.2

## 0.3.0

### Minor Changes

- [#2426](https://github.com/belgattitude/httpx/pull/2426) [`714b5d1`](https://github.com/belgattitude/httpx/commit/714b5d11e09990d8e4e8eb4e5018969d7a662b1a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rework internal and improve cache key handling.

## 0.2.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

- Updated dependencies [[`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2)]:
  - @httpx/stable-hash@0.3.1
  - @httpx/compress@0.3.1
  - @httpx/lru@0.11.3

## 0.2.0

### Minor Changes

- [#2413](https://github.com/belgattitude/httpx/pull/2413) [`15c8850`](https://github.com/belgattitude/httpx/commit/15c88502d03ee5c49d4debe8d374e76c4cf414ce) Thanks [@belgattitude](https://github.com/belgattitude)! - Add initial alpha support for XMemCache

### Patch Changes

- Updated dependencies [[`15c8850`](https://github.com/belgattitude/httpx/commit/15c88502d03ee5c49d4debe8d374e76c4cf414ce)]:
  - @httpx/lru@0.11.2

## 0.1.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

### Patch Changes

- Updated dependencies [[`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b)]:
  - @httpx/stable-hash@0.3.0
  - @httpx/compress@0.3.0
  - @httpx/lru@0.11.0

## 0.0.11

### Patch Changes

- Updated dependencies [[`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028)]:
  - @httpx/stable-hash@0.2.3
  - @httpx/compress@0.2.4
  - @httpx/lru@0.10.1

## 0.0.10

### Patch Changes

- Updated dependencies [[`31dd527`](https://github.com/belgattitude/httpx/commit/31dd527a6139a555951278060c3c8c38fffbc157)]:
  - @httpx/lru@0.10.0

## 0.0.9

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

- Updated dependencies [[`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a)]:
  - @httpx/stable-hash@0.2.2
  - @httpx/compress@0.2.3

## 0.0.8

### Patch Changes

- Updated dependencies [[`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4)]:
  - @httpx/stable-hash@0.2.1
  - @httpx/compress@0.2.2
  - @httpx/lru@0.9.2

## 0.0.7

### Patch Changes

- Updated dependencies [[`7169124`](https://github.com/belgattitude/httpx/commit/71691247feb901db5912353de54d23bd3362d0e9), [`7169124`](https://github.com/belgattitude/httpx/commit/71691247feb901db5912353de54d23bd3362d0e9)]:
  - @httpx/lru@0.9.1

## 0.0.6

### Patch Changes

- Updated dependencies [[`e4d256d`](https://github.com/belgattitude/httpx/commit/e4d256d5511c007cba6c12bdb153ed5c52f151d1)]:
  - @httpx/compress@0.2.1

## 0.0.5

### Patch Changes

- Updated dependencies [[`e774441`](https://github.com/belgattitude/httpx/commit/e77444125a62954a779aca6b9797a4ecf56e716f)]:
  - @httpx/compress@0.2.0

## 0.0.4

### Patch Changes

- Updated dependencies [[`58ea168`](https://github.com/belgattitude/httpx/commit/58ea168357ac6cd80ba07fbf4b6afee85a7e8052), [`58ea168`](https://github.com/belgattitude/httpx/commit/58ea168357ac6cd80ba07fbf4b6afee85a7e8052), [`58ea168`](https://github.com/belgattitude/httpx/commit/58ea168357ac6cd80ba07fbf4b6afee85a7e8052)]:
  - @httpx/compress@0.1.0

## 0.0.3

### Patch Changes

- [`a6575d2`](https://github.com/belgattitude/httpx/commit/a6575d23cebd886ef1ea463eec7ffeba1baf3723) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial release of @httpx/xcache

## 0.0.2

### Patch Changes

- [#1954](https://github.com/belgattitude/httpx/pull/1954) [`a177cbe`](https://github.com/belgattitude/httpx/commit/a177cbed003543dd46df06d0bf6f56fd6af68338) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial draft release of xcache
