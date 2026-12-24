---
"@httpx/memo-intl": patch
---

Requires Node.js 22.15.0 or later (was 22.12.0). The build now targets `node22.15`.

The `.browserslistrc` is aligned with the other packages: `> 0.28%` (it was `> 0.10%`), `not ios <= 15` and `not chrome < 111`. Chrome 103 to 110 and Safari 16.6 are no longer supported: it covers about 87% of users, from about 94%. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -13 B over all the measured imports:

| Import           | Before | After  | Change |
| ---------------- | ------ | ------ | ------ |
| Everything (ESM) | 1146 B | 1136 B | -10 B  |
| MIntl (ESM)      | 1036 B | 1033 B | -3 B   |
