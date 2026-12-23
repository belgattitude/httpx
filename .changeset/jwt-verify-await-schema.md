---
"@httpx/jwt-verify": patch
---

Fix `safeParse()` skipping the schema validation when the schema is async and its result isn't an instance of the global `Promise` (i.e. promises of another realm, or a polyfill replacing `Promise`). The token was accepted with its unvalidated payload.

Sync and async schemas of zod and valibot weren't affected in a standard environment. The verification of the signature, the issuer, the expiry and the audience (when configured) is unchanged.
