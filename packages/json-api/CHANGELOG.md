# @httpx/json-api

## 0.10.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before | After  | Change |
  | ---------------- | ------ | ------ | ------ |
  | JavaScript files | 2.7 kB | 2.2 kB | -18%   |
  | Download         | 6.5 kB | 6.5 kB | -1%    |
  
  The code is the same, and the size of your bundles doesn't change.
- Updated dependencies [[`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7)]:
  - @httpx/exception@4.3.1

## 0.10.0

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
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -12 B over all the measured imports:
  
  | Import           | Before | After | Change |
  | ---------------- | ------ | ----- | ------ |
  | Everything (ESM) | 955 B  | 943 B | -12 B  |

### Patch Changes

- Updated dependencies [[`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19)]:
  - @httpx/exception@4.3.0

## 0.9.3

### Patch Changes

- [#3080](https://github.com/belgattitude/httpx/pull/3080) [`f2bd687`](https://github.com/belgattitude/httpx/commit/f2bd687a802b2fe01171b32e5b43f4aca13741c7) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix `title` being `undefined` in the errors created by `JsonApiErrorFactory` from any other error than an `HttpException`, i.e. `new Error("...")`.
  
  With a status below 500, the title is the message of the error. Otherwise it's `Server error`: the message of an unexpected error can contain internal details, i.e. the address of a database. The message of an `HttpException` is always used, as before.

## 0.9.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts
- Updated dependencies [[`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142)]:
  - @httpx/exception@4.2.2

## 0.9.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change
- Updated dependencies [[`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751)]:
  - @httpx/exception@4.2.1

## 0.9.0

### Minor Changes

- [#2848](https://github.com/belgattitude/httpx/pull/2848) [`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21) Thanks [@belgattitude](https://github.com/belgattitude)! - ESM only (drop CJS) and require node >= 22.14.
  
  CommonJS code can still load it with `require()` (see [require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require)), bun and bundlers. The `main`, `module` and `types` fields are removed, the package is only reachable through its `exports` map.

### Patch Changes

- Updated dependencies [[`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21), [`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21), [`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21)]:
  - @httpx/exception@4.1.0

## 0.8.2

### Patch Changes

- Updated dependencies [[`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae), [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae), [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae)]:
  - @httpx/exception@4.0.0

## 0.8.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23
- Updated dependencies [[`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007)]:
  - @httpx/exception@3.2.1

## 0.8.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

- Updated dependencies [[`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7)]:
  - @httpx/exception@3.2.0

## 0.7.2

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

- Updated dependencies [[`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458), [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458)]:
  - @httpx/exception@3.1.12

## 0.7.1

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

- Updated dependencies [[`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac)]:
  - @httpx/exception@3.1.11

## 0.7.0

### Minor Changes

- [#2694](https://github.com/belgattitude/httpx/pull/2694) [`f73db14`](https://github.com/belgattitude/httpx/commit/f73db1403560cbc26a07afd1bc9dd4134ab994eb) Thanks [@belgattitude](https://github.com/belgattitude)! - Built with tsdown (remove tsup)

## 0.6.8

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

- Updated dependencies [[`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48)]:
  - @httpx/exception@3.1.9

## 0.6.7

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b)]:
  - @httpx/exception@3.1.8

## 0.6.6

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75)]:
  - @httpx/exception@3.1.7

## 0.6.5

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

- Updated dependencies [[`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee)]:
  - @httpx/exception@3.1.6

## 0.6.4

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

- Updated dependencies [[`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c)]:
  - @httpx/exception@3.1.5

## 0.6.3

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

- Updated dependencies [[`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db)]:
  - @httpx/exception@3.1.4

## 0.6.2

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

- Updated dependencies [[`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22)]:
  - @httpx/exception@3.1.3

## 0.6.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

- Updated dependencies [[`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2)]:
  - @httpx/exception@3.1.2

## 0.6.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

### Patch Changes

- Updated dependencies [[`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b)]:
  - @httpx/exception@3.1.0

## 0.5.28

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

- Updated dependencies [[`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028)]:
  - @httpx/exception@3.0.15

## 0.5.27

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

- Updated dependencies [[`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a)]:
  - @httpx/exception@3.0.14

## 0.5.26

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

- Updated dependencies [[`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4)]:
  - @httpx/exception@3.0.13

## 0.5.25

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
  - @httpx/exception@3.0.12

## 0.5.24

### Patch Changes

- [#1546](https://github.com/belgattitude/httpx/pull/1546) [`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa) Thanks [@belgattitude](https://github.com/belgattitude)! - Ensure CI tests on Clouflare workers and latest chrome (playwright)

- Updated dependencies [[`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa)]:
  - @httpx/exception@3.0.11

## 0.5.23

### Patch Changes

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactor based on linter updates

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Make static methods readonly

- Updated dependencies [[`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045)]:
  - @httpx/exception@3.0.10

## 0.5.22

### Patch Changes

- Updated dependencies [[`36733f0`](https://github.com/belgattitude/httpx/commit/36733f06ef1278a362933c0c4c56e7d6ea9bceca)]:
  - @httpx/exception@3.0.9

## 0.5.21

### Patch Changes

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add git url prefix in package.json

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove unecessary default condition from exports

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add publint after arethetypeswrong checks

- Updated dependencies [[`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7), [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7), [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7)]:
  - @httpx/exception@3.0.8

## 0.5.20

### Patch Changes

- Updated dependencies [[`f6d0479`](https://github.com/belgattitude/httpx/commit/f6d04791f94b43db7335cf1665e60e57e2a89345)]:
  - @httpx/exception@3.0.7

## 0.5.19

### Patch Changes

- [#1154](https://github.com/belgattitude/httpx/pull/1154) [`6a52be7`](https://github.com/belgattitude/httpx/commit/6a52be772efd39c8270f26993d718b180d726539) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using esbuild 0.20.2

- Updated dependencies [[`6a52be7`](https://github.com/belgattitude/httpx/commit/6a52be772efd39c8270f26993d718b180d726539)]:
  - @httpx/exception@3.0.6

## 0.5.18

### Patch Changes

- Updated dependencies [[`a006c93`](https://github.com/belgattitude/httpx/commit/a006c93fe9b34d09c642f68669028353b986b218)]:
  - @httpx/exception@3.0.5

## 0.5.17

### Patch Changes

- Updated dependencies [[`ab3767f`](https://github.com/belgattitude/httpx/commit/ab3767fb70810e6a9d36a6467c6acc2708008796)]:
  - @httpx/exception@3.0.4

## 0.5.16

### Patch Changes

- Updated dependencies [[`8ab0e1a`](https://github.com/belgattitude/httpx/commit/8ab0e1aa4d3fae9a897c89cd34c5cd386395c9ac)]:
  - @httpx/exception@3.0.3

## 0.5.15

### Patch Changes

- [`28687e1`](https://github.com/belgattitude/httpx/commit/28687e16e42019d3d9f7fb1d5d6180a87a2b3324) Thanks [@belgattitude](https://github.com/belgattitude)! - Release with npm provenance

- Updated dependencies [[`28687e1`](https://github.com/belgattitude/httpx/commit/28687e16e42019d3d9f7fb1d5d6180a87a2b3324)]:
  - @httpx/exception@3.0.2

## 0.5.14

### Patch Changes

- [#877](https://github.com/belgattitude/httpx/pull/877) [`e329bcd`](https://github.com/belgattitude/httpx/commit/e329bcd54a5daa4eafb8a9e95117eb2bc07cad1a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add npm provenance to releases

- Updated dependencies [[`e329bcd`](https://github.com/belgattitude/httpx/commit/e329bcd54a5daa4eafb8a9e95117eb2bc07cad1a)]:
  - @httpx/exception@3.0.1

## 0.5.13

### Patch Changes

- [#875](https://github.com/belgattitude/httpx/pull/875) [`b6e2941`](https://github.com/belgattitude/httpx/commit/b6e2941134fcc3de7cde6666067f202f8b6de408) Thanks [@belgattitude](https://github.com/belgattitude)! - Update to rollup 4.9.4

- Updated dependencies [[`5ea92c1`](https://github.com/belgattitude/httpx/commit/5ea92c121c8eed646c3a75a432baf1c2eee1ce44), [`b6e2941`](https://github.com/belgattitude/httpx/commit/b6e2941134fcc3de7cde6666067f202f8b6de408), [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14), [`62332de`](https://github.com/belgattitude/httpx/commit/62332deb1c9d1b66d6a366602d60df23eb62ea69), [`62332de`](https://github.com/belgattitude/httpx/commit/62332deb1c9d1b66d6a366602d60df23eb62ea69), [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14), [`62332de`](https://github.com/belgattitude/httpx/commit/62332deb1c9d1b66d6a366602d60df23eb62ea69), [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14), [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14), [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14), [`c65e11a`](https://github.com/belgattitude/httpx/commit/c65e11a310a704d5b22f7df8e6de866efd525d80)]:
  - @httpx/exception@3.0.0

## 0.5.12

### Patch Changes

- [#858](https://github.com/belgattitude/httpx/pull/858) [`76fd8dc`](https://github.com/belgattitude/httpx/commit/76fd8dc1500125534033845029144ddc091a74a7) Thanks [@belgattitude](https://github.com/belgattitude)! - Release with no changes

- Updated dependencies [[`76fd8dc`](https://github.com/belgattitude/httpx/commit/76fd8dc1500125534033845029144ddc091a74a7)]:
  - @httpx/exception@2.6.4

## 0.5.11

### Patch Changes

- [#856](https://github.com/belgattitude/httpx/pull/856) [`ef4e8c7`](https://github.com/belgattitude/httpx/commit/ef4e8c765c7e63efe38b569385b99cc69bc7f05f) Thanks [@belgattitude](https://github.com/belgattitude)! - Build against browserslist

## 0.5.10

### Patch Changes

- Updated dependencies [[`b418b0b`](https://github.com/belgattitude/httpx/commit/b418b0b8dc914abe3dda3a9893bd0cba1db87560), [`f01defc`](https://github.com/belgattitude/httpx/commit/f01defc16e0f539cb8bbadd95ef2ab25ea1c1601)]:
  - @httpx/exception@2.6.3

## 0.5.9

### Patch Changes

- Updated dependencies [[`e17f083`](https://github.com/belgattitude/httpx/commit/e17f0836c4759c0fec29b2beb0c5c46b55a045a4)]:
  - @httpx/exception@2.6.2

## 0.5.8

### Patch Changes

- [#832](https://github.com/belgattitude/httpx/pull/832) [`321957a`](https://github.com/belgattitude/httpx/commit/321957a9eced15ff132c2ab18789bc4bcde9ff95) Thanks [@belgattitude](https://github.com/belgattitude)! - esbuild updated to 0.19.11 to fix a potential typeScript-specific class transform edge case

- Updated dependencies [[`9d4dd98`](https://github.com/belgattitude/httpx/commit/9d4dd980ea57b99f4697191ac5b2d8d55adcb406), [`321957a`](https://github.com/belgattitude/httpx/commit/321957a9eced15ff132c2ab18789bc4bcde9ff95)]:
  - @httpx/exception@2.6.1

## 0.5.7

### Patch Changes

- Updated dependencies [[`77cd15b`](https://github.com/belgattitude/httpx/commit/77cd15b89fb3d88f1f60babffdaf76e8fa516bf1), [`77cd15b`](https://github.com/belgattitude/httpx/commit/77cd15b89fb3d88f1f60babffdaf76e8fa516bf1), [`77cd15b`](https://github.com/belgattitude/httpx/commit/77cd15b89fb3d88f1f60babffdaf76e8fa516bf1)]:
  - @httpx/exception@2.6.0

## 0.5.6

### Patch Changes

- [#795](https://github.com/belgattitude/httpx/pull/795) [`ca13c91`](https://github.com/belgattitude/httpx/commit/ca13c91f5bae5778debc2fec09aea0b774275f89) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix isPlainObject in edge-runtime

## 0.5.5

### Patch Changes

- Updated dependencies [[`b004243`](https://github.com/belgattitude/httpx/commit/b004243a97cca2df472e97114cfdf1cbd03cb1a6)]:
  - @httpx/exception@2.5.7

## 0.5.4

### Patch Changes

- Updated dependencies [[`39ec1d5`](https://github.com/belgattitude/httpx/commit/39ec1d525d63db3d9e0400689e73f9c32eed91ed)]:
  - @httpx/exception@2.5.6

## 0.5.3

### Patch Changes

- Updated dependencies [[`4e2b795`](https://github.com/belgattitude/httpx/commit/4e2b795a69914f22d01a5137ce38e9fb39e40ed7)]:
  - @httpx/exception@2.5.5

## 0.5.2

### Patch Changes

- Updated dependencies [[`d76a2f9`](https://github.com/belgattitude/httpx/commit/d76a2f9692fcc1083ebdfff3342b91fa30179a6f)]:
  - @httpx/exception@2.5.4

## 0.5.1

### Patch Changes

- [#724](https://github.com/belgattitude/httpx/pull/724) [`8d02a2a`](https://github.com/belgattitude/httpx/commit/8d02a2a516aaf42ff5e002889938c6282c862b47) Thanks [@belgattitude](https://github.com/belgattitude)! - Optimize code thanks to eslint unicorn plugin

- Updated dependencies [[`8d02a2a`](https://github.com/belgattitude/httpx/commit/8d02a2a516aaf42ff5e002889938c6282c862b47)]:
  - @httpx/exception@2.5.3

## 0.5.0

### Minor Changes

- [#719](https://github.com/belgattitude/httpx/pull/719) [`bae6ce0`](https://github.com/belgattitude/httpx/commit/bae6ce05a85822b0ec4658b679e82ce4efa9222f) Thanks [@belgattitude](https://github.com/belgattitude)! - Move to esm first (dual esm/cjs) is still supported

### Patch Changes

- [#719](https://github.com/belgattitude/httpx/pull/719) [`bae6ce0`](https://github.com/belgattitude/httpx/commit/bae6ce05a85822b0ec4658b679e82ce4efa9222f) Thanks [@belgattitude](https://github.com/belgattitude)! - Upgrade tsup to 7.3 and build with esbuild 0.19.3

- Updated dependencies [[`bae6ce0`](https://github.com/belgattitude/httpx/commit/bae6ce05a85822b0ec4658b679e82ce4efa9222f)]:
  - @httpx/exception@2.5.2

## 0.4.6

### Patch Changes

- Updated dependencies [[`92343d2`](https://github.com/belgattitude/httpx/commit/92343d2ef30678cfdb0edd29b8fc2a492b91ec58)]:
  - @httpx/exception@2.5.1

## 0.4.5

### Patch Changes

- Updated dependencies [[`a6a63e1`](https://github.com/belgattitude/httpx/commit/a6a63e174af87f04eaf105a6e45c2ef56fc64ade), [`a6a63e1`](https://github.com/belgattitude/httpx/commit/a6a63e174af87f04eaf105a6e45c2ef56fc64ade)]:
  - @httpx/exception@2.5.0

## 0.4.4

### Patch Changes

- Updated dependencies [[`9d1d248`](https://github.com/belgattitude/httpx/commit/9d1d2484828906559f192ab337b645032c257518)]:
  - @httpx/exception@2.4.0

## 0.4.3

### Patch Changes

- Updated dependencies [[`6872abb`](https://github.com/belgattitude/httpx/commit/6872abbc7d51eca4eae85e66fadef334ef16763d), [`6872abb`](https://github.com/belgattitude/httpx/commit/6872abbc7d51eca4eae85e66fadef334ef16763d)]:
  - @httpx/exception@2.3.0

## 0.4.2

### Patch Changes

- Updated dependencies [[`81311de`](https://github.com/belgattitude/httpx/commit/81311de622f84fadc381394f840318cbd542a68e)]:
  - @httpx/exception@2.2.0

## 0.4.1

### Patch Changes

- Updated dependencies [[`6eab016`](https://github.com/belgattitude/httpx/commit/6eab0169ccb0049da158fd9e24a645011a84e275)]:
  - @httpx/exception@2.1.1

## 0.4.0

### Minor Changes

- [#532](https://github.com/belgattitude/httpx/pull/532) [`cfe1808`](https://github.com/belgattitude/httpx/commit/cfe180848a01e94ff475c2d27bdf1c9d3c007a2f) Thanks [@belgattitude](https://github.com/belgattitude)! - Lint with typescript/eslint v6 strict

### Patch Changes

- Updated dependencies [[`cfe1808`](https://github.com/belgattitude/httpx/commit/cfe180848a01e94ff475c2d27bdf1c9d3c007a2f)]:
  - @httpx/exception@2.1.0

## 0.3.2

### Patch Changes

- Updated dependencies [[`58ea021`](https://github.com/belgattitude/httpx/commit/58ea021a8126622b1b37d1045c48d1fa45029753), [`58ea021`](https://github.com/belgattitude/httpx/commit/58ea021a8126622b1b37d1045c48d1fa45029753), [`58ea021`](https://github.com/belgattitude/httpx/commit/58ea021a8126622b1b37d1045c48d1fa45029753)]:
  - @httpx/exception@2.0.0

## 0.3.1

### Patch Changes

- [#505](https://github.com/belgattitude/httpx/pull/505) [`6dbbf43`](https://github.com/belgattitude/httpx/commit/6dbbf4302de24157cdc73a6179b64e1611c1db55) Thanks [@belgattitude](https://github.com/belgattitude)! - Transpile from es2020 to es2019 to widen browser support

## 0.3.0

### Minor Changes

- [#501](https://github.com/belgattitude/httpx/pull/501) [`eb2c363`](https://github.com/belgattitude/httpx/commit/eb2c363fc4eef1bf66df9843bddf779fc95d26f8) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix type exports

## 0.2.4

### Patch Changes

- [#487](https://github.com/belgattitude/httpx/pull/487) [`b5c1845`](https://github.com/belgattitude/httpx/commit/b5c1845fbb8d025592f47a463310f5aa2b1ad83e) Thanks [@belgattitude](https://github.com/belgattitude)! - Add missing JsonApiErrorFactory export

## 0.2.3

### Patch Changes

- [#482](https://github.com/belgattitude/httpx/pull/482) [`5337e61`](https://github.com/belgattitude/httpx/commit/5337e6135a41497341c6a3b1653a9641508d4142) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve typecheck strictness

- Updated dependencies [[`5337e61`](https://github.com/belgattitude/httpx/commit/5337e6135a41497341c6a3b1653a9641508d4142)]:
  - @httpx/exception@1.8.3

## 0.2.2

### Patch Changes

- [#475](https://github.com/belgattitude/httpx/pull/475) [`5cbc564`](https://github.com/belgattitude/httpx/commit/5cbc564595a12dc87a07ed5a3bcc4e42f1b671f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix release

## 0.2.1

### Patch Changes

- [#473](https://github.com/belgattitude/httpx/pull/473) [`b7db5b5`](https://github.com/belgattitude/httpx/commit/b7db5b5bbd806444f38b13571e03cd4edefaba69) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix publishing

## 0.2.0

### Minor Changes

- [#471](https://github.com/belgattitude/httpx/pull/471) [`cf186a4`](https://github.com/belgattitude/httpx/commit/cf186a41dc1e95a1f34a9428e411a3d00dbba2e0) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial and experimental json-api helpers
