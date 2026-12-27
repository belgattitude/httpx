# @httpx/lru

## 0.22.0

### Minor Changes

- [#3111](https://github.com/belgattitude/httpx/pull/3111) [`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea) Thanks [@belgattitude](https://github.com/belgattitude)! - Add the `clockCacheMs` option to `TimeLruCache`: the time is read once and reused until a timer drops it, which makes `get()` about 3x faster. It takes a whole number of milliseconds from 1 to 10 (`ClockCacheMs` type), or `false`, the default.
  
  - With `false`, the clock is read on every expiry check: `get()`, `has()` and `peek()` don't return expired values. `get()` and `has()` remove expired entries and call `onEviction`; `peek()` returns `undefined` without removing the entry. Iteration doesn't check expiry and may still yield an expired entry until a lookup evicts it.
  - When set, an expired entry can be returned about that much too long, or longer while the event loop is blocked (synchronous code, chained promises).
  - `set()` always reads the clock: an entry keeps its whole ttl, even after a slow synchronous function in `getOrSet()`.
  - No effect on Cloudflare Workers, where a timer is lost at the end of the request: they get a dedicated build selected by the `workerd` export condition. Wrangler selects it; if another tool bundles your Worker, configure that condition too. Without it, the timer can be lost and the cached clock can stay stale, so don't enable `clockCacheMs`.

- [#3111](https://github.com/belgattitude/httpx/pull/3111) [`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea) Thanks [@belgattitude](https://github.com/belgattitude)! - `TimeLruCache` now uses an independent monotonic clock (`performance.now()`) for the ttl when the runtime provides one, instead of `Date.now()`. Runtimes without a usable `performance.now()` fall back to `Date.now()`, where system clock adjustments (ntp, manual changes) can expire entries early or keep them longer. Some runtimes, including deployed Cloudflare Workers, don't provide an independent performance clock.
  
  - `expiresAt()` still returns epoch milliseconds. It's computed from the current system time, and can differ by a millisecond between calls.
  - **Tests with fake timers**: changing the date (`vi.setSystemTime()`) no longer expires the entries. Mock `performance` too, and use `vi.advanceTimersByTime()`. If `clockCacheMs` is enabled, fake `setTimeout` as well so advancing timers clears the cached clock.
  - Reading this clock costs the same on Node, and about 5 ns more on Bun: `get()` is about 20% slower there. See `clockCacheMs` for faster reads.
  - On some platforms, i.e. Linux, this clock stops while the system is suspended: the time asleep doesn't count in the ttl.

## 0.21.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 16.9 kB | 10.4 kB | -38%   |
  | Download         | 33.4 kB | 32.6 kB | -3%    |
  
  The code is the same, and the size of your bundles doesn't change.

## 0.21.0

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

## 0.20.0

### Minor Changes

- [#3076](https://github.com/belgattitude/httpx/pull/3076) [`7856762`](https://github.com/belgattitude/httpx/commit/785676205d1136054279c310be8057d6da26b0ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix `LruCache` and `TimeLruCache` when the `onEviction` callback uses the cache, or throws:
  
  - The size could grow without limit, above `maxSize`, when it called `get`, `has` or `set` for the evicted key, or when it threw an error.
  - An entry added again by the callback was lost, i.e. to keep it in the cache or to refresh an expired one.
  - `TimeLruCache` exceeded the call stack when it read an expired key, and iterating could never end in some rare cases.
  
  **The callback is now called after the entry is removed**, like the one of `@httpx/sieve`. It was called before. Inside the callback, `size` is one less, and `peek()` or `expiresAt()` of the evicted key return `undefined`. Use the `value` given to the callback.

## 0.19.1

### Patch Changes

- [#3061](https://github.com/belgattitude/httpx/pull/3061) [`37b65b8`](https://github.com/belgattitude/httpx/commit/37b65b833ef15ae075ef0316896f691cc368c268) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix entries that never expire when their `ttl` is `NaN`, i.e. computed from a missing environment variable. `maxTTL` didn't cap them either.
  
  - `TimeLruCache`: `set()` and `getOrSet()` now throw a `TypeError` when the `ttl` isn't a number, and leave the cache unchanged.
  - `XMemCache`: `runAsync()` and `runAsyncEntry()` reject with the same error when they have to store an entry.

## 0.19.0

### Minor Changes

- [#3010](https://github.com/belgattitude/httpx/pull/3010) [`062e642`](https://github.com/belgattitude/httpx/commit/062e6426d00615687412f30b0c1c534dae1626f7) Thanks [@belgattitude](https://github.com/belgattitude)! - `TimeLruCache` is about 45% smaller in memory per entry on Node (35% on Bun), and on Node about 10 to 15% faster on `get` and 17% faster on `set` with eviction (on Bun `get` is level and `set` with eviction about 20% faster). It now stores its entries in typed arrays (`Int32Array` links, `Float64Array` expiry) instead of a linked node object and an entry object per item. The typed arrays start small and grow on demand, so a large `maxSize` does not allocate up front. LRU semantics and the `onEviction` timing are unchanged, and the public API too, except for the removal of the deprecated `expiresIn()` (see below). `LruCache` is untouched.
  
  **Memory** (per entry, 1M entries, heap plus typed-array buffers after GC)
  
  | Runtime | Before | After                  |
  | ------- | ------ | ---------------------- |
  | Node 26 | 166 B  | 90 B (about 45% less)  |
  | Bun 1.5 | 162 B  | 105 B (about 35% less) |
  
  **Speed** (Mops/s, 2M operations on a Zipf workload, get then set on miss; hit ratios are identical)
  
  | Workload | Node before | Node after | Bun before | Bun after |
  | --- | --- | --- | --- | --- |
  | Zipf 1.0, 1k entries | 15.3 | 18.9 (1.24x) | 21.3 | 22.4 (1.05x) |
  | Zipf 1.0, 10k entries | 13.7 | 18.3 (1.34x) | 22.0 | 20.7 (0.94x) |
  | Zipf 0.8, 10k entries | 8.3 | 14.1 (1.70x) | 16.1 | 15.4 (0.96x) |
  | Zipf 1.0 + 30% scan, 10k | 10.5 | 15.0 (1.43x) | 19.4 | 18.2 (0.94x) |
  | Zipf 1.0, 1M entries | 9.0 | 20.2 (2.24x) | 16.9 | 20.5 (1.21x) |
  
  The gain is mostly on Node. On Bun, speed is level (0.94x to 1.05x) except at 1M entries.
  
  Numbers come from one machine (Apple Silicon), a synthetic workload and the median of 3 processes, so treat them as indicative.
  
  **Breaking-ish changes**
  
  - `TimeLruCache.expiresIn()`, deprecated since v0.17, is removed (also on `NullTimeLruCache` and `ITimeLruCache`). Use `expiresAt()`, see UPGRADE.md.
  - Iterating while mutating: when the entry following the current one is deleted and its slot is reused by a new entry (`delete` of the next entries, then `set`), the iterator can skip the remaining entries instead of following them. Deleting or re-setting the current entry is handled. Iterating while mutating the cache is not supported by most LRU implementations.
  - `maxSize` must now fit in a signed 32-bit integer (below 2^31 - 1), otherwise the constructor throws `Invalid maxSize`.
  - Bundle size grew: `TimeLruCache` 787 B to about 1.07 kB and `getOrCreateTimeLruCache` 870 B to about 1.15 kB (minified and brotlied).

## 0.18.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts

## 0.18.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change

## 0.18.0

### Minor Changes

- [#2902](https://github.com/belgattitude/httpx/pull/2902) [`299eff1`](https://github.com/belgattitude/httpx/commit/299eff171833d5e7cc2caa2f1bd88e3251eb875d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add the `maxTTL` param to `TimeLruCache` to cap the `defaultTTL` and the ttl given to `set()` / `getOrSet()`. Returned in `params` when set.

- [#2910](https://github.com/belgattitude/httpx/pull/2910) [`0d7f260`](https://github.com/belgattitude/httpx/commit/0d7f2604474774f76cb4d175c21f326365497b2c) Thanks [@belgattitude](https://github.com/belgattitude)! - Breaking: ESM only, the CJS build is removed and the minimum Node version is now 22.12 (`require(esm)` still works on Node >= 22.12).

## 0.17.0

### Minor Changes

- [#2900](https://github.com/belgattitude/httpx/pull/2900) [`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `TimeLruCache.expiresAt()` to get the expiry time of an entry (epoch milliseconds), also for expired entries not evicted yet.
  
  `TimeLruCache.expiresIn()` is deprecated, use `expiresAt()` instead (see UPGRADE.md). XMemCache now uses `expiresAt()` internally.

## 0.16.1

### Patch Changes

- [#2872](https://github.com/belgattitude/httpx/pull/2872) [`88e60da`](https://github.com/belgattitude/httpx/commit/88e60dae8f439c8c14cd5b45a0a35be2b5742c24) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix `TimeLruCache` keeping expired items in memory when accessed with `get()` or `has()`: they were unlinked from the lru list but not deleted, so their memory wasn't released, `size` still counted them and `onEviction` was called again on each access.

## 0.16.0

### Minor Changes

- [#2846](https://github.com/belgattitude/httpx/pull/2846) [`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `TimeLruCache.expiresIn(key)` returning the remaining time to live of an entry in milliseconds, or `undefined` if the entry doesn't exist or has expired.
  
  ```typescript
  import { TimeLruCache } from "@httpx/lru";
  
  const lru = new TimeLruCache({ maxSize: 10, defaultTTL: 1000 });
  lru.set("key1", "value1", 500);
  lru.expiresIn("key1"); // 👈 500 (or slightly less as time passes)
  lru.expiresIn("unknown"); // 👈 undefined
  ```
  
  Like `peek()`, it doesn't mark the entry as recently used and doesn't evict expired entries. Also available on `NullTimeLruCache` (always `undefined`).
  
  **Breaking (types)**: `expiresIn` is a new required member of the `ITimeLruCache` interface (only relevant for custom implementations).

## 0.15.2

### Patch Changes

- [#2826](https://github.com/belgattitude/httpx/pull/2826) [`e09d64e`](https://github.com/belgattitude/httpx/commit/e09d64e277554aa49a8b2de7d06a5f3efb7b0714) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks in README

## 0.15.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23

## 0.15.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

## 0.14.1

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 0.14.0

### Minor Changes

- [#2773](https://github.com/belgattitude/httpx/pull/2773) [`4536b07`](https://github.com/belgattitude/httpx/commit/4536b07f768df9b391af9872e2a7ef17e7031474) Thanks [@belgattitude](https://github.com/belgattitude)! - [BC] getOrSet() method signature change

  The third parameter of `getOrSet()` method is now an object with the following properties:
  - `forceRevalidate`: boolean // default false, force revalidation even if the value is already in the cache
  - `ttl`: number // only for TimeLruCache

  Usage:

  ```typescript
  import { TimeLruCache } from "@httpx/lru";

  const lru = new TimeLruCache({
    maxSize: 1,
    defaultTTL: 1000,
  });

  // old usage
  const value = lru.getOrSet("key", () => Promise.resolve("value"), ttl);
  // new usage
  const value = lru.getOrSet("key", () => Promise.resolve("value"), {
    ttl: 2000,
    // Will force revalidation even if the value is already in the cache.
    // This is useful if you want to refresh the value in the cache without waiting for it to expire.
    // Optional (default to false)
    forceRevalidate: false,
  });
  ```

## 0.13.4

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

- [#2726](https://github.com/belgattitude/httpx/pull/2726) [`bf7d1ae`](https://github.com/belgattitude/httpx/commit/bf7d1ae5a8038d0207f7cb390e799f1c07ebf8ef) Thanks [@belgattitude](https://github.com/belgattitude)! - Add test with deno lts and add node 26.x to test matrix

## 0.13.3

### Patch Changes

- [#2706](https://github.com/belgattitude/httpx/pull/2706) [`b60879c`](https://github.com/belgattitude/httpx/commit/b60879c47ef0fae9cd59f692995655b7e86761f5) Thanks [@belgattitude](https://github.com/belgattitude)! - Relint codebase and simplify

## 0.13.2

### Patch Changes

- [#2675](https://github.com/belgattitude/httpx/pull/2675) [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve jsdoc for iterator

- [#2675](https://github.com/belgattitude/httpx/pull/2675) [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks

## 0.13.1

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 0.13.0

### Minor Changes

- [#2657](https://github.com/belgattitude/httpx/pull/2657) [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748) Thanks [@belgattitude](https://github.com/belgattitude)! - The build now contains sourcemaps and declaration maps in
  esm usage. This allows to browse the source code directly from the IDE
  and provides useful debugging when necessary.

- [#2657](https://github.com/belgattitude/httpx/pull/2657) [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748) Thanks [@belgattitude](https://github.com/belgattitude)! - The distributed js files aren't mangled anymore and should
  be more readable, auditable and allow patching with tools like patch package...

- [#2657](https://github.com/belgattitude/httpx/pull/2657) [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748) Thanks [@belgattitude](https://github.com/belgattitude)! - Update browserslist targets.

  `defaults, > 0.26%, last 2 versions, Firefox ESR, not dead`

- [#2657](https://github.com/belgattitude/httpx/pull/2657) [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748) Thanks [@belgattitude](https://github.com/belgattitude)! - Build with tsdown 0.18.0

  Removed tsup in favour of tsdown to improve build times and
  correctness.

### Patch Changes

- [#2657](https://github.com/belgattitude/httpx/pull/2657) [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix the jsdoc comments for iterator to the ITimeLruCache interface.

## 0.12.5

### Patch Changes

- [#2647](https://github.com/belgattitude/httpx/pull/2647) [`461359a`](https://github.com/belgattitude/httpx/commit/461359a6fe975a7a214add4c3c5ca7c174fc77e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Align constructor types to prevent unsupported values

- [#2647](https://github.com/belgattitude/httpx/pull/2647) [`461359a`](https://github.com/belgattitude/httpx/commit/461359a6fe975a7a214add4c3c5ca7c174fc77e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve tests and coverage

- [#2647](https://github.com/belgattitude/httpx/pull/2647) [`461359a`](https://github.com/belgattitude/httpx/commit/461359a6fe975a7a214add4c3c5ca7c174fc77e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks in documentation

- [#2647](https://github.com/belgattitude/httpx/pull/2647) [`461359a`](https://github.com/belgattitude/httpx/commit/461359a6fe975a7a214add4c3c5ca7c174fc77e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve getOrSet() documentation

## 0.12.4

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.12.3

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.12.2

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

## 0.12.1

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

## 0.12.0

### Minor Changes

- [#2628](https://github.com/belgattitude/httpx/pull/2628) [`6c2486e`](https://github.com/belgattitude/httpx/commit/6c2486e082cdeacee0969a359213570aef512a04) Thanks [@belgattitude](https://github.com/belgattitude)! - Add helpers to preserve single instances based on globalThis. Particularly useful
  for frameworks like nextjs or vite that might recreate instances when reloading a
  module. This replace the need to manually preserve instances on globalThis when using
  regular constructors.

  ## getOrCreateLruCache

  ```typescript
  import { getOrCreateLruCache } from "@httpx/lru";

  // Replaces `new LruCache(...)` with a singleton instance preserved on globalThis
  const lru = getOrCreateLruCache("main-cache", { maxSize: 500 });
  ```

  ## getOrCreateTimeLruCache

  ```typescript
  import { getOrCreateTimeLruCache } from "@httpx/lru";

  // Replaces `new TimeLruCache(...)` with a singleton instance preserved on globalThis
  const lru = getOrCreateTimeLruCache("main-ttl-cache", {
    maxSize: 500,
    defaultTTL: 60000,
  });
  ```

## 0.11.5

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

## 0.11.4

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

## 0.11.3

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

## 0.11.2

### Patch Changes

- [#2413](https://github.com/belgattitude/httpx/pull/2413) [`15c8850`](https://github.com/belgattitude/httpx/commit/15c88502d03ee5c49d4debe8d374e76c4cf414ce) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix ILruCache.clear() signature to properly inform it return the number of cleared items

## 0.11.1

### Patch Changes

- [#2408](https://github.com/belgattitude/httpx/pull/2408) [`f160287`](https://github.com/belgattitude/httpx/commit/f160287771149e97823470f0b7fb6816371bcccc) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix return type inference for lru.getOrSet()

## 0.11.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

## 0.10.1

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

## 0.10.0

### Minor Changes

- [#2284](https://github.com/belgattitude/httpx/pull/2284) [`31dd527`](https://github.com/belgattitude/httpx/commit/31dd527a6139a555951278060c3c8c38fffbc157) Thanks [@belgattitude](https://github.com/belgattitude)! - Performance improvement on get operations

## 0.9.2

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

## 0.9.1

### Patch Changes

- [#2182](https://github.com/belgattitude/httpx/pull/2182) [`7169124`](https://github.com/belgattitude/httpx/commit/71691247feb901db5912353de54d23bd3362d0e9) Thanks [@belgattitude](https://github.com/belgattitude)! - Tests added tests for delete and regroup common operations

- [#2182](https://github.com/belgattitude/httpx/pull/2182) [`7169124`](https://github.com/belgattitude/httpx/commit/71691247feb901db5912353de54d23bd3362d0e9) Thanks [@belgattitude](https://github.com/belgattitude)! - Perf micro optimizations

## 0.9.0

### Minor Changes

- [#1965](https://github.com/belgattitude/httpx/pull/1965) [`065fdeb`](https://github.com/belgattitude/httpx/commit/065fdeb1e34c40aedeb1570dec90a54f8c2e77c5) Thanks [@belgattitude](https://github.com/belgattitude)! - Export LruCacheParams and TimeLruCacheParams types

## 0.8.1

### Patch Changes

- [#1946](https://github.com/belgattitude/httpx/pull/1946) [`14896bd`](https://github.com/belgattitude/httpx/commit/14896bd805c35dbb37e0fd61ff5c30cfabdb22b4) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix jsdoc

## 0.8.0

### Minor Changes

- [#1931](https://github.com/belgattitude/httpx/pull/1931) [`5d4f74c`](https://github.com/belgattitude/httpx/commit/5d4f74c89031e1900eaa29dd415d5b247a3a0fff) Thanks [@belgattitude](https://github.com/belgattitude)! - Add cache.params to get back the initial params

- [#1931](https://github.com/belgattitude/httpx/pull/1931) [`5d4f74c`](https://github.com/belgattitude/httpx/commit/5d4f74c89031e1900eaa29dd415d5b247a3a0fff) Thanks [@belgattitude](https://github.com/belgattitude)! - Expose ILruCache and ITimeLruCache interfaces

- [#1931](https://github.com/belgattitude/httpx/pull/1931) [`801602f`](https://github.com/belgattitude/httpx/commit/801602fddc19f298f254c2d55684afe3b7a6a8fb) Thanks [@belgattitude](https://github.com/belgattitude)! - Export NullLruCache and NullTimeLruCache

## 0.7.0

### Minor Changes

- [#1892](https://github.com/belgattitude/httpx/pull/1892) [`68e7ebe`](https://github.com/belgattitude/httpx/commit/68e7ebef40f7182365676b3a21f99e398b93dd78) Thanks [@belgattitude](https://github.com/belgattitude)! - Rename LRUCache into LruCache (Breaking)

  ```typescript
  import { LruCache } from "@httpx/lru";
  ```

- [#1892](https://github.com/belgattitude/httpx/pull/1892) [`68e7ebe`](https://github.com/belgattitude/httpx/commit/68e7ebef40f7182365676b3a21f99e398b93dd78) Thanks [@belgattitude](https://github.com/belgattitude)! - All TimeLruCache with support for ttl expiry

  ```typescript
  import { TimeLruCache } from "@httpx/lru";

  const oneSecondInMillis = 1000;

  const lru = new TimeLruCache({
    maxSize: 10,
    defaultTTL: oneSecondInMillis,
    onEviction: () => {
      console.log("evicted");
    },
  });
  ```

- [#1892](https://github.com/belgattitude/httpx/pull/1892) [`68e7ebe`](https://github.com/belgattitude/httpx/commit/68e7ebef40f7182365676b3a21f99e398b93dd78) Thanks [@belgattitude](https://github.com/belgattitude)! - TValue now extends SupportedValues (instead of unknown)

  ```typescript
  type BaseCacheValueTypes =
    | string
    | number
    | bigint
    | boolean
    | null
    | unknown[]
    // objects or functions, but not promises
    | (object & { then?: void })
    | Record<string | number | symbol, unknown>;

  export type SupportedCacheValues =
    Readonly<BaseCacheValueTypes> | BaseCacheValueTypes;
  ```

## 0.6.0

### Minor Changes

- [#1890](https://github.com/belgattitude/httpx/pull/1890) [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02) Thanks [@belgattitude](https://github.com/belgattitude)! - Rename getOrInsert into getOrSet (BC)

- [#1890](https://github.com/belgattitude/httpx/pull/1890) [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02) Thanks [@belgattitude](https://github.com/belgattitude)! - LRU.clear now returns the number of cleared items

- [#1890](https://github.com/belgattitude/httpx/pull/1890) [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02) Thanks [@belgattitude](https://github.com/belgattitude)! - Allow CacheKey type to be a number (still default to string)

- [#1890](https://github.com/belgattitude/httpx/pull/1890) [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02) Thanks [@belgattitude](https://github.com/belgattitude)! - Export BaseCache interface for customization

### Patch Changes

- [#1890](https://github.com/belgattitude/httpx/pull/1890) [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02) Thanks [@belgattitude](https://github.com/belgattitude)! - Add benchmarks for iterators and peek

## 0.5.0

### Minor Changes

- [#1875](https://github.com/belgattitude/httpx/pull/1875) [`0ace180`](https://github.com/belgattitude/httpx/commit/0ace180551519c3af7cd4e6b2779569954ff51c2) Thanks [@belgattitude](https://github.com/belgattitude)! - ~85 bytes size reduction

  Before ~620 bytes, now ~535b compressed

- [#1875](https://github.com/belgattitude/httpx/pull/1875) [`a0b2c12`](https://github.com/belgattitude/httpx/commit/a0b2c12948f26000d40f36f6e0bb0dc70c89e5eb) Thanks [@belgattitude](https://github.com/belgattitude)! - Move to native javascript private class properties (#)

### Patch Changes

- [#1875](https://github.com/belgattitude/httpx/pull/1875) [`0ace180`](https://github.com/belgattitude/httpx/commit/0ace180551519c3af7cd4e6b2779569954ff51c2) Thanks [@belgattitude](https://github.com/belgattitude)! - Small performance increase for peek()

- [#1875](https://github.com/belgattitude/httpx/pull/1875) [`0ace180`](https://github.com/belgattitude/httpx/commit/0ace180551519c3af7cd4e6b2779569954ff51c2) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix ensure proper reinitialization after calling clear

## 0.4.1

### Patch Changes

- [#1872](https://github.com/belgattitude/httpx/pull/1872) [`6b5c38e`](https://github.com/belgattitude/httpx/commit/6b5c38eda03d541c62a1cdf9ba298be5b75087e1) Thanks [@belgattitude](https://github.com/belgattitude)! - Updated browserslist baseline for 2025

  For most users there won't be any change.
  Still around 95% on [browserslist](https://browserslist.dev/?q=ZGVmYXVsdHMsIGNocm9tZSA%2BPSA5NiwgZmlyZWZveCA%2BPSAxMDUsIGVkZ2UgPj0gMTEzLCBzYWZhcmkgPj0gMTUsIGlvcyA%2BPSAxNSwgb3BlcmEgPj0gMTAzLCBub3QgZGVhZA%3D%3D).

  ```
  defaults
  chrome >= 96
  firefox >= 105
  edge >= 113
  safari >= 15
  ios >= 15
  opera >= 103
  not dead
  ```

## 0.4.0

### Minor Changes

- [#1866](https://github.com/belgattitude/httpx/pull/1866) [`59e5b25`](https://github.com/belgattitude/httpx/commit/59e5b255d7658993c6524e5798a47ffbdca5380d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add getOrInsert method

  ```typescript
  const lru = new LruCache({ maxSize: 2 });
  lru.set("key1", "value1");
  lru.getOrInsert("key1", "value2"); // 👈 will not overwrite the value
  console.log(lru.get("key1")); // value1
  ```

- [#1866](https://github.com/belgattitude/httpx/pull/1866) [`fa3287a`](https://github.com/belgattitude/httpx/commit/fa3287a512b9d39f684620cfabe6e303dd1af8a8) Thanks [@belgattitude](https://github.com/belgattitude)! - Rename TinyLRU into LruCache

- [#1866](https://github.com/belgattitude/httpx/pull/1866) [`59e5b25`](https://github.com/belgattitude/httpx/commit/59e5b255d7658993c6524e5798a47ffbdca5380d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add iterator symbol

  ```typescript
  const lru = new LruCache({ maxSize: 2 });
  lru.set("key1", "value1");
  lru.set("key2", "value2");
  lru.set("key3", "value3");
  // trigger a get to move key2 to the head
  lru.get("key2");
  const results = [];
  // iterate over the cache entries
  for (const [key, value] of lru) {
    results.push([key, value]);
  }
  expect(results).toStrictEqual([
    ["key3", "value3"], // Least recently used
    ["key2", "value2"], // Most recently used
  ]);
  ```

- [#1866](https://github.com/belgattitude/httpx/pull/1866) [`59e5b25`](https://github.com/belgattitude/httpx/commit/59e5b255d7658993c6524e5798a47ffbdca5380d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add onEviction callback

  ```typescript
  const fn = vi.fn();

  const lru = new LruCacheLRU({
    maxSize: 2,
    onEviction: (key, value) => {
      fn(key, value);
    },
  });
  lru.set("key1", "value1");
  lru.set("key2", "value2");
  lru.set("key3", "value3"); // 👈 Will evict key1 due to capacity
  expect(fn).toHaveBeenCalledExactlyOnceWith("key1", "value1");
  ```

## 0.3.0

### Minor Changes

- [`76556f0`](https://github.com/belgattitude/httpx/commit/76556f07d831a8f0d21943817e08f1f08a499c5e) - Rename LruCache in LruCache

## 0.2.1

### Patch Changes

- [#1859](https://github.com/belgattitude/httpx/pull/1859) [`101e19e`](https://github.com/belgattitude/httpx/commit/101e19eba944311d97646cc2bc203afc0f64be00) Thanks [@belgattitude](https://github.com/belgattitude)! - Update browserslist minimums

  ```
  defaults
  chrome >= 96
  firefox >= 94
  edge >= 91
  safari >= 14
  ios >= 14
  opera >= 83
  ```

## 0.2.0

### Minor Changes

- [#1854](https://github.com/belgattitude/httpx/pull/1854) [`afcaf21`](https://github.com/belgattitude/httpx/commit/afcaf214a012db3295dbeb9940b18da8d0b30441) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial lru implementation
