---
"@httpx/stable-hash": patch
---

Requires Node.js 22.15.0 or later (was 20.19.0). The build now targets `node22.15`.

Browsers: `.browserslistrc` is now `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. It covers about 91% of users, from about 88%. The oldest versions supported are now Chrome 116, Edge 156, Firefox 121, Safari 17.6 and iOS 16.6, so older Firefox, Safari and iOS versions are supported. Chrome 109 and 110 no longer are: about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Every supported browser runs ES2023, and es-check verifies the dist files only use ES2023 syntax.

`sortArrayValues` uses `toSorted()`, and no longer copies an array it can't sort.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -28 B over all the measured imports:

| Import                        | Before | After | Change |
| ----------------------------- | ------ | ----- | ------ |
| Everything (ESM)              | 797 B  | 796 B | -1 B   |
| createStableKeyOrThrow (ESM)  | 466 B  | 461 B | -5 B   |
| createStableKey (ESM)         | 502 B  | 494 B | -8 B   |
| createStableHashOrThrow (ESM) | 640 B  | 635 B | -5 B   |
| createStableHash (ESM)        | 680 B  | 671 B | -9 B   |
