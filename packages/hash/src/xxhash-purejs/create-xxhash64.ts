import type { XXHash64DefaultOptions } from "../types/xxhash.type";
import { XXHash64 } from "./xxhash64";

/**
 * Helper function to create an instance of the pure javascript `XXHash64` hasher.
 *
 * Contrary to the `@httpx/hash/xxhash-wasm` one, it's synchronous.
 *
 * ```typescript
 * import { createXXHash64 } from '@httpx/hash/xxhash-purejs';
 *
 * const xxHash64 = createXXHash64({
 *   // Optionally provide a seed (default is 0n)
 *   // For example, Spark uses 42 as a default seed
 *   defaultSeed: 0n,
 * });
 *
 * // Javascript Bigint output as 64-bit unsigned integer
 * const hashedBigint = xxHash64.toBigint('some input string');
 *
 * // Javascript Bigint output as 64-bit signed integer
 * const hashedSigned64 = xxHash64.toSigned64('some input string');
 * ```
 */
export const createXXHash64 = (options?: XXHash64DefaultOptions): XXHash64 =>
  new XXHash64(options);
