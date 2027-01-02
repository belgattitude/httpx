# @httpx/compress

## 0.8.2

### Patch Changes

- Updated dependencies [[`c72eecf`](https://github.com/belgattitude/httpx/commit/c72eecf7b56ebfbc5f8977bc5fa86404184edb2d)]:
  - @httpx/encode@0.7.0

## 0.8.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 16.9 kB | 11.4 kB | -32%   |
  | Download         | 18.3 kB | 17.5 kB | -4%    |
  
  The code is the same, and the size of your bundles doesn't change.
- Updated dependencies [[`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7)]:
  - @httpx/encode@0.6.1

## 0.8.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before | Now     |
  | ----------------- | ------ | ------- |
  | Node.js           | 20.0.0 | 22.15.0 |
  | Chrome            | 109    | 116     |
  | Edge              | 156    | 156     |
  | Firefox           | 153    | 121     |
  | Safari            | 26.6   | 17.6    |
  | Safari on iOS     | 18.5   | 16.6    |
  | JavaScript syntax | ES2022 | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -8 B over all the measured imports:
  
  | Import                             | Before | After  | Change |
  | ---------------------------------- | ------ | ------ | ------ |
  | Only { Decompressor } (ESM)        | 1766 B | 1762 B | -4 B   |
  | { Decompressor, Compressor } (ESM) | 1878 B | 1874 B | -4 B   |
  
  The other 1 measured imports keep their size.

### Patch Changes

- Updated dependencies [[`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19)]:
  - @httpx/encode@0.6.0

## 0.7.0

### Minor Changes

- [#3067](https://github.com/belgattitude/httpx/pull/3067) [`aef6c84`](https://github.com/belgattitude/httpx/commit/aef6c8476a7193fc01be0cfe3830331b89fb02bc) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Limit the decompressed size to 200 MiB by default, to protect against decompression bombs. It applies to `Decompressor`, `BrotliDecompressor` and `ZstdDecompressor`: above the limit, `fromUint8Array()` and `fromEncodedString()` stop and reject.
  
  Use the new `maxOutputLength` option to change the limit (in bytes), or `false` to disable it for data you trust:
  
  ```typescript
  new Decompressor("gzip", { maxOutputLength: 8 * 1024 * 1024 });
  new Decompressor("gzip", { maxOutputLength: false });
  ```
  
  The speed is unchanged.

## 0.6.2

### Patch Changes

- [#3042](https://github.com/belgattitude/httpx/pull/3042) [`3b66682`](https://github.com/belgattitude/httpx/commit/3b66682d8c57f01748c56248908d5bd6e4f537b3) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix the memory used by `ZstdCompressor` with high levels: node wasn't given the size of the input, and level 22 could allocate several GB for a small string on node 22. It's also faster, and the compressed data remains compatible.

## 0.6.1

### Patch Changes

- Updated dependencies [[`d1dd718`](https://github.com/belgattitude/httpx/commit/d1dd718abd92cf01acf44677c68e1258adef8d12)]:
  - @httpx/encode@0.5.0

## 0.6.0

### Minor Changes

- [#3007](https://github.com/belgattitude/httpx/pull/3007) [`98a671c`](https://github.com/belgattitude/httpx/commit/98a671ca2410a5886afd8479a9aab0abbf8555c5) Thanks [@belgattitude](https://github.com/belgattitude)! - Add opt-in `@httpx/compress/brotli` subpath (`BrotliCompressor`, `BrotliDecompressor`, `isBrotliSupported`). Uses `CompressionStream('brotli')` when available, otherwise `node:zlib`, and exports only for the `node`, `bun` and `deno` conditions. `BrotliCompressor` accepts an optional `quality`. The main entry is unchanged and remains browser-safe.

- [#3002](https://github.com/belgattitude/httpx/pull/3002) [`7aec830`](https://github.com/belgattitude/httpx/commit/7aec830fec85fc4fbb14d092f42bca427b816364) Thanks [@belgattitude](https://github.com/belgattitude)! - Add opt-in `@httpx/compress/zstd` subpath (`ZstdCompressor`, `ZstdDecompressor`, `isZstdSupported`). Uses `CompressionStream('zstd')` when available (bun), otherwise `node:zlib`. The main entry is unchanged and remains browser-safe. `ZstdCompressor` accepts an optional `level`.

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts
- Updated dependencies [[`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142)]:
  - @httpx/encode@0.4.2

## 0.5.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change
- Updated dependencies [[`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751)]:
  - @httpx/encode@0.4.1

## 0.5.0

### Minor Changes

- [#2836](https://github.com/belgattitude/httpx/pull/2836) [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae) Thanks [@belgattitude](https://github.com/belgattitude)! - ESM only (drop CJS) and replace `uint8array-extras` by `@httpx/encode` for base64 encoding.
  
  Base64 decoding is up to 3.5x faster, `@httpx/encode` picks the fastest implementation per runtime (native `Uint8Array.fromBase64()` / `toBase64()` or `Buffer`):
  
  | Runtime    | `toEncodedString()` | `fromEncodedString()` |
  | ---------- | ------------------: | --------------------: |
  | Node 24.21 |           up to +7% |          3.1x to 3.5x |
  | Node 26.10 |          +6% to +9% |          3.1x to 3.4x |
  | Bun 1.4.3  |          +4% to +9% |          1.4x to 1.5x |
  
  > Gzip and deflate, base64 and base64_urlsafe, on a 3.31 MB text compressed to 1.07 MB. Compression dominates `toEncodedString()`, the base64 gain shows on `fromEncodedString()`.

## 0.4.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Bump runtime dependencies (jose ^6.2.12, ky ^2.2.0, uint8array-extras ^1.6.0)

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

## 0.3.14

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 0.3.13

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

## 0.3.12

### Patch Changes

- [#2675](https://github.com/belgattitude/httpx/pull/2675) [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5) Thanks [@belgattitude](https://github.com/belgattitude)! - Build with tsdown instead of tsup

## 0.3.11

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 0.3.10

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.3.9

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 0.3.8

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

## 0.3.7

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

## 0.3.6

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

## 0.3.5

### Patch Changes

- [#2482](https://github.com/belgattitude/httpx/pull/2482) [`e4eae87`](https://github.com/belgattitude/httpx/commit/e4eae87f118ea6f0fbd46611e4dd2697b8adf9a1) Thanks [@belgattitude](https://github.com/belgattitude)! - Base64 perf improvements by using "uint8array-extras:^1.5.0"

  See: https://github.com/sindresorhus/uint8array-extras/releases/tag/v1.5.0

## 0.3.4

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

## 0.3.3

### Patch Changes

- [#2455](https://github.com/belgattitude/httpx/pull/2455) [`bef8cfa`](https://github.com/belgattitude/httpx/commit/bef8cfa6c0b3110ab28244119f439dfc086b9458) Thanks [@belgattitude](https://github.com/belgattitude)! - Update uint8-array-extras to latest

## 0.3.2

### Patch Changes

- [#2434](https://github.com/belgattitude/httpx/pull/2434) [`eb09668`](https://github.com/belgattitude/httpx/commit/eb0966865e27885ade11d46bb533be3223eb4176) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix missing dep on uint8_array_extras

## 0.3.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

## 0.3.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

## 0.2.4

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

## 0.2.3

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

## 0.2.2

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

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
