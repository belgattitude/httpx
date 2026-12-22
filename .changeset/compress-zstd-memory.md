---
"@httpx/compress": patch
---

Fix the memory used by `ZstdCompressor` with high levels: node wasn't given the size of the input, and level 22 could allocate several GB for a small string on node 22. It's also faster, and the compressed data remains compatible.
