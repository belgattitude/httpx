---
"@httpx/compress": patch
---

Requires Node.js 22.15.0 or later (was 20). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -8 B over all the measured imports:

| Import                             | Before | After  | Change |
| ---------------------------------- | ------ | ------ | ------ |
| Only { Decompressor } (ESM)        | 1766 B | 1762 B | -4 B   |
| { Decompressor, Compressor } (ESM) | 1878 B | 1874 B | -4 B   |

The other 1 measured imports keep their size.
