---
"@httpx/stable-hash": patch
---

Requires Node.js 22.15.0 or later (was 20.19.0). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -15 B over all the measured imports:

| Import                        | Before | After | Change |
| ----------------------------- | ------ | ----- | ------ |
| Everything (ESM)              | 797 B  | 798 B | +1 B   |
| createStableKeyOrThrow (ESM)  | 466 B  | 462 B | -4 B   |
| createStableKey (ESM)         | 502 B  | 499 B | -3 B   |
| createStableHashOrThrow (ESM) | 640 B  | 638 B | -2 B   |
| createStableHash (ESM)        | 680 B  | 673 B | -7 B   |
