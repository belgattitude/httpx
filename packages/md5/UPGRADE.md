## Upgrade

### Changes in v1.3

Nothing to change: the hashes are the same, and `import { md5 }` stays the same size.

#### md5() is faster on long and unicode strings

In browsers and other runtimes without `node:crypto`, strings longer than 64 characters or with non-ascii characters are now encoded to utf-8 bytes before hashing: up to 15x faster, the longer the faster. Ascii strings up to 64 characters are hashed at about the same speed.

#### Hash files and streams in chunks

If you read a whole file or response into a string to hash it, hash its bytes in chunks instead, without holding all of it in memory. You get the md5 of the bytes, like `md5sum`: the same hash as before for valid utf-8 text without a BOM (`file.text()` removes the BOM and replaces invalid bytes).

```typescript
// before
const hash = md5(await file.text());

// after
import { md5FromChunks } from "@httpx/md5";

const hash = await md5FromChunks(file.stream());
```

Coming from the incremental api of [spark-md5](https://www.npmjs.com/package/spark-md5):

```typescript
// before
const spark = new SparkMD5.ArrayBuffer();
spark.append(buffer1);
spark.append(buffer2);
const hash = spark.end();

// after
import { createMd5Hasher } from "@httpx/md5";

const hasher = createMd5Hasher();
hasher.update(new Uint8Array(buffer1)).update(new Uint8Array(buffer2));
const hash = hasher.digest();
```

To save the progress between requests or workers (`spark.getState()` / `spark.setState()`), use `createResumableMd5Hasher()` and its `exportState()`.
