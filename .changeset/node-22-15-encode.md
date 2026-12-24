---
"@httpx/encode": patch
---

Requires Node.js 22.15.0 or later (was 22.14.0). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -21 B over all the measured imports:

| Import                          | Before | After  | Change |
| ------------------------------- | ------ | ------ | ------ |
| Only { Base64 } (index)         | 1794 B | 1786 B | -8 B   |
| Only { Base64 } (index.browser) | 1371 B | 1369 B | -2 B   |
| Only { Base64 } (index.default) | 1371 B | 1369 B | -2 B   |
| Only { Base64 } (purejs)        | 1239 B | 1233 B | -6 B   |
| Only { Base64 } (node20)        | 1132 B | 1133 B | +1 B   |
| Only { Base64 } (atob)          | 930 B  | 926 B  | -4 B   |

The other 2 measured imports keep their size.
