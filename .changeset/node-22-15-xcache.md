---
"@httpx/xcache": patch
---

Requires Node.js 22.15.0 or later (was 22). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

`toSorted()`, already used to order the tags, is now supported by every browser of `.browserslistrc`. Chrome 109 and 110 lacked it.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -53 B over all the measured imports:

| Import                            | Before | After  | Change |
| --------------------------------- | ------ | ------ | ------ |
| import { XMemCache } (ESM)        | 4772 B | 4762 B | -10 B  |
| import { createHonoXCache } (ESM) | 8377 B | 8334 B | -43 B  |

The other 3 measured imports keep their size.
