---
"@httpx/lru": minor
---

`TimeLruCache` now stores its entries in typed arrays instead of linked node objects: about 45% less memory per entry on Node (35% on Bun) and up to 2x faster there. The public API is unchanged, except that `maxSize` must now fit in a signed 32-bit integer. Size grew by about 200 B (986 B brotlied).
