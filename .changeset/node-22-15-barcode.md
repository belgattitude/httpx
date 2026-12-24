---
"@httpx/barcode": patch
---

Requires Node.js 22.15.0 or later (was 22.12.0). The build now targets `node22.15`.

Browsers: `.browserslistrc` is now `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. It covers about 91% of users, from about 88%. The oldest versions supported are now Chrome 116, Edge 156, Firefox 121, Safari 17.6 and iOS 16.6, so older Firefox, Safari and iOS versions are supported. Chrome 109 and 110 no longer are: about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Every supported browser runs ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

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
