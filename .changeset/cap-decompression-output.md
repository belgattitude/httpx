---
"@httpx/compress": minor
---

Limit the decompressed size to 200 MiB by default, to protect against decompression bombs. It applies to `Decompressor`, `BrotliDecompressor` and `ZstdDecompressor`: above the limit, `fromUint8Array()` and `fromEncodedString()` stop and reject.

Use the new `maxOutputLength` option to change the limit (in bytes), or `false` to disable it for data you trust:

```typescript
new Decompressor("gzip", { maxOutputLength: 8 * 1024 * 1024 });
new Decompressor("gzip", { maxOutputLength: false });
```

The speed is unchanged.
