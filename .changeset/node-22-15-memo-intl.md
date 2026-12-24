---
"@httpx/memo-intl": patch
---

Requires Node.js 22.15.0 or later (was 22.12.0). The build now targets `node22.15`.

Browsers: `.browserslistrc` is now `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`, like the other packages. It was `> 0.10%`, with `Firefox ESR` and `not ios <= 15.6`. It covers about 91% of users, from about 94%: Chrome 103 to 115, Edge 119 to 155, Firefox 115 to 120 and Safari 16.6 to 17.5 are no longer supported. The oldest versions supported are now Chrome 116, Edge 156, Firefox 121, Safari 17.6 and iOS 16.6. Every supported browser runs ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -13 B over all the measured imports:

| Import           | Before | After  | Change |
| ---------------- | ------ | ------ | ------ |
| Everything (ESM) | 1146 B | 1136 B | -10 B  |
| MIntl (ESM)      | 1036 B | 1033 B | -3 B   |
