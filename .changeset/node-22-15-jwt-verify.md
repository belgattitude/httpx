---
"@httpx/jwt-verify": patch
---

Node.js 22.15.0 or later stays required. The build now targets `node22.15`.

Browsers: `.browserslistrc` is now `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. It covers about 91% of users, from about 88%. The oldest versions supported are now Chrome 116, Edge 156, Firefox 121, Safari 17.6 and iOS 16.6, so older Firefox, Safari and iOS versions are supported. Chrome 109 and 110 no longer are: about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Every supported browser runs ES2023, and es-check verifies the dist files only use ES2023 syntax.

The README shows the new Node.js version and browser coverage.

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -64 B over all the measured imports:

| Import                                | Before  | After   | Change |
| ------------------------------------- | ------- | ------- | ------ |
| import { JwtVerifier } (ESM)          | 16195 B | 16154 B | -41 B  |
| import { OidcDiscoveryFetcher } (ESM) | 10188 B | 10165 B | -23 B  |
