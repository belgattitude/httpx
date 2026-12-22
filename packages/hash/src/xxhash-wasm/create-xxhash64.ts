/* oxlint-disable typescript/require-await -- async for compatibility */
// By package name: selects the build of the platform (bun, workerd...)
import {
  createXXHash64 as createXXHash64Sync,
  type XXHash64,
} from "@httpx/hash/xxhash";

import type { XXHash64DefaultOptions } from "../types/xxhash.type";

/**
 * Same as `createXXHash64` from `@httpx/hash/xxhash`, but async. Kept for
 * compatibility: it doesn't use the `xxhash-wasm` package anymore.
 *
 * @deprecated Import `createXXHash64` from `@httpx/hash/xxhash`, there's no need to await it.
 */
export const createXXHash64 = async (
  options?: XXHash64DefaultOptions
): Promise<XXHash64> => createXXHash64Sync(options);
