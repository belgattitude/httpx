---
"@httpx/plain-object": patch
---

Requires Node.js 22.15.0 or later (was 20.19.0). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes are unchanged (size-limit, minified and brotlied).
