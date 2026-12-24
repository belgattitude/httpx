---
"@httpx/dsn-parser": patch
---

Requires Node.js 22.15.0 or later (was 20.19.0). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -30 B over all the measured imports:

| Import              | Before | After  | Change |
| ------------------- | ------ | ------ | ------ |
| Everything (ESM)    | 1162 B | 1141 B | -21 B  |
| Only parseDsn (ESM) | 806 B  | 797 B  | -9 B   |
