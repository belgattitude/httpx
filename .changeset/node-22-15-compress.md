---
"@httpx/compress": patch
---

Requires Node.js 22.15.0 or later (was 20). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -8 B over all the measured imports:

| Import                             | Before | After  | Change |
| ---------------------------------- | ------ | ------ | ------ |
| Only { Decompressor } (ESM)        | 1766 B | 1762 B | -4 B   |
| { Decompressor, Compressor } (ESM) | 1878 B | 1874 B | -4 B   |

The other 1 measured imports keep their size.
