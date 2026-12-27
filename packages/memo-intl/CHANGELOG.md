# @httpx/memo-intl

## 2.3.2

### Patch Changes

- Updated dependencies [[`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea), [`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea)]:
  - @httpx/lru@0.22.0

## 2.3.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 7.5 kB  | 2.5 kB  | -67%   |
  | Download         | 18.3 kB | 17.7 kB | -3%    |
  
  The code is the same, and the size of your bundles doesn't change.
- Updated dependencies [[`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7)]:
  - @httpx/lru@0.21.1

## 2.3.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 22.12.0 | 22.15.0 |
  | Chrome            | 103     | 116     |
  | Edge              | 119     | 156     |
  | Firefox           | 115     | 121     |
  | Safari            | 16.6    | 17.6    |
  | Safari on iOS     | 16.6    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 103 to 115, Edge 119 to 155, Firefox 115 to 120 and Safari 16.6 to 17.5 are no longer supported: the `.browserslistrc` of `@httpx/memo-intl` was broader than the other packages' (`> 0.10%`), and is now the same. The browsers cover about 91% of users, from about 94%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -13 B over all the measured imports:
  
  | Import           | Before | After  | Change |
  | ---------------- | ------ | ------ | ------ |
  | Everything (ESM) | 1146 B | 1136 B | -10 B  |
  | MIntl (ESM)      | 1036 B | 1033 B | -3 B   |

### Patch Changes

- Updated dependencies [[`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19)]:
  - @httpx/lru@0.21.0

## 2.2.1

### Patch Changes

