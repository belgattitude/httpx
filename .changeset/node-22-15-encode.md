---
"@httpx/encode": patch
---

Requires Node.js 22.15.0 or later (was 22.14.0). The build now targets `node22.15`.

Browsers: `.browserslistrc` is now `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. It covers about 91% of users, from about 88%. The oldest versions supported are now Chrome 116, Edge 156, Firefox 121, Safari 17.6 and iOS 16.6, so older Firefox, Safari and iOS versions are supported. Chrome 109 and 110 no longer are: about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Every supported browser runs ES2023, and es-check verifies the dist files only use ES2023 syntax.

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
