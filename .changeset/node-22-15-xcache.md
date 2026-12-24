---
"@httpx/xcache": minor
---

New minimums: Node.js 22.15.0 and browsers that run ES2023.

|                   | Before | Now     |
| ----------------- | ------ | ------- |
| Node.js           | 22.0.0 | 22.15.0 |
| Chrome            | 109    | 116     |
| Edge              | 156    | 156     |
| Firefox           | 153    | 121     |
| Safari            | 26.6   | 17.6    |
| Safari on iOS     | 18.5   | 16.6    |
| JavaScript syntax | ES2023 | ES2023  |

Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.

The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).

`toSorted()`, already used to order the tags, is now supported by every browser of `.browserslistrc`. Chrome 109 and 110 lacked it.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -53 B over all the measured imports:

| Import                            | Before | After  | Change |
| --------------------------------- | ------ | ------ | ------ |
| import { XMemCache } (ESM)        | 4772 B | 4762 B | -10 B  |
| import { createHonoXCache } (ESM) | 8377 B | 8334 B | -43 B  |

The other 3 measured imports keep their size.
