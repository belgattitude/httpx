---
"@httpx/hash": minor
---

Add `import { createXXHash64 } from "@httpx/hash/xxhash"`: the most performant xxHash64 is chosen automatically for the platform. It's wasm (inlined, or from a `.wasm` file in Cloudflare Workers), the native hash in Bun (>= 1.3.0), or pure js where wasm is blocked. Same api and same hashes as `@httpx/hash/xxhash-wasm`, but synchronous and without dependencies (~1.8kB).
