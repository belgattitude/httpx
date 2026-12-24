---
"@httpx/hash": patch
---

Requires Node.js 22.15.0 or later, like the other packages (was 22.18.0, which no feature needed). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -100 B over all the measured imports:

| Import                        | Before | After  | Change |
| ----------------------------- | ------ | ------ | ------ |
| import rapidhash-purejs (ESM) | 1090 B | 1089 B | -1 B   |
| import rapidhash (ESM)        | 1945 B | 1919 B | -26 B  |
| import xxhash-purejs (ESM)    | 1144 B | 1125 B | -19 B  |
| import xxhash-wasm (ESM)      | 1820 B | 1781 B | -39 B  |
| import xxhash (ESM)           | 1787 B | 1772 B | -15 B  |
