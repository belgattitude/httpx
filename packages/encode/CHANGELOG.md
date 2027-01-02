# @httpx/compress

## 0.7.0

### Minor Changes

- [#3146](https://github.com/belgattitude/httpx/pull/3146) [`c72eecf`](https://github.com/belgattitude/httpx/commit/c72eecf7b56ebfbc5f8977bc5fa86404184edb2d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add chunked base64 encoding and decoding, for files, uploads and streams. The output and the errors are the same as `Base64.fromUint8Array()` and `Base64.toUint8Array()` of all the data at once.
  
  ```typescript
  import {
    base64DecodeChunks,
    base64EncodeChunks,
    createBase64ChunkDecoder,
    createBase64ChunkEncoder,
  } from "@httpx/encode";
  
  // Feed chunks, concatenate the outputs
  const encoder = createBase64ChunkEncoder({ alphabet: "base64url" });
  const base64 = encoder.update(chunk1) + encoder.update(chunk2) + encoder.end();
  
  // Any array, (async) generator, node stream or web ReadableStream
  const encoded = await base64EncodeChunks(file.stream());
  const bytes = await base64DecodeChunks(
    response.body!.pipeThrough(new TextDecoderStream())
  );
  
  // Resume later: 0 to 2 pending bytes (up to 4 characters for the decoder)
  const state = encoder.exportState();
  createBase64ChunkEncoder({ alphabet: "base64url", state });
  ```
  
  - They wrap the implementation selected for the runtime (native, Buffer or pure js) and add ~250B.
  - Each function is a separate export: `import { Base64 }` stays the same size.

## 0.6.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 28.0 kB | 14.6 kB | -48%   |
  | Download         | 28.2 kB | 26.0 kB | -8%    |
  
  The code is the same, and the size of your bundles doesn't change.

## 0.6.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 22.14.0 | 22.15.0 |
  | Chrome            | 109     | 116     |
  | Edge              | 156     | 156     |
  | Firefox           | 153     | 121     |
  | Safari            | 26.6    | 17.6    |
  | Safari on iOS     | 18.5    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -21 B over all the measured imports:
  
  | Import                          | Before | After  | Change |
  | ------------------------------- | ------ | ------ | ------ |
  | Only { Base64 } (index)         | 1794 B | 1786 B | -8 B   |
  | Only { Base64 } (index.browser) | 1371 B | 1369 B | -2 B   |
  | Only { Base64 } (index.default) | 1371 B | 1369 B | -2 B   |
  | Only { Base64 } (purejs)        | 1239 B | 1233 B | -6 B   |
  | Only { Base64 } (node22)        | 1132 B | 1133 B | +1 B   |
  | Only { Base64 } (atob)          | 930 B  | 926 B  | -4 B   |
  
  The other 2 measured imports keep their size.

## 0.5.0

### Minor Changes

- [#3027](https://github.com/belgattitude/httpx/pull/3027) [`d1dd718`](https://github.com/belgattitude/httpx/commit/d1dd718abd92cf01acf44677c68e1258adef8d12) Thanks [@belgattitude](https://github.com/belgattitude)! - Faster base64 decoding and encoding, same api, options and validation rules.
  
  - Node: decoding no longer scans the input with a regexp when no alphabet is specified, `Buffer` validates it through the decoded length (1.5x-2x faster on node 22-24, up to 1.8x on small inputs with node 25+). base64url encoding is native on node 22-24 (up to 2x).
  - Native `Uint8Array.fromBase64` (node 25+, bun, deno, browsers): base64url input is no longer rewritten to the standard alphabet before decoding (up to 1.5x faster).
  - Pure js (browsers without the native api): single pass decoder with inline validation (1.5x-3x faster) and an encoder writing 2 characters at a time (1.2x-1.4x faster).
  - Browsers without the native api now use the pure js decoder, faster than the previous `atob()` based one.
  - `Base64Atob` (`@httpx/encode/base64/base64.atob`) is deprecated, use `Base64` or `Base64Purejs` (faster on every runtime). It will be removed in the next major version.

## 0.4.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts

## 0.4.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change

## 0.4.0

### Minor Changes

- [#2831](https://github.com/belgattitude/httpx/pull/2831) [`c2a9501`](https://github.com/belgattitude/httpx/commit/c2a9501886237a38ffbbeca253028f390011059e) Thanks [@belgattitude](https://github.com/belgattitude)! - Rework base64: fastest implementation per runtime, native compatible options, `fromUint8Array()` / `toUint8Array()`
  
  - `Base64` picks the fastest implementation for the runtime: native `Uint8Array.fromBase64()` / `toBase64()` (node 25+, bun, deno, recent browsers), `Buffer` (node 22-24), optimized js encode and `atob()` decode otherwise.
  - New `fromUint8Array()` / `toUint8Array()` for binary data, `toUint8Array()` returns a `Uint8Array<ArrayBuffer>` (never a pooled `Buffer`).
  - New options, same as `Uint8Array.fromBase64()` / `toBase64()`: `alphabet` and `omitPadding` when encoding, `alphabet` and `lastChunkHandling` when decoding. New `fatal` option for `decode()` to throw on invalid utf-8.
  - Fix: a leading BOM (U+FEFF) is now preserved when decoding.
  - Faster pure js and `atob()` implementations (up to 15x on decode).
  
  Breaking changes:
  
  - Invalid input now throws an `Invalid Base64 input` error on every implementation (ie: node's `Buffer` used to silently return corrupted data).
  - `@httpx/encode/base64/base64.browser` renamed to `@httpx/encode/base64/base64.atob` (`Base64Browser` -> `Base64Atob`).
  - `@httpx/encode/base64/base64.nodejs` renamed to `@httpx/encode/base64/base64.node20` (`Base64NodeJs` -> `Base64Node20`).
  - Minimum TypeScript version is 5.7.

## 0.3.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23

## 0.3.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

## 0.2.2

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 0.2.1

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

## 0.2.0

### Minor Changes

- [#2694](https://github.com/belgattitude/httpx/pull/2694) [`f73db14`](https://github.com/belgattitude/httpx/commit/f73db1403560cbc26a07afd1bc9dd4134ab994eb) Thanks [@belgattitude](https://github.com/belgattitude)! - Build with tsdown (remove tsup)

## 0.1.8

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 0.1.7

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.1.6

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.1.5

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

## 0.1.4

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

## 0.1.3

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

## 0.1.2

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

## 0.1.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

## 0.1.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

## 0.0.5

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

## 0.0.4

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

## 0.0.3

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

## 0.0.2

### Patch Changes

- [#2127](https://github.com/belgattitude/httpx/pull/2127) [`5b2d5a4`](https://github.com/belgattitude/httpx/commit/5b2d5a439e348591a41958fa7169907e86a65e2d) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial base64

## 0.2.1

### Patch Changes

- [#2103](https://github.com/belgattitude/httpx/pull/2103) [`e4d256d`](https://github.com/belgattitude/httpx/commit/e4d256d5511c007cba6c12bdb153ed5c52f151d1) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix cjs inlining

## 0.2.0

### Minor Changes

- [#2101](https://github.com/belgattitude/httpx/pull/2101) [`e774441`](https://github.com/belgattitude/httpx/commit/e77444125a62954a779aca6b9797a4ecf56e716f) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix cjs imports by externalizing uint8array-extras

## 0.1.0

### Minor Changes

- [#2088](https://github.com/belgattitude/httpx/pull/2088) [`58ea168`](https://github.com/belgattitude/httpx/commit/58ea168357ac6cd80ba07fbf4b6afee85a7e8052) Thanks [@belgattitude](https://github.com/belgattitude)! - Add base64_urlsafe text encoding

- [#2088](https://github.com/belgattitude/httpx/pull/2088) [`58ea168`](https://github.com/belgattitude/httpx/commit/58ea168357ac6cd80ba07fbf4b6afee85a7e8052) Thanks [@belgattitude](https://github.com/belgattitude)! - Add typedoc documentation

- [#2088](https://github.com/belgattitude/httpx/pull/2088) [`58ea168`](https://github.com/belgattitude/httpx/commit/58ea168357ac6cd80ba07fbf4b6afee85a7e8052) Thanks [@belgattitude](https://github.com/belgattitude)! - Perf: cache text encoder instances

## 0.0.2

### Patch Changes

- [#1939](https://github.com/belgattitude/httpx/pull/1939) [`e13e727`](https://github.com/belgattitude/httpx/commit/e13e727e168982e0f6212eda7831db0bc637fbea) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial release for @httpx/compress
