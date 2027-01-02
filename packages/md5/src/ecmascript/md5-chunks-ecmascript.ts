import type { Md5ChunkSource, Md5Hasher } from "../types.ts";
import { hashChunks } from "../utils/hash-chunks.ts";
import { createResumableMd5Hasher } from "./md5-hasher-ecmascript.ts";

/**
 * Create a md5 hasher, to hash bytes received in chunks: files, streams...
 * Gives the same hashes as `md5()` and `node:crypto`.
 *
 * @example
 * ```typescript
 * import { createMd5Hasher } from '@httpx/md5';
 *
 * const hasher = createMd5Hasher();
 * hasher.update(new Uint8Array([1, 2])).update(new Uint8Array([3]));
 * hasher.digest(); // '5289df737df57326fcdd22597afb1fac'
 * ```
 */
export const createMd5Hasher = (): Md5Hasher => createResumableMd5Hasher();

/**
 * Hash all the chunks of an array, a (async) generator, a node stream or a
 * web `ReadableStream`.
 *
 * @example
 * ```typescript
 * import { md5FromChunks } from '@httpx/md5';
 *
 * const hash = await md5FromChunks(file.stream());
 * ```
 *
 * @throws TypeError if a chunk is not a Uint8Array
 */
export const md5FromChunks = (chunks: Md5ChunkSource): Promise<string> =>
  hashChunks(createMd5Hasher(), chunks);
