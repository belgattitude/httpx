---
"@httpx/jwt-verify": patch
---

Node.js 22.15.0 or later stays required. The build now targets `node22.15`.

Chrome 109 and 110 are no longer supported: `.browserslistrc` adds `not chrome < 111`, about 0.5% of users. The supported browsers now all run ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -64 B over all the measured imports:

| Import                                | Before  | After   | Change |
| ------------------------------------- | ------- | ------- | ------ |
| import { JwtVerifier } (ESM)          | 16195 B | 16154 B | -41 B  |
| import { OidcDiscoveryFetcher } (ESM) | 10188 B | 10165 B | -23 B  |
