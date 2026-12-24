---
"@httpx/stable-hash": minor
---

New minimums: Node.js 22.15.0 and browsers that run ES2023.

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

`sortArrayValues` uses `toSorted()`, and no longer copies an array it can't sort.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -28 B over all the measured imports:

| Import                        | Before | After | Change |
| ----------------------------- | ------ | ----- | ------ |
| Everything (ESM)              | 797 B  | 796 B | -1 B   |
| createStableKeyOrThrow (ESM)  | 466 B  | 461 B | -5 B   |
| createStableKey (ESM)         | 502 B  | 494 B | -8 B   |
| createStableHashOrThrow (ESM) | 640 B  | 635 B | -5 B   |
| createStableHash (ESM)        | 680 B  | 671 B | -9 B   |
