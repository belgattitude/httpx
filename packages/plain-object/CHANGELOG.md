# @httpx/plain-object

## 2.5.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 0.8 kB  | 0.7 kB  | -8%    |
  | Download         | 10.1 kB | 10.1 kB | -10 B  |
  
  The code is the same, and the size of your bundles doesn't change.

## 2.5.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 20.19.0 | 22.15.0 |
  | Chrome            | 109     | 116     |
  | Edge              | 156     | 156     |
  | Firefox           | 153     | 121     |
  | Safari            | 26.6    | 17.6    |
  | Safari on iOS     | 18.5    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes are unchanged (size-limit, minified and brotlied).

## 2.4.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts

## 2.4.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change

## 2.4.0

### Minor Changes

- [#2917](https://github.com/belgattitude/httpx/pull/2917) [`1dec031`](https://github.com/belgattitude/httpx/commit/1dec031acaaf805c46dfc9f7eb9c3861207bc699) Thanks [@belgattitude](https://github.com/belgattitude)! - ESM only (drop CJS build).
  
  CommonJS code can still load the package with `require()` on Node 20.19+ / 22.12+ ([require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require)), bun and bundlers.
  
  Minimum node version raised to `>=20.19.0` (first 20.x release with unflagged `require(esm)`).

## 2.3.0

### Minor Changes

- [#2839](https://github.com/belgattitude/httpx/pull/2839) [`c9ea74a`](https://github.com/belgattitude/httpx/commit/c9ea74a3077096adefd3e45bbb706d6af83c530c) Thanks [@belgattitude](https://github.com/belgattitude)! - `isPlainObject()` and `assertPlainObject()` now fail typecheck when given a static built-in namespace.
  
  Static built-in namespaces pass the plain object runtime check (a trade-off kept for performance and size). When statically known, they are now rejected at typecheck:
  
  ```typescript
  isPlainObject(Math); // ❌ typecheck error (still returns true at runtime)
  isPlainObject(JSON); // ❌ typecheck error
  isPlainObject(Atomics); // ❌ typecheck error
  isPlainObject(Reflect); // ❌ typecheck error
  isPlainObject(Intl); // ❌ typecheck error
  isPlainObject(WebAssembly); // ❌ typecheck error
  isPlainObject(Temporal); // ❌ typecheck error (when Temporal is available in your libs)
  isPlainObject(Temporal.Now); // ❌ typecheck error
  assertPlainObject(Math); // ❌ typecheck error
  
  isPlainObject(value as unknown); // ✅ unchanged
  isPlainObject<CustomType>(value); // ✅ unchanged
  ```
  
  Inference and narrowing are unchanged, no runtime changes (same output, same performance).
  
  **Breaking (types only)**: the minimum supported TypeScript version is now 5.7 (was 5.0).

## 2.2.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

## 2.1.12

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 2.1.11

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

## 2.1.10

### Patch Changes

- [#2716](https://github.com/belgattitude/httpx/pull/2716) [`573a807`](https://github.com/belgattitude/httpx/commit/573a807468d171096cd61ef0e140917731f51a95) Thanks [@belgattitude](https://github.com/belgattitude)! - Mention edge case for process.env

  In bun and cloudflare workers, `isPlainObject(process.env)` returns `true`.
  In node, edge runtime and deno `isPlainObject(process.env)` returns `false`.

## 2.1.9

### Patch Changes

- [#2682](https://github.com/belgattitude/httpx/pull/2682) [`67ff436`](https://github.com/belgattitude/httpx/commit/67ff436f418a04412a23e493c7187fff6fda2a3a) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks

## 2.1.8

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Build with tsdown rather than tsup

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks for node 24 and bun

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 2.1.7

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 2.1.6

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 2.1.5

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

## 2.1.4

### Patch Changes

- [#2645](https://github.com/belgattitude/httpx/pull/2645) [`af88ef3`](https://github.com/belgattitude/httpx/commit/af88ef335b3aec8ab7bdc97f48747535e5da8bb2) Thanks [@belgattitude](https://github.com/belgattitude)! - Mention bun difference for isPlainObject(globalThis)

  In Bun (tested with 1.3.3), `isPlainObject(globalThis)` returns true, while in Node.js, edge, cloudflare and browsers it returns false.

- [#2645](https://github.com/belgattitude/httpx/pull/2645) [`af88ef3`](https://github.com/belgattitude/httpx/commit/af88ef335b3aec8ab7bdc97f48747535e5da8bb2) Thanks [@belgattitude](https://github.com/belgattitude)! - Deprecate isStaticBuiltInClass as it's a very edge case

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

## 2.1.3

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

## 2.1.2

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

## 2.1.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

## 2.1.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

## 2.0.9

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

## 2.0.8

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

## 2.0.7

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

## 2.0.6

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

## 2.0.5

### Patch Changes

- [#1849](https://github.com/belgattitude/httpx/pull/1849) [`f6e8044`](https://github.com/belgattitude/httpx/commit/f6e80441c4c231aa3c754a19dfb2ef740f10876b) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix invalid jsdoc in `isPlainObject`.

- [#1849](https://github.com/belgattitude/httpx/pull/1849) [`f6e8044`](https://github.com/belgattitude/httpx/commit/f6e80441c4c231aa3c754a19dfb2ef740f10876b) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks in readme

## 2.0.4

### Patch Changes

- [#1791](https://github.com/belgattitude/httpx/pull/1791) [`946f440`](https://github.com/belgattitude/httpx/commit/946f4400576ccc72f1b3c9fa140e84ea82e0e997) Thanks [@belgattitude](https://github.com/belgattitude)! - Update comparative benchmarks with latest versions.

  ```
  RUN  v2.1.8

   ✓ bench/comparative.bench.ts (7) 5774ms
     ✓ Compare calling isPlainObject with 110x mixed types values (7) 5773ms
       name                                                       hz     min     max    mean     p75     p99    p995    p999     rme  samples
     · "@httpx/plain-object": `isPlainObject(v)`        1,395,419.02  0.0006  1.8273  0.0007  0.0007  0.0012  0.0013  0.0022  ±1.01%   697710   fastest
     · "is-plain-obj":"4.1.0": 'isPlainObj(v)'          1,308,696.50  0.0006  1.0286  0.0008  0.0007  0.0013  0.0013  0.0022  ±0.71%   654349
     · "@sindresorhus/is":"7.0.1": 'is.plainObject(v)'    780,257.18  0.0011  0.9150  0.0013  0.0012  0.0024  0.0025  0.0073  ±0.56%   390129
     · "es-toolkit":"1.31.0": 'isPlainObject(v)'        1,077,076.98  0.0007  2.5125  0.0009  0.0008  0.0016  0.0017  0.0118  ±1.46%   538539
     · "redux":"5.0.1": 'isPlainObject(v)'                473,750.80  0.0017  0.9967  0.0021  0.0019  0.0034  0.0038  0.0197  ±0.70%   236878
     · "is-plain-object":"5.0.0": 'isPlainObject(v)'      569,808.67  0.0014  2.0280  0.0018  0.0016  0.0031  0.0033  0.0199  ±1.25%   284905
     · lodash-es:"4.17.21": '_.isPlainObject(v)'           19,551.73  0.0452  1.2833  0.0511  0.0473  0.1073  0.1498  0.3331  ±0.96%     9776   slowest

   BENCH  Summary

    "@httpx/plain-object": `isPlainObject(v)` - bench/comparative.bench.ts > Compare calling isPlainObject with 110x mixed types values
      1.07x faster than "is-plain-obj":"4.1.0": 'isPlainObj(v)'
      1.30x faster than "es-toolkit":"1.31.0": 'isPlainObject(v)'
      1.79x faster than "@sindresorhus/is":"7.0.1": 'is.plainObject(v)'
      2.45x faster than "is-plain-object":"5.0.0": 'isPlainObject(v)'
      2.95x faster than "redux":"5.0.1": 'isPlainObject(v)'
      71.37x faster than lodash-es:"4.17.21": '_.isPlainObject(v)'
  ```

## 2.0.3

### Patch Changes

- [#1661](https://github.com/belgattitude/httpx/pull/1661) [`be1dbb3`](https://github.com/belgattitude/httpx/commit/be1dbb30bca671124f91de5714aadfc0a46789a0) Thanks [@belgattitude](https://github.com/belgattitude)! - Tiny size reduction

## 2.0.2

### Patch Changes

- [#1546](https://github.com/belgattitude/httpx/pull/1546) [`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa) Thanks [@belgattitude](https://github.com/belgattitude)! - Ensure CI tests on Clouflare workers and latest chrome (playwright)

## 2.0.1

### Patch Changes

- [#1535](https://github.com/belgattitude/httpx/pull/1535) [`d1a01e2`](https://github.com/belgattitude/httpx/commit/d1a01e2af290f9f5bc0f2357773616b39a9e048d) Thanks [@belgattitude](https://github.com/belgattitude)! - Mention comparison with redux isPlainObject (100% compat)

## 2.0.0

### Major Changes

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - Not 100% compatible with sindreshorsus/is-plain-obj anymore

  The changes shouldn't affect most users, but it's worth noting that the `isPlainObject`
  function no longer consider static built-in objects as plain objects (Math, JSON, Atomics).

  This fix an issue with `{ [Symbol.toStringTag]: 'tag' }` that wasn't considered as a plain object.

  If the behaviour is needed there's a new `isStaticBuiltInClass` function that can be used to check
  if a value is a static built-in class (Math, JSON, Atomics).

  Another change to mention is that `isPlainObject` now accepts `[Symbol.iterator]`
  as a valid property for plain objects.

  ```typescript
  const v = {
    [Symbol.iterator]: function* () {
      yield 1;
    },
  }; // Since v2 considered as a plain object
  ```

  Which allows to add iterators to plain objects.

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix issue with plain objects that contains a [Symbol.iterator]

  `isPlainObject` now accepts `[Symbol.iterator]` as a valid property for plain objects.

  ```typescript
  const v = {
    [Symbol.iterator]: function* () {
      yield 1;
    },
  }; // Since v2 considered as a plain object
  ```

  Which allows to add iterators to plain objects.

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - Small performance increase

  ```
  @httpx/plain-object: `isPlainObject(v)` - bench/comparative.bench.ts > Compare calling isPlainObject with 110x mixed types values
   1.11x faster than (sindresorhus/)is-plain-obj: `isPlainObj(v)`
   1.79x faster than @sindresorhus/is: `is.plainObject(v)`
   2.29x faster than (jonschlinkert/)is-plain-object: `isPlainObject(v)`
   14.66x faster than estoolkit:  `isPlainObject(v)`
   73.82x faster than lodash-es: `_.isPlainObject(v)`
  ```

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - This fix an issue with `{ [Symbol.toStringTag]: 'tag' }` that wasn't considered as a plain object.

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - Bundle size reduction from 101B to 75B when importing isPlainObject from @httpx/plain-object

  ```
    Only { isPlainObject } (ESM)
    Package size is 1 B less than limit
    Size limit: 76 B
    Size:       75 B with all dependencies, minified and brotlied

    Only { assertPlainObject } (ESM)
    Package size is 1 B less than limit
    Size limit: 133 B
    Size:       132 B with all dependencies, minified and brotlied

    Import { assertPlainObject, isPlainObject } (ESM)
    Size:       139 B with all dependencies, minified and brotlied
  ```

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - isPlainObject allows static built-in classes: for Atomic, Math, Json.

  The changes shouldn't affect most users, but it's worth noting that the `isPlainObject`
  function no longer consider static build-in objects as plain objects (Math, JSON, Atomics).

  This fix an issue with `{ [Symbol.toStringTag]: 'tag' }` that wasn't considered as a plain object.

  If the behaviour is needed there's a new `isStaticBuiltInClass` function that can be used to check
  if a value is a static built-in class (Math, JSON, Atomics).

  ```typescript
  import { isPlainObject, isStaticBuiltInClass } from "@httpx/plain-object";
  const v = Math; // or Atomics or JSON
  if (isPlainObject(v) && !isStaticBuiltInClass(v)) {
    console.log("v is a plain object but not a static built-in class");
  }
  ```

- [#1530](https://github.com/belgattitude/httpx/pull/1530) [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b) Thanks [@belgattitude](https://github.com/belgattitude)! - Change assertPlainObject default message to 'Not a PlainObject'

  This change the default error message of `assertPlainObject` to 'Not a PlainObject' instead of 'Not a plain object'.

## 1.2.0

### Minor Changes

- [#1523](https://github.com/belgattitude/httpx/pull/1523) [`003cdb3`](https://github.com/belgattitude/httpx/commit/003cdb3f4e0ff00970ac00b56659a47a30f7358f) Thanks [@belgattitude](https://github.com/belgattitude)! - Small speedup for isPlainObject and size reduction

## 1.1.3

### Patch Changes

- [#1434](https://github.com/belgattitude/httpx/pull/1434) [`6bd5105`](https://github.com/belgattitude/httpx/commit/6bd5105190e290b84417a8b8fe535b3a3df9816b) Thanks [@belgattitude](https://github.com/belgattitude)! - internal: assertPlainObject error message remove explicit undefined union

## 1.1.2

### Patch Changes

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactor based on linter updates

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix duplicate imports for assertPlainObject

## 1.1.1

### Patch Changes

- [#1371](https://github.com/belgattitude/httpx/pull/1371) [`bda9fa3`](https://github.com/belgattitude/httpx/commit/bda9fa3f5b759a6a09a1a9f5d37e2792b456368b) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix readme links

## 1.1.0

### Minor Changes

- [`cb95198`](https://github.com/belgattitude/httpx/commit/cb9519808aff0b63ca2daaec1655bd4cdcab9f2f) Thanks [@belgattitude](https://github.com/belgattitude)! - Convert some type unions to interfaces to increase typechecking perf

- [`cb95198`](https://github.com/belgattitude/httpx/commit/cb9519808aff0b63ca2daaec1655bd4cdcab9f2f) Thanks [@belgattitude](https://github.com/belgattitude)! - Add perf comparison with es-toolkit

### Patch Changes

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add git url prefix in package.json

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove unecessary default condition from exports

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add publint after arethetypeswrong checks

## 1.0.0

### Major Changes

- [#1334](https://github.com/belgattitude/httpx/pull/1334) [`e6a373c`](https://github.com/belgattitude/httpx/commit/e6a373cafd6bc8535d6f595630c1256bc4fa373c) Thanks [@belgattitude](https://github.com/belgattitude)! - Promote @httpx/plain-object to stable v1

## 0.1.0

### Minor Changes

- [#1315](https://github.com/belgattitude/httpx/pull/1315) [`a1db7d3`](https://github.com/belgattitude/httpx/commit/a1db7d3676352f7834c74b1b4cc8006a2210cb4f) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial release of @httpx/plain-object
