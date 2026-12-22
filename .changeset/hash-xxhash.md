---
"@httpx/hash": minor
---

Add `import { createXXHash64 } from "@httpx/hash/xxhash"`: the most performant xxHash64 is chosen automatically for the platform. It's wasm (inlined, or from a `.wasm` file in Cloudflare Workers), the native hash in Bun (>= 1.3.0), or pure js where wasm is blocked. The hasher has the same methods and gives the same hashes as the one of `@httpx/hash/xxhash-wasm`, but `createXXHash64()` is synchronous and has no dependencies (~1.8kB).

Faster than `@httpx/hash/xxhash-wasm`:

| String length      | Node 26 | Bun 1.5 (native) |
| ------------------ | ------: | ---------------: |
| 16 characters      |    1.8x |             1.7x |
| 128 characters     |    1.5x |             1.7x |
| 1,000 characters   |   1.25x |            1.45x |
| 100,000 characters |   1.05x |            1.25x |
