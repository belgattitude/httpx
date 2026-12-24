---
"@httpx/jwt-verify": patch
---

Node.js 22.15.0 or later stays required. The build now targets `node22.15`. The dist files are checked for ES2024 syntax with es-check, and the browsers supported stay the ones of `.browserslistrc`. The README shows the new Node.js version.

Sizes, minified and brotlied (size-limit), with the updated build tools. They change by -64 B over all the measured imports:

| Import                                | Before  | After   | Change |
| ------------------------------------- | ------- | ------- | ------ |
| import { JwtVerifier } (ESM)          | 16195 B | 16154 B | -41 B  |
| import { OidcDiscoveryFetcher } (ESM) | 10188 B | 10165 B | -23 B  |
