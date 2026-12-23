---
"@httpx/treeu": patch
---

Fix slow `FlatTreeWsMapper.toTreeNodes()` on deeply nested paths. The time was quadratic: a single path of 10,000 segments took more than 400ms, it now takes 3ms. The result is unchanged.
