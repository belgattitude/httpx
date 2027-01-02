---
"@httpx/md5": minor
---

Add chunked and resumable hashing, for files, uploads and streams. The hashes are the same as `md5()` and `node:crypto`.

```typescript
import {
  createMd5Hasher,
  createResumableMd5Hasher,
  md5FromChunks,
} from "@httpx/md5";

// Feed Uint8Array chunks, native node:crypto on node and bun
const hasher = createMd5Hasher();
hasher.update(chunk1).update(chunk2);
hasher.digest(); // hex string, the hasher can keep going

// Any array, (async) generator, node stream or web ReadableStream
const hash = await md5FromChunks(file.stream());

// Save the progress (24 to 87 bytes) and continue later, elsewhere
const state = createResumableMd5Hasher().update(part1).exportState();
createResumableMd5Hasher(state).update(part2).digest();
```

- Each function is a separate export: `import { md5 }` stays the same size (~1.28kB in browsers, ~115B on node).
- `update()` only accepts a `Uint8Array`: encode strings first, ie: with `TextEncoder`.
