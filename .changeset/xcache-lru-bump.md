---
"@httpx/xcache": minor
---

Depends on the next `@httpx/lru` minor, the typed arrays based `TimeLruCache` (about 45% less memory per cached entry on Node, and faster `get` and `set`). No API change. The `@httpx/lru` range moves to the new minor, which is not satisfied by the previous 0.x one.

Bundle size grew slightly: `XMemCache` about 4.57 kB and `createHonoXCache` about 7.96 kB (minified and brotlied).
