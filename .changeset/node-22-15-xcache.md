---
"@httpx/xcache": patch
---

Requires Node.js 22.15.0 or later (was 22). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -48 B over all the measured imports:

| Import                            | Before | After  | Change |
| --------------------------------- | ------ | ------ | ------ |
| import { XMemCache } (ESM)        | 4772 B | 4762 B | -10 B  |
| import { createHonoXCache } (ESM) | 8377 B | 8339 B | -38 B  |

The other 3 measured imports keep their size.
