---
"@httpx/assert": patch
---

Requires Node.js 22.15.0 or later (was 20). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -2 B over all the measured imports:

| Import                       | Before | After  | Change |
| ---------------------------- | ------ | ------ | ------ |
| Everything (ESM)             | 1609 B | 1608 B | -1 B   |
| Only assertPlainObject (ESM) | 437 B  | 436 B  | -1 B   |

The other 3 measured imports keep their size.
