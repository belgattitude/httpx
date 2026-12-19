---
"@httpx/compress": minor
---

Add opt-in `@httpx/compress/zstd` subpath (`ZstdCompressor`, `ZstdDecompressor`, `isZstdSupported`). Uses `CompressionStream('zstd')` when available (bun), otherwise `node:zlib`. The main entry is unchanged and remains browser-safe. `ZstdCompressor` accepts an optional `level`.
