---
"@httpx/compress": patch
---

<!-- coderabbit-ai-generated:v1 -->

Limit decompression output to 64 MiB per call by default. Use the `maxOutputLength` constructor option to set a different finite byte limit for gzip, deflate, Brotli, or Zstandard decompression. Both binary and encoded string methods reject output above the limit.
