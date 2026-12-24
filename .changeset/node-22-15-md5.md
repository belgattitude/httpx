---
"@httpx/md5": patch
---

Requires Node.js 22.15.0 or later (was 20.9.0). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -4 B over all the measured imports:

| Import                           | Before | After  | Change |
| -------------------------------- | ------ | ------ | ------ |
| import { md5 } from '@httpx/md5' | 1291 B | 1287 B | -4 B   |

The other 1 measured imports keep their size.