- Updated dependencies [[`7856762`](https://github.com/belgattitude/httpx/commit/785676205d1136054279c310be8057d6da26b0ee)]:
  - @httpx/lru@0.20.0

## 2.2.0

### Minor Changes

- [#3010](https://github.com/belgattitude/httpx/pull/3010) [`062e642`](https://github.com/belgattitude/httpx/commit/062e6426d00615687412f30b0c1c534dae1626f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Depends on the next `@httpx/lru` minor, the typed arrays based `TimeLruCache` (about 45% less memory per cached entry on Node, and faster `get` and `set`). No API change. The `@httpx/lru` range moves to the new minor, which is not satisfied by the previous 0.x one.

### Patch Changes

- Updated dependencies [[`062e642`](https://github.com/belgattitude/httpx/commit/062e6426d00615687412f30b0c1c534dae1626f7)]:
  - @httpx/lru@0.19.0

## 2.1.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts
- Updated dependencies [[`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142)]:
  - @httpx/lru@0.18.2

## 2.1.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change
- Updated dependencies [[`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751)]:
  - @httpx/lru@0.18.1

## 2.1.0

### Minor Changes

- [#2931](https://github.com/belgattitude/httpx/pull/2931) [`b42ed35`](https://github.com/belgattitude/httpx/commit/b42ed35f81ffc0a66e4f2bf64ada6c61faf8b45e) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `createMIntl` and `getOrCreateMIntl`, recommend the factory over `MIntl`.
  
  - `createMIntl(options?)` creates an independent instance with its own LRU cache (now the recommended way).
  - `getOrCreateMIntl(name?, options?)` returns a named instance stored on `globalThis`. The first call sets its options; later calls with different options log a warning (except when `NODE_ENV` is `production`).
  - New memoized constructors: `DisplayNames` and `DurationFormat` (`Intl.DurationFormat` requires Node 23+).
  - Behavior change: `MIntl` is now the `"default"` `globalThis` instance, shared by every copy of the library in the process, and its LRU size is 50 (was 100). Use `createMIntl({ lru: { maxSize: 100 } })` to keep the previous size.
  - Library authors should use a private `createMIntl()` instance rather than `MIntl` to avoid competing with the app's cache.
  - Docs: cached instances mostly hold native ICU memory (from ~1 KB for a `NumberFormat` to ~30 KB for a `DateTimeFormat` on Node), so size `maxSize` to the locale/options combinations you actually use.
  
  See the [upgrade guide](https://github.com/belgattitude/httpx/blob/main/packages/memo-intl/UPGRADE.md).
  
  ```typescript
  import { createMIntl, getOrCreateMIntl } from "@httpx/memo-intl";
  
  const intl = createMIntl({ lru: { maxSize: 200 } });
  const sharedIntl = getOrCreateMIntl("@my-scope/my-lib", {
    lru: { maxSize: 10 },
  });
  ```

## 2.0.0

### Major Changes

- [#2910](https://github.com/belgattitude/httpx/pull/2910) [`0d7f260`](https://github.com/belgattitude/httpx/commit/0d7f2604474774f76cb4d175c21f326365497b2c) Thanks [@belgattitude](https://github.com/belgattitude)! - Breaking: ESM only, the CJS build is removed and the minimum Node version is now 22.12 (`require(esm)` still works on Node >= 22.12).

### Patch Changes

- Updated dependencies [[`299eff1`](https://github.com/belgattitude/httpx/commit/299eff171833d5e7cc2caa2f1bd88e3251eb875d), [`0d7f260`](https://github.com/belgattitude/httpx/commit/0d7f2604474774f76cb4d175c21f326365497b2c)]:
  - @httpx/lru@0.18.0

## 1.5.3

### Patch Changes

- Updated dependencies [[`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd)]:
  - @httpx/lru@0.17.0

## 1.5.2

### Patch Changes

- Updated dependencies [[`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a)]:
  - @httpx/lru@0.16.0

## 1.5.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23
- Updated dependencies [[`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007)]:
  - @httpx/lru@0.15.1

## 1.5.0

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
  - @httpx/lru@0.15.0

## 1.4.13

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

- Updated dependencies [[`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458), [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458)]:
  - @httpx/lru@0.14.1

## 1.4.12

### Patch Changes

- Updated dependencies [[`4536b07`](https://github.com/belgattitude/httpx/commit/4536b07f768df9b391af9872e2a7ef17e7031474)]:
  - @httpx/lru@0.14.0

## 1.4.11

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

- Updated dependencies [[`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac), [`bf7d1ae`](https://github.com/belgattitude/httpx/commit/bf7d1ae5a8038d0207f7cb390e799f1c07ebf8ef)]:
  - @httpx/lru@0.13.4

## 1.4.10

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Build with tsdown, removed tsup

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

- Updated dependencies [[`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48)]:
  - @httpx/lru@0.13.1

## 1.4.9

### Patch Changes

- Updated dependencies [[`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748)]:
  - @httpx/lru@0.13.0

## 1.4.8

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b)]:
  - @httpx/lru@0.12.4

## 1.4.7

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75)]:
  - @httpx/lru@0.12.3

## 1.4.6

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

- Updated dependencies [[`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee)]:
  - @httpx/lru@0.12.2

## 1.4.5

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

- Updated dependencies [[`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c)]:
  - @httpx/lru@0.12.1

## 1.4.4

### Patch Changes

- Updated dependencies [[`6c2486e`](https://github.com/belgattitude/httpx/commit/6c2486e082cdeacee0969a359213570aef512a04)]:
  - @httpx/lru@0.12.0

## 1.4.3

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

- Updated dependencies [[`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db)]:
  - @httpx/lru@0.11.5

## 1.4.2

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

- Updated dependencies [[`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22)]:
  - @httpx/lru@0.11.4

## 1.4.1

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

- Updated dependencies [[`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2)]:
  - @httpx/lru@0.11.3

## 1.4.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

### Patch Changes

- Updated dependencies [[`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b)]:
  - @httpx/lru@0.11.0

## 1.3.5

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

- Updated dependencies [[`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028)]:
  - @httpx/lru@0.10.1

## 1.3.4

### Patch Changes

- Updated dependencies [[`31dd527`](https://github.com/belgattitude/httpx/commit/31dd527a6139a555951278060c3c8c38fffbc157)]:
  - @httpx/lru@0.10.0

## 1.3.3

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

## 1.3.2

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

- Updated dependencies [[`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4)]:
  - @httpx/lru@0.9.2

## 1.3.1

### Patch Changes

- Updated dependencies [[`7169124`](https://github.com/belgattitude/httpx/commit/71691247feb901db5912353de54d23bd3362d0e9), [`7169124`](https://github.com/belgattitude/httpx/commit/71691247feb901db5912353de54d23bd3362d0e9)]:
  - @httpx/lru@0.9.1

## 1.3.0

### Minor Changes

- [#2124](https://github.com/belgattitude/httpx/pull/2124) [`165173e`](https://github.com/belgattitude/httpx/commit/165173ee28d64b0dc4de9a60da3c8f77603affd6) Thanks [@belgattitude](https://github.com/belgattitude)! - Support more Intl constructors

  ### Locale

  [MDN: Intl.Locale](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Locale)

  ```typescript
  import { MIntl } from "@httpx/memo-intl";

  const locale = MIntl.Locale("fr-FR", { caseFirst: "lower" });
  console.log(locale.language); // "fr"
  ```

  ### Collator

  [MDN: Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)

  ```typescript
  import { MIntl } from "@httpx/memo-intl";

  const collator = MIntl.Collator("de", { sensitivity: "base" });
  console.log(["Z", "a", "z", "ä"].sort(collator.compare));
  ```

  ### RelativeTimeFormat

  [MDN: Intl.RelativeTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat)

  ```typescript
  import { MIntl } from "@httpx/memo-intl";

  const rtf = MIntl.RelativeTimeFormat("en", { style: "short" });
  console.log(rtf.format(3, "month")); // e.g. "in 3 mos."
  ```

  ### ListFormat

  [MDN: Intl.ListFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/ListFormat)

  ```typescript
  import { MIntl } from "@httpx/memo-intl";

  const listFormatter = MIntl.ListFormat("en", {
    style: "long",
    type: "conjunction",
  });
  console.log(listFormatter.format(["Red", "Green", "Blue"]));
  ```

  ### PluralRules

  [MDN: Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules)

  ```typescript
  import { MIntl } from "@httpx/memo-intl";

  const pr = MIntl.PluralRules("en-US", { type: "cardinal" });
  console.log(pr.select(1)); // "one"
  ```

  ### Segmenter

  [MDN: Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter)

  ```typescript
  import { MIntl } from "@httpx/memo-intl";

  const segmenter = MIntl.Segmenter("fr", { granularity: "word" });
  const result = segmenter.segment("Bonjour le monde");
  console.log([...result].map(({ segment }) => segment));
  ```

## 1.2.7

### Patch Changes

- Updated dependencies [[`065fdeb`](https://github.com/belgattitude/httpx/commit/065fdeb1e34c40aedeb1570dec90a54f8c2e77c5)]:
  - @httpx/lru@0.9.0

## 1.2.6

### Patch Changes

- Updated dependencies [[`14896bd`](https://github.com/belgattitude/httpx/commit/14896bd805c35dbb37e0fd61ff5c30cfabdb22b4)]:
  - @httpx/lru@0.8.1

## 1.2.5

### Patch Changes

- Updated dependencies [[`5d4f74c`](https://github.com/belgattitude/httpx/commit/5d4f74c89031e1900eaa29dd415d5b247a3a0fff), [`5d4f74c`](https://github.com/belgattitude/httpx/commit/5d4f74c89031e1900eaa29dd415d5b247a3a0fff), [`801602f`](https://github.com/belgattitude/httpx/commit/801602fddc19f298f254c2d55684afe3b7a6a8fb)]:
  - @httpx/lru@0.8.0

## 1.2.4

### Patch Changes

- Updated dependencies [[`68e7ebe`](https://github.com/belgattitude/httpx/commit/68e7ebef40f7182365676b3a21f99e398b93dd78), [`68e7ebe`](https://github.com/belgattitude/httpx/commit/68e7ebef40f7182365676b3a21f99e398b93dd78), [`68e7ebe`](https://github.com/belgattitude/httpx/commit/68e7ebef40f7182365676b3a21f99e398b93dd78)]:
  - @httpx/lru@0.7.0

## 1.2.3

### Patch Changes

- Updated dependencies [[`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02), [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02), [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02), [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02), [`2bf1642`](https://github.com/belgattitude/httpx/commit/2bf164234c128c8c47bf708f66084e9403015a02)]:
  - @httpx/lru@0.6.0

## 1.2.2

### Patch Changes

- Updated dependencies [[`0ace180`](https://github.com/belgattitude/httpx/commit/0ace180551519c3af7cd4e6b2779569954ff51c2), [`0ace180`](https://github.com/belgattitude/httpx/commit/0ace180551519c3af7cd4e6b2779569954ff51c2), [`0ace180`](https://github.com/belgattitude/httpx/commit/0ace180551519c3af7cd4e6b2779569954ff51c2), [`a0b2c12`](https://github.com/belgattitude/httpx/commit/a0b2c12948f26000d40f36f6e0bb0dc70c89e5eb)]:
  - @httpx/lru@0.5.0

## 1.2.1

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
  - @httpx/lru@0.4.1

## 1.2.0

### Minor Changes

- [#1868](https://github.com/belgattitude/httpx/pull/1868) [`9677ae3`](https://github.com/belgattitude/httpx/commit/9677ae38f2d97f4913fbec6542272cd82f7059ca) Thanks [@belgattitude](https://github.com/belgattitude)! - Now 30x faster than non memoized constructors (was 20x before)

  Now using [@httpx/lru](https://github.com/belgattitude/httpx/tree/main/packages/lru#readme) instead of [quick-lru](https://github.com/sindresorhus/quick-lru)

  Previously

  ```
    With memoization `MIntl.NumberFormatter()` - bench/m-intl.bench.ts > MIntl benchmarks
      21.64x faster than Without memoization `new Intl.NumberFormatter()`
  ```

  Now

  ```
    With memoization `MIntl.NumberFormatter()` - bench/m-intl.number-formatter.bench.ts > MIntl NumberFormatter benchmarks
      32.18x faster than Without memoization `new Intl.NumberFormatter()`
  ```

- [#1868](https://github.com/belgattitude/httpx/pull/1868) [`9677ae3`](https://github.com/belgattitude/httpx/commit/9677ae38f2d97f4913fbec6542272cd82f7059ca) Thanks [@belgattitude](https://github.com/belgattitude)! - Reduce size from 1.2Kb to 900B by using @httpx/lru

  Now using [@httpx/lru](https://github.com/belgattitude/httpx/tree/main/packages/lru#readme) instead of [quick-lru](https://github.com/sindresorhus/quick-lru)

## 1.1.3

### Patch Changes

- [#1546](https://github.com/belgattitude/httpx/pull/1546) [`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa) Thanks [@belgattitude](https://github.com/belgattitude)! - Ensure CI tests on Clouflare workers and latest chrome (playwright)

## 1.1.2

### Patch Changes

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactor based on linter updates

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactor to simplify cache conditions

## 1.1.1

### Patch Changes

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add git url prefix in package.json

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove unecessary default condition from exports

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add publint after arethetypeswrong checks

## 1.1.0

### Minor Changes

- [#1275](https://github.com/belgattitude/httpx/pull/1275) [`bd35900`](https://github.com/belgattitude/httpx/commit/bd35900b4a57c27f0aa15dd32cd833fcadff23ed) Thanks [@belgattitude](https://github.com/belgattitude)! - Add MIntl.cache to get stats or clear the lru

## 1.0.0

### Major Changes

- [#1255](https://github.com/belgattitude/httpx/pull/1255) [`a37e9e9`](https://github.com/belgattitude/httpx/commit/a37e9e9335cb6288c0abc72634591ac8d2e654cf) Thanks [@belgattitude](https://github.com/belgattitude)! - Add support for Intl.DateTimeFormatter

## 0.2.0

### Minor Changes

- [#1253](https://github.com/belgattitude/httpx/pull/1253) [`fe460a9`](https://github.com/belgattitude/httpx/commit/fe460a95838470c8439d0e39fe74e38be8fb7c90) Thanks [@belgattitude](https://github.com/belgattitude)! - Add LRU to limit the number of cached instances (50 by default)

## 0.1.0

### Minor Changes

- [#1251](https://github.com/belgattitude/httpx/pull/1251) [`a921f6a`](https://github.com/belgattitude/httpx/commit/a921f6aadd70009de8e491c1a98efeb8c6338ecb) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve performance and bundle size

## 0.0.2

### Patch Changes

- [#1246](https://github.com/belgattitude/httpx/pull/1246) [`8bbf027`](https://github.com/belgattitude/httpx/commit/8bbf02771150329e7d50fea2ac8755ab54dc6ecb) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial @httpx/memo-intl utility
