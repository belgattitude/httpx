# @httpx/treeu

## 0.9.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 5.3 kB  | 4.5 kB  | -15%   |
  | Download         | 11.3 kB | 11.2 kB | -1%    |
  
  The code is the same, and the size of your bundles doesn't change.
- Updated dependencies [[`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7)]:
  - @httpx/plain-object@2.5.1

## 0.9.0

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

### Patch Changes

- Updated dependencies [[`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19)]:
  - @httpx/plain-object@2.5.0

## 0.8.3

### Patch Changes

- [#3053](https://github.com/belgattitude/httpx/pull/3053) [`8f4762c`](https://github.com/belgattitude/httpx/commit/8f4762c8ca60a3f63796b055fa95aa88a4d78157) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix `FlatTreeWsMapper.fromTreeNodesOrThrow()` never ending, until the memory is exhausted, when the tree has a cycle. Duplicate ids are now detected while walking the tree, and throw the same `Duplicate unique id` error as before.
  
  It's also much faster on large trees: 200,000 nodes are converted in 50ms rather than several seconds.

- [#3054](https://github.com/belgattitude/httpx/pull/3054) [`f9b8dde`](https://github.com/belgattitude/httpx/commit/f9b8dde8272b33837f9b6d66154709f3f492db19) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix slow `FlatTreeWsMapper.toTreeNodes()` on deeply nested paths. The time was quadratic: a single path of 10,000 segments took more than 400ms, it now takes 3ms. The result is unchanged.

- [#3065](https://github.com/belgattitude/httpx/pull/3065) [`44914eb`](https://github.com/belgattitude/httpx/commit/44914eb247d151a18b8d51123023c8cf7d124826) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix `DfsTreeSearch.findOne()` never ending when the tree has a cycle and no node matches before it. The search is also faster on large trees.

## 0.8.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts
- Updated dependencies [[`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142)]:
  - @httpx/plain-object@2.4.2

## 0.8.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change
- Updated dependencies [[`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751)]:
  - @httpx/plain-object@2.4.1

## 0.8.0

### Minor Changes

- [#2917](https://github.com/belgattitude/httpx/pull/2917) [`1dec031`](https://github.com/belgattitude/httpx/commit/1dec031acaaf805c46dfc9f7eb9c3861207bc699) Thanks [@belgattitude](https://github.com/belgattitude)! - ESM only (drop CJS build).
  
  CommonJS code can still load the package with `require()` on Node 20.19+ / 22.12+ ([require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require)), bun and bundlers.
  
  Minimum node version raised to `>=20.19.0` (first 20.x release with unflagged `require(esm)`).

### Patch Changes

- Updated dependencies [[`1dec031`](https://github.com/belgattitude/httpx/commit/1dec031acaaf805c46dfc9f7eb9c3861207bc699)]:
  - @httpx/plain-object@2.4.0

## 0.7.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23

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
  - @httpx/plain-object@2.2.0

## 0.6.2

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

- Updated dependencies [[`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458), [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458)]:
  - @httpx/plain-object@2.1.12

## 0.6.1

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

- Updated dependencies [[`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac)]:
  - @httpx/plain-object@2.1.11

## 0.6.0

### Minor Changes

- [#2694](https://github.com/belgattitude/httpx/pull/2694) [`f73db14`](https://github.com/belgattitude/httpx/commit/f73db1403560cbc26a07afd1bc9dd4134ab994eb) Thanks [@belgattitude](https://github.com/belgattitude)! - Built with tsdown (remove tsup)

## 0.5.8

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

- Updated dependencies [[`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48), [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48), [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48)]:
  - @httpx/plain-object@2.1.8

## 0.5.7

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b)]:
  - @httpx/plain-object@2.1.7

## 0.5.6

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75)]:
  - @httpx/plain-object@2.1.6

## 0.5.5

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

- Updated dependencies [[`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee)]:
  - @httpx/plain-object@2.1.5

## 0.5.4

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

- Updated dependencies [[`af88ef3`](https://github.com/belgattitude/httpx/commit/af88ef335b3aec8ab7bdc97f48747535e5da8bb2), [`af88ef3`](https://github.com/belgattitude/httpx/commit/af88ef335b3aec8ab7bdc97f48747535e5da8bb2), [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c)]:
  - @httpx/plain-object@2.1.4

## 0.5.3

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

- Updated dependencies [[`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db)]:
  - @httpx/plain-object@2.1.3

## 0.5.2

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

- Updated dependencies [[`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22)]:
  - @httpx/plain-object@2.1.2

## 0.5.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

- Updated dependencies [[`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2)]:
  - @httpx/plain-object@2.1.1

## 0.5.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

### Patch Changes

- Updated dependencies [[`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b)]:
  - @httpx/plain-object@2.1.0

## 0.4.15

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

- Updated dependencies [[`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028)]:
  - @httpx/plain-object@2.0.9

## 0.4.14

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

- Updated dependencies [[`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a)]:
  - @httpx/plain-object@2.0.8

## 0.4.13

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

- Updated dependencies [[`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4)]:
  - @httpx/plain-object@2.0.7

## 0.4.12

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

- Updated dependencies [[`6b5c38e`](https://github.com/belgattitude/httpx/commit/6b5c38eda03d541c62a1cdf9ba298be5b75087e1)]:
  - @httpx/plain-object@2.0.6

## 0.4.11

### Patch Changes

- [#1861](https://github.com/belgattitude/httpx/pull/1861) [`ef8940e`](https://github.com/belgattitude/httpx/commit/ef8940ec444138720cf043784fdbac030ddfeb3c) Thanks [@belgattitude](https://github.com/belgattitude)! - Update browserslist minimums

  ```
  # Supported browsers
  defaults
  chrome >= 96
  firefox >= 90
  edge >= 19
  safari >= 14
  ios >= 14
  opera >= 90
  ```

## 0.4.10

### Patch Changes

- Updated dependencies [[`f6e8044`](https://github.com/belgattitude/httpx/commit/f6e80441c4c231aa3c754a19dfb2ef740f10876b), [`f6e8044`](https://github.com/belgattitude/httpx/commit/f6e80441c4c231aa3c754a19dfb2ef740f10876b)]:
  - @httpx/plain-object@2.0.5

## 0.4.9

### Patch Changes

- [#1524](https://github.com/belgattitude/httpx/pull/1524) [`a76d0ec`](https://github.com/belgattitude/httpx/commit/a76d0ec782f3483de13f9a626e59488fbdfecb38) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix FlatTreeWsMapper.toTreeNodes(), allow 'result' as a valid key name

- [#1524](https://github.com/belgattitude/httpx/pull/1524) [`a85186b`](https://github.com/belgattitude/httpx/commit/a85186bffb0f5a615e65e2c05f919b182d23ad80) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix FlatTreeWsMapper.toTreeNodes(), allow 'constructor' as a valid key name

## 0.4.8

### Patch Changes

- Updated dependencies [[`946f440`](https://github.com/belgattitude/httpx/commit/946f4400576ccc72f1b3c9fa140e84ea82e0e997)]:
  - @httpx/plain-object@2.0.4

## 0.4.7

### Patch Changes

- Updated dependencies [[`be1dbb3`](https://github.com/belgattitude/httpx/commit/be1dbb30bca671124f91de5714aadfc0a46789a0)]:
  - @httpx/plain-object@2.0.3

## 0.4.6

### Patch Changes

- [#1546](https://github.com/belgattitude/httpx/pull/1546) [`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa) Thanks [@belgattitude](https://github.com/belgattitude)! - Ensure CI tests on Clouflare workers and latest chrome (playwright)

- Updated dependencies [[`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa)]:
  - @httpx/plain-object@2.0.2

## 0.4.5

### Patch Changes

- Updated dependencies [[`d1a01e2`](https://github.com/belgattitude/httpx/commit/d1a01e2af290f9f5bc0f2357773616b39a9e048d)]:
  - @httpx/plain-object@2.0.1

## 0.4.4

### Patch Changes

- Updated dependencies [[`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b), [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b), [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b), [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b), [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b), [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b), [`4e1ecf4`](https://github.com/belgattitude/httpx/commit/4e1ecf4088664896e0d43ee765efa6f6b270054b)]:
  - @httpx/plain-object@2.0.0

## 0.4.3

### Patch Changes

- Updated dependencies [[`003cdb3`](https://github.com/belgattitude/httpx/commit/003cdb3f4e0ff00970ac00b56659a47a30f7358f)]:
  - @httpx/plain-object@1.2.0

## 0.4.2

### Patch Changes

- Updated dependencies [[`6bd5105`](https://github.com/belgattitude/httpx/commit/6bd5105190e290b84417a8b8fe535b3a3df9816b)]:
  - @httpx/plain-object@1.1.3

## 0.4.1

### Patch Changes

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactor based on linter updates

- Updated dependencies [[`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045), [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045)]:
  - @httpx/plain-object@1.1.2

## 0.4.0

### Minor Changes

- [#1393](https://github.com/belgattitude/httpx/pull/1393) [`53c5ff9`](https://github.com/belgattitude/httpx/commit/53c5ff9d242d47ca2d225ee9653b727c73f83be8) Thanks [@belgattitude](https://github.com/belgattitude)! - Next alpha version

## 0.3.0

### Minor Changes

- [#1391](https://github.com/belgattitude/httpx/pull/1391) [`131eb9d`](https://github.com/belgattitude/httpx/commit/131eb9dcad6cbde78831e42ff1cfcbde63cb6ace) Thanks [@belgattitude](https://github.com/belgattitude)! - Doc fixes

## 0.2.0

### Minor Changes

- [`f0227c3`](https://github.com/belgattitude/httpx/commit/f0227c3adedb22431a97f8e01b7b97c39e3108e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add toTreeNode in mapper

## 0.1.0

### Minor Changes

- [#1386](https://github.com/belgattitude/httpx/pull/1386) [`417adc6`](https://github.com/belgattitude/httpx/commit/417adc6537eb4679da576a1fb10d7fc6061bfd68) Thanks [@belgattitude](https://github.com/belgattitude)! - Alpha release

## 0.0.2

### Patch Changes

- [#1380](https://github.com/belgattitude/httpx/pull/1380) [`80e9cb6`](https://github.com/belgattitude/httpx/commit/80e9cb67c253ce41627ad41ab03a536864c179db) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial version of @httpx/treeu
