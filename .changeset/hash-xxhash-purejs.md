---
"@httpx/hash": minor
---

Add a pure js xxHash64: `import { createXXHash64 } from "@httpx/hash/xxhash-purejs"`. Same api and same hashes as `@httpx/hash/xxhash-wasm`, but synchronous and without dependencies (~1.1kB). As fast as wasm on short strings, prefer wasm for long ones.
