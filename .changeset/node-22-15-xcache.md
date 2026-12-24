---
"@httpx/xcache": patch
---

Requires Node.js 22.15.0 or later (was 22). The build now targets `node22.15`.

Browsers: `.browserslistrc` is now `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. It covers about 91% of users, from about 88%. The oldest versions supported are now Chrome 116, Edge 156, Firefox 121, Safari 17.6 and iOS 16.6, so older Firefox, Safari and iOS versions are supported. Chrome 109 and 110 no longer are: about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Every supported browser runs ES2023, and es-check verifies the dist files only use ES2023 syntax.

`toSorted()`, already used to order the tags, is now supported by every browser of `.browserslistrc`. Chrome 109 and 110 lacked it.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -53 B over all the measured imports:

| Import                            | Before | After  | Change |
| --------------------------------- | ------ | ------ | ------ |
| import { XMemCache } (ESM)        | 4772 B | 4762 B | -10 B  |
| import { createHonoXCache } (ESM) | 8377 B | 8334 B | -43 B  |

The other 3 measured imports keep their size.
