---
"@httpx/md5": patch
---

Requires Node.js 22.15.0 or later (was 20.9.0). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -4 B over all the measured imports:

| Import                           | Before | After  | Change |
| -------------------------------- | ------ | ------ | ------ |
| import { md5 } from '@httpx/md5' | 1291 B | 1287 B | -4 B   |

The other 1 measured imports keep their size.
