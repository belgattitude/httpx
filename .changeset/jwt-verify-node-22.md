---
"@httpx/jwt-verify": minor
---

Require Node.js 22.15.0 or later.

`ky` 2, used to fetch the OIDC discovery document, already requires Node.js 22: the previous `>=20.9.0` in `engines` was wrong. Node.js 20 is end-of-life, and the CI tests Node.js 22, 24 and 26.

Also fix the bundle sizes in the README: ~16.2kB for `JwtVerifier` and ~10.2kB for `OidcDiscoveryFetcher`. Most of it comes from `ky` (~9.6kB) and, in `JwtVerifier`, from `jose` (~6.3kB). See #3086.
