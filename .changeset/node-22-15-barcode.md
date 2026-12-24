---
"@httpx/barcode": minor
---

New minimums: Node.js 22.15.0 and browsers that run ES2023.

|                   | Before  | Now     |
| ----------------- | ------- | ------- |
| Node.js           | 22.12.0 | 22.15.0 |
| Chrome            | 109     | 116     |
| Edge              | 156     | 156     |
| Firefox           | 153     | 121     |
| Safari            | 26.6    | 17.6    |
| Safari on iOS     | 18.5    | 16.6    |
| JavaScript syntax | ES2022  | ES2023  |

Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.

The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -277 B over all the measured imports:

| Import | Before | After | Change |
| --- | --- | --- | --- |
| import { detectBarcodeType } (ESM) | 457 B | 443 B | -14 B |
| import { isGtin } (ESM) | 191 B | 189 B | -2 B |
| import { assertEan13 } (ESM) | 319 B | 296 B | -23 B |
| import { assertEan8, assertEan13, assertGtin, assertGtin14, assertUpcA } (ESM) | 388 B | 354 B | -34 B |
| import { normalizeGtin } (ESM) | 420 B | 416 B | -4 B |
| import { formatGtin } (ESM) | 332 B | 326 B | -6 B |
| import { assertNormalizedGtin } (ESM) | 555 B | 533 B | -22 B |
| import { isInStoreGtin } (ESM) | 502 B | 489 B | -13 B |
| import { parseGtin } (ESM) | 2817 B | 2792 B | -25 B |
| import { getGtinIssuer } (ESM) | 2848 B | 2808 B | -40 B |
| import { parseGtinOrThrow } (ESM) | 2924 B | 2899 B | -25 B |
| import { assertUpcE } (ESM) | 342 B | 326 B | -16 B |
| import { expandUpcE } (ESM) | 399 B | 383 B | -16 B |
| import { compressUpcA } (ESM) | 498 B | 481 B | -17 B |
| import { createGtinParser } (ESM) | 3074 B | 3054 B | -20 B |

The other 3 measured imports keep their size.
