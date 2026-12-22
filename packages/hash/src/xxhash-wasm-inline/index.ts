import type { XXHash64DefaultOptions } from "../types/xxhash.type";
import { createXxh64, type Xxh64 } from "./create-xxh64";
import { xxh64Base64 } from "./xxh64-base64";
import { XXHash64 } from "./xxhash64";

export type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
export type { XXHash64 } from "./xxhash64";

let xxh64: Xxh64 | undefined;

/**
 * Create an instance of the `XXHash64` hasher. The wasm module is inlined, and
 * compiled synchronously on the first call.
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
export const createXXHash64 = (options?: XXHash64DefaultOptions): XXHash64 => {
  xxh64 ??= createXxh64(
    new WebAssembly.Module(
      Uint8Array.from(atob(xxh64Base64), (char) => char.codePointAt(0) ?? 0)
    )
  );
  return new XXHash64(xxh64, options);
};
