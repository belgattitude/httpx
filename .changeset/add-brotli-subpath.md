---
"@httpx/compress": minor
---

Add opt-in `@httpx/compress/brotli` subpath (`BrotliCompressor`, `BrotliDecompressor`, `isBrotliSupported`). Uses `CompressionStream('brotli')` when available, otherwise `node:zlib`, and exports only for the `node`, `bun` and `deno` conditions. `BrotliCompressor` accepts an optional `quality`. The main entry is unchanged and remains browser-safe.
