---
"@httpx/json-api": patch
---

Requires Node.js 22.15.0 or later (was 22.14). The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -12 B over all the measured imports:

| Import           | Before | After | Change |
| ---------------- | ------ | ----- | ------ |
| Everything (ESM) | 955 B  | 943 B | -12 B  |
