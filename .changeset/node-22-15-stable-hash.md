---
"@httpx/stable-hash": patch
---

Requires Node.js 22.15.0 or later (was 20.19.0). The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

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
