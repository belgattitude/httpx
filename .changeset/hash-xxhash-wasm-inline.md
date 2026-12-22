---
"@httpx/hash": minor
---

Add an inlined wasm xxHash64: `import { createXXHash64 } from "@httpx/hash/xxhash-wasm-inline"`. Same api and same hashes as `@httpx/hash/xxhash-wasm`, but synchronous and without dependencies (~1.8kB). Uses the native hash in Bun (>= 1.3.0), a `.wasm` file in Cloudflare Workers, and falls back to pure js where wasm is blocked.
