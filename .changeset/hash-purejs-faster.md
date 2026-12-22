---
"@httpx/hash": patch
---

Faster `@httpx/hash/xxhash-purejs`, with the same hashes and a slightly smaller bundle. Time per hash of an ascii string, compared to the previous version:

| String length      | Node 22 | Node 24 | Node 26 | Bun 1.5 |
| ------------------ | ------: | ------: | ------: | ------: |
| 16 characters      |     -5% |     -8% |    -13% |    -13% |
| 128 characters     |    -11% |     -5% |    -12% |     -9% |
| 4,000 characters   |    -42% |    -27% |    -29% |    -39% |
| 100,000 characters |    -44% |    -29% |    -33% |    -42% |

`@httpx/hash/xxhash` also uses it where wasm is blocked, ie: a strict CSP.
