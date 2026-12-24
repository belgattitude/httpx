# @httpx/hash

## 0.10.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 31.0 kB | 19.0 kB | -39%   |
  | Download         | 33.1 kB | 31.1 kB | -6%    |
  
  The code is the same, and the size of your bundles doesn't change.

## 0.10.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0, down from 22.18.0, and browsers that run ES2023.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 22.18.0 | 22.15.0 |
  | Chrome            | 109     | 116     |
  | Edge              | 156     | 156     |
  | Firefox           | 153     | 121     |
  | Safari            | 26.6    | 17.6    |
  | Safari on iOS     | 18.5    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Node.js 22.18.0 was required only because Node.js 20 had reached its end of life: no feature needs it.
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -100 B over all the measured imports:
  
  | Import                        | Before | After  | Change |
  | ----------------------------- | ------ | ------ | ------ |
  | import rapidhash-purejs (ESM) | 1090 B | 1089 B | -1 B   |
  | import rapidhash (ESM)        | 1945 B | 1919 B | -26 B  |
  | import xxhash-purejs (ESM)    | 1144 B | 1125 B | -19 B  |
  | import xxhash-wasm (ESM)      | 1820 B | 1781 B | -39 B  |
  | import xxhash (ESM)           | 1787 B | 1772 B | -15 B  |

## 0.9.0

### Minor Changes

