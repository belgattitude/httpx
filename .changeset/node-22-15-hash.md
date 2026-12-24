---
"@httpx/hash": minor
---

New minimums: Node.js 22.15.0, down from 22.18.0, and browsers that run ES2023.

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
