---
"@httpx/xcache": patch
---

Fix the `Vary` header of the middlewares being lost in `createHonoXCache()` responses. With a middleware setting `Vary: Cookie`, the response only had `Vary: Accept-Encoding` (or only `Vary: Cookie`, depending on how it was set): a CDN or a proxy could serve the response of a user to another one.

The `Vary` of the middlewares, of the `headers` option and `Accept-Encoding` are now merged, without duplicates. `Vary: *` is preserved.
