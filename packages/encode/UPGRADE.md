## Upgrade

### Changes in v0.7

Nothing to change: the outputs are the same, and `import { Base64 }` stays the same size.

#### Encode and decode files and streams in chunks

If you join all the chunks of a file or stream before encoding them, encode them as they come instead. The base64 is the same, without holding all the bytes in memory:

```typescript
// before
const bytes = new Uint8Array(await file.arrayBuffer());
const base64 = Base64.fromUint8Array(bytes);

// after
import { base64EncodeChunks } from "@httpx/encode";

const base64 = await base64EncodeChunks(file.stream());
```

Encoding each chunk separately and joining the strings gives invalid base64 when a chunk isn't a multiple of 3 bytes: there's padding in the middle. Use a chunk encoder instead:

```typescript
// before: broken unless every chunk is a multiple of 3 bytes
const base64 = chunks.map((chunk) => Base64.fromUint8Array(chunk)).join("");

// after
import { createBase64ChunkEncoder } from "@httpx/encode";

const encoder = createBase64ChunkEncoder();
const base64 =
  chunks.map((chunk) => encoder.update(chunk)).join("") + encoder.end();
```

`createBase64ChunkDecoder()` and `base64DecodeChunks()` do the same for decoding. See [chunks and streams](https://belgattitude.github.io/httpx/encode/chunks).
