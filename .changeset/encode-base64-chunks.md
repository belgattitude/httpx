---
"@httpx/encode": minor
---

Add chunked base64 encoding and decoding, for files, uploads and streams. The output and the errors are the same as `Base64.fromUint8Array()` and `Base64.toUint8Array()` of all the data at once.

```typescript
import {
  base64DecodeChunks,
  base64EncodeChunks,
  createBase64ChunkDecoder,
  createBase64ChunkEncoder,
} from "@httpx/encode";

// Feed chunks, concatenate the outputs
const encoder = createBase64ChunkEncoder({ alphabet: "base64url" });
const base64 = encoder.update(chunk1) + encoder.update(chunk2) + encoder.end();

// Any array, (async) generator, node stream or web ReadableStream
const encoded = await base64EncodeChunks(file.stream());
const bytes = await base64DecodeChunks(
  response.body!.pipeThrough(new TextDecoderStream())
);

// Resume later: 0 to 2 pending bytes (up to 4 characters for the decoder)
const state = encoder.exportState();
createBase64ChunkEncoder({ alphabet: "base64url", state });
```

- They wrap the implementation selected for the runtime (native, Buffer or pure js) and add ~250B.
- Each function is a separate export: `import { Base64 }` stays the same size.
