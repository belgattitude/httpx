---
"@httpx/hash": minor
---

Remove the `xxhash-wasm` peer dependency. `@httpx/hash/xxhash-wasm` is deprecated and now uses the implementation of `@httpx/hash/xxhash`: `await createXXHash64()` works as before and gives the same hashes. Its `getXXHashAPI` function and `XXHash64` class are removed (`XXHash64` remains as a type), use `createXXHash64()` instead.
