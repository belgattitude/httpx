# @httpx/md5

## 1.3.0

### Minor Changes

- [#3146](https://github.com/belgattitude/httpx/pull/3146) [`c72eecf`](https://github.com/belgattitude/httpx/commit/c72eecf7b56ebfbc5f8977bc5fa86404184edb2d) Thanks [@belgattitude](https://github.com/belgattitude)! - Add chunked and resumable hashing, for files, uploads and streams. The hashes are the same as `md5()` and `node:crypto`.
  
  ```typescript
  import {
    createMd5Hasher,
    createResumableMd5Hasher,
    md5FromChunks,
  } from "@httpx/md5";
  
  // Feed Uint8Array chunks, native node:crypto on node and bun
  const hasher = createMd5Hasher();
  hasher.update(chunk1).update(chunk2);
  hasher.digest(); // hex string, the hasher can keep going
  
  // Any array, (async) generator, node stream or web ReadableStream
  const hash = await md5FromChunks(file.stream());
  
  // Save the progress (24 to 87 bytes) and continue later, elsewhere
  const state = createResumableMd5Hasher().update(part1).exportState();
  createResumableMd5Hasher(state).update(part2).digest();
  ```
  
  - Each function is a separate export: `import { md5 }` stays the same size (~1.27kB in browsers, ~115B on node).
  - `update()` only accepts a `Uint8Array`: encode strings first, ie: with `TextEncoder`.

- [#3146](https://github.com/belgattitude/httpx/pull/3146) [`c72eecf`](https://github.com/belgattitude/httpx/commit/c72eecf7b56ebfbc5f8977bc5fa86404184edb2d) Thanks [@belgattitude](https://github.com/belgattitude)! - `md5()` is faster on long and unicode strings in browsers and other runtimes without `node:crypto`. The hashes are the same.
  
  Strings longer than 64 characters or with non-ascii characters are now encoded to utf-8 bytes before hashing, instead of being converted to a binary string. Pure js, Node 26, compared to v1.2:
  
  | String  | 8 chars | 64 chars | 690 chars |  4kB | 1MB |
  | ------- | ------: | -------: | --------: | ---: | --: |
  | ascii   |     ~1x |     1.1x |      1.7x | 6.6x | 15x |
  | unicode |    1.3x |       3x |      5.3x | 5.9x | 10x |
  
  - Ascii strings up to 64 characters are still hashed without encoding them, at about the same speed.
  - `import { md5 }` is slightly smaller: ~1.27kB in browsers (was ~1.28kB).

## 1.2.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 15.9 kB | 14.7 kB | -8%    |
  | Download         | 11.8 kB | 11.8 kB | -1%    |
  
  The code is the same, and the size of your bundles doesn't change.

## 1.2.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before | Now     |
  | ----------------- | ------ | ------- |
  | Node.js           | 20.9.0 | 22.15.0 |
  | Chrome            | 109    | 116     |
  | Edge              | 156    | 156     |
  | Firefox           | 153    | 121     |
  | Safari            | 26.6   | 17.6    |
  | Safari on iOS     | 18.5   | 16.6    |
  | JavaScript syntax | ES2022 | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -4 B over all the measured imports:
  
  | Import                           | Before | After  | Change |
  | -------------------------------- | ------ | ------ | ------ |
  | import { md5 } from '@httpx/md5' | 1291 B | 1287 B | -4 B   |
  
  The other 1 measured imports keep their size.

## 1.1.3

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts

## 1.1.2

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change

## 1.1.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23

## 1.1.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Use native implementation on deno

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

## 1.0.5

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 1.0.4

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

## 1.0.3

### Patch Changes

- [#2675](https://github.com/belgattitude/httpx/pull/2675) [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5) Thanks [@belgattitude](https://github.com/belgattitude)! - Update benchmarks

## 1.0.2

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 1.0.1

### Patch Changes

- [#2671](https://github.com/belgattitude/httpx/pull/2671) [`9f9897b`](https://github.com/belgattitude/httpx/commit/9f9897b75bf9122d98b94980ce3a619e19e67984) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix documentation

## 1.0.0

### Major Changes

- [#2669](https://github.com/belgattitude/httpx/pull/2669) [`65b9657`](https://github.com/belgattitude/httpx/commit/65b9657da2cc2c8bfada8033a168e06fbdac72a9) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial @httpx/md5 release
