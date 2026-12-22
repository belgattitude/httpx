import type { XXHash64DefaultOptions } from "../types/xxhash.type";
import { getXxh64 } from "./get-xxh64";
import { XXHash64 } from "./xxhash64";

export type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
export type { XXHash64 } from "./xxhash64";

/**
 * Create an instance of the `XXHash64` hasher. The wasm module is inlined, and
 * compiled synchronously on the first call. Runtimes refusing to compile it, ie:
 * Cloudflare Workers, use the pure javascript version: same hashes.
 *
 * ```typescript
 * import { createXXHash64 } from '@httpx/hash/xxhash-wasm-inline';
 *
 * const xxHash64 = createXXHash64({
 *   defaultSeed: 0n, // optional
 * });
 *
 * const hash = xxHash64.toBigint('some input string');
 * ```
 */
export const createXXHash64 = (options?: XXHash64DefaultOptions): XXHash64 =>
  new XXHash64(getXxh64(), options);
