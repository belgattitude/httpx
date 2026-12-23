/**
 * Bun has a native xxHash64: same hashes, faster than wasm. Older versions use
 * the inlined wasm. Selected by the "bun" export condition.
 */
import type { XXHash64DefaultOptions } from "../types/xxhash.type";
import type { Hash64 } from "../utils/create-wasm-hash";
import { getXxh64 } from "./get-xxh64";
import { XXHash64 } from "./xxhash64";

export type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
export type { XXHash64 } from "./xxhash64";

// The part of the Bun global used here, to not depend on its types
declare const Bun: {
  version: string;
  semver?: { satisfies: (version: string, range: string) => boolean };
  hash: { xxHash64: Hash64 };
};

let xxh64: Hash64 | undefined;

/**
 * Before 1.3.0 the native hash can't be used: depending on the version it's
 * missing, ignores the high 32 bits of the seed or differs on some lone
 * surrogates.
 */
const isNativeSupported = (): boolean =>
  Bun.semver?.satisfies(Bun.version, ">=1.3.0") === true;

export const createXXHash64 = (options?: XXHash64DefaultOptions): XXHash64 => {
  // checked once
  xxh64 ??= isNativeSupported() ? Bun.hash.xxHash64 : getXxh64();
  return new XXHash64(xxh64, options);
};