- [#3084](https://github.com/belgattitude/httpx/pull/3084) [`2803e2b`](https://github.com/belgattitude/httpx/commit/2803e2b20d34027938ef1a5ae647fc7e1aa8ee1a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add [rapidhash](https://github.com/Nicoshev/rapidhash) V1, with the same options and methods as xxHash64.
  
  ```typescript
  import { createRapidHashV1 } from "@httpx/hash/rapidhash";
  
  const rapidHash = createRapidHashV1();
  
  rapidHash.toBigint("some input string"); // 64-bit unsigned integer
  rapidHash.toSigned64("some input string"); // 64-bit signed integer
  rapidHash.toSafeInteger("some input string"); // 53-bit number, more collisions
  ```
  
  - `@httpx/hash/rapidhash` chooses the implementation for your platform: native on Bun 1.3.0 and later, wasm elsewhere, or pure js where wasm is blocked.
  - `@httpx/hash/rapidhash-purejs` never uses wasm, and is the smallest (~1.1kB).
  
  On Bun it takes up to 25% less time than the native xxHash64. On the other platforms prefer `@httpx/hash/xxhash`: it's about 1.5 times faster on long strings.
  
  The default seed is `0n`, as in `Bun.hash.rapidhash()`. To get the same hashes as the `rapidhash()` function in C, set `defaultSeed` to `0xbdd89aa982704029n`.
  
  Like xxHash64, rapidhash isn't cryptographic: knowing the seed, collisions can be crafted in a few milliseconds ([#3088](https://github.com/belgattitude/httpx/issues/3088)). If a part of a cache key comes from a user, compare the original string on a match, or use SHA-256.
  
  The `license` field is now `MIT AND BSD-2-Clause`: the rapidhash implementations are based on rapidhash V1, under the BSD 2-Clause License. Its full notice is in the `LICENSE` file.

### Patch Changes

- [#3085](https://github.com/belgattitude/httpx/pull/3085) [`fd15bf0`](https://github.com/belgattitude/httpx/commit/fd15bf01507a7605c7daa4acdf7b0f71193093c6) Thanks [@belgattitude](https://github.com/belgattitude)! - Document that xxHash64 collisions can be crafted on purpose ([#3082](https://github.com/belgattitude/httpx/issues/3082)).
  
  Knowing a string, another one with the same hash can be found in a fraction of a second, with any implementation of xxHash64. It matters for a cache key with a part typed by a user, such as a search text: another user could craft a text that gives the same key, and get the cached data of the first one.
  
  - If a part of a cache key comes from a user, compare the original string on a match, or use a cryptographic hash such as SHA-256.
  - A secret seed doesn't prevent it.
  
  No code change: the hashes are right, it's how xxHash64 works. See the "Crafted collisions" section of the README.

## 0.8.0

### Minor Changes

- [#3048](https://github.com/belgattitude/httpx/pull/3048) [`7994374`](https://github.com/belgattitude/httpx/commit/7994374a6c17e9f86e28ce22f230f83136378f29) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `toSafeInteger()` to the xxHash64 hashers: the low 53 bits of the hash as a number, that can be serialized in JSON.
  
  ```typescript
  import { createXXHash64 } from "@httpx/hash/xxhash";
  
  const xxHash64 = createXXHash64();
  
  xxHash64.toSafeInteger("some input string");
  ```
  
  Collisions are 2048 times more likely than with `toBigint()` or `toSigned64()`: 1 chance in 18,000 with 1 million different strings, 0.55% with 10 million. See the [recommendations](https://github.com/belgattitude/httpx/blob/main/packages/hash/README.md#tosafeintegerinput-options).

### Patch Changes

- [#3047](https://github.com/belgattitude/httpx/pull/3047) [`2534cc6`](https://github.com/belgattitude/httpx/commit/2534cc68f6242175c87ad91ba3981eed4af5cde9) Thanks [@belgattitude](https://github.com/belgattitude)! - Faster `@httpx/hash/xxhash-purejs`, with the same hashes and a slightly smaller bundle. Time per hash of an ascii string, compared to the previous version:
  
  | String length      | Node 22 | Node 24 | Node 26 | Bun 1.5 |
  | ------------------ | ------: | ------: | ------: | ------: |
  | 16 characters      |     -5% |     -8% |    -13% |    -13% |
  | 128 characters     |    -11% |     -5% |    -12% |     -9% |
  | 4,000 characters   |    -42% |    -27% |    -29% |    -39% |
  | 100,000 characters |    -44% |    -29% |    -33% |    -42% |
  
  `@httpx/hash/xxhash` also uses it where wasm is blocked, ie: a strict CSP.

## 0.7.0

### Minor Changes

- [#3041](https://github.com/belgattitude/httpx/pull/3041) [`5549dd3`](https://github.com/belgattitude/httpx/commit/5549dd3295f0c522fac20dd36f68f1a234769e04) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the `xxhash-wasm` peer dependency. `@httpx/hash/xxhash-wasm` is deprecated and now uses the implementation of `@httpx/hash/xxhash`: `await createXXHash64()` works as before and gives the same hashes. Its `getXXHashAPI` function and `XXHash64` class are removed (`XXHash64` remains as a type), use `createXXHash64()` instead.
  
  See [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/hash/UPGRADE.md) for the migration.

## 0.6.0

### Minor Changes

- [#3038](https://github.com/belgattitude/httpx/pull/3038) [`1e24c06`](https://github.com/belgattitude/httpx/commit/1e24c062435be2ccabd6344e7d084096c70b1a49) Thanks [@belgattitude](https://github.com/belgattitude)! - Require node >= 22.18.0, node 20 is end-of-life.

- [#3038](https://github.com/belgattitude/httpx/pull/3038) [`1e24c06`](https://github.com/belgattitude/httpx/commit/1e24c062435be2ccabd6344e7d084096c70b1a49) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `import { createXXHash64 } from "@httpx/hash/xxhash"`: the most performant xxHash64 is chosen automatically for the platform. It's wasm (inlined, or from a `.wasm` file in Cloudflare Workers), the native hash in Bun (>= 1.3.0), or pure js where wasm is blocked. The hasher has the same methods and gives the same hashes as the one of `@httpx/hash/xxhash-wasm`, but `createXXHash64()` is synchronous and has no dependencies (~1.8kB).
  
  Faster than `@httpx/hash/xxhash-wasm`:
  
  | String length      | Node 26 | Bun 1.5 (native) |
  | ------------------ | ------: | ---------------: |
  | 16 characters      |    1.8x |             1.7x |
  | 128 characters     |    1.5x |             1.7x |
  | 1,000 characters   |   1.25x |            1.45x |
  | 100,000 characters |   1.05x |            1.25x |

## 0.5.0

### Minor Changes

- [#3032](https://github.com/belgattitude/httpx/pull/3032) [`12c93de`](https://github.com/belgattitude/httpx/commit/12c93def5122778d8e56e69893b4a6f634501a34) Thanks [@belgattitude](https://github.com/belgattitude)! - Add a pure js xxHash64: `import { createXXHash64 } from "@httpx/hash/xxhash-purejs"`. Same api and same hashes as `@httpx/hash/xxhash-wasm`, but synchronous and without dependencies (~1.1kB). As fast as wasm on short strings, prefer wasm for long ones.

## 0.4.3

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts

## 0.4.2

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change

## 0.4.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23

## 0.4.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

## 0.3.2

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 0.3.1

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

## 0.3.0

### Minor Changes

- [#2694](https://github.com/belgattitude/httpx/pull/2694) [`f73db14`](https://github.com/belgattitude/httpx/commit/f73db1403560cbc26a07afd1bc9dd4134ab994eb) Thanks [@belgattitude](https://github.com/belgattitude)! - Built with tsdown (remove tsup)

## 0.2.5

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 0.2.4

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.2.3

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.2.2

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

## 0.2.1

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

## 0.2.0

### Minor Changes

- [#2605](https://github.com/belgattitude/httpx/pull/2605) [`daca602`](https://github.com/belgattitude/httpx/commit/daca602e13148dd094ed5e862387a663dd10a7d1) Thanks [@belgattitude](https://github.com/belgattitude)! - Export more types and add documentation

## 0.1.0

### Minor Changes

- [#2602](https://github.com/belgattitude/httpx/pull/2602) [`cbadcd6`](https://github.com/belgattitude/httpx/commit/cbadcd64599341f00199d4a1b0f695e4c5b61f02) Thanks [@belgattitude](https://github.com/belgattitude)! - Use globalThis to store xxHash wasm instance

## 0.0.3

### Patch Changes

- [#2594](https://github.com/belgattitude/httpx/pull/2594) [`034811d`](https://github.com/belgattitude/httpx/commit/034811de68068fcbeff743971684dbcd19d5a815) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix wrong export

## 0.0.2

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

- [#2530](https://github.com/belgattitude/httpx/pull/2530) [`504682b`](https://github.com/belgattitude/httpx/commit/504682bddd41fb0b2ff24aac880a22334b7fb72b) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial release of @httpx/hash (alpha)

## 0.0.2-canary.0

### Patch Changes

- [#2530](https://github.com/belgattitude/httpx/pull/2530) [`504682b`](https://github.com/belgattitude/httpx/commit/504682bddd41fb0b2ff24aac880a22334b7fb72b) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial release of @httpx/hash (alpha)
