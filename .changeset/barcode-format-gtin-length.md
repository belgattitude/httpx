---
"@httpx/barcode": patch
---

Fix `formatGtin()` accepting any target length at runtime. An unsupported length returned an invalid GTIN, or exhausted the memory when very large. It now returns `null` unless the length is 8, 12, 13 or 14.
