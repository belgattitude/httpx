---
"@httpx/xcache": patch
---

Export the `SupportedCacheValues` type, to fix the TS2883 error ("The inferred type of ... cannot be named") in projects generating declarations and exporting the result of `createCacheFn()`, or a destructured `runAsync`.
