/**
 * Vercel Edge doesn't allow to compile wasm from bytes: the module is imported
 * instead, with the `?module` suffix it requires. Selected by the "edge-light"
 * export condition.
 */
import type { XXHash64DefaultOptions } from "../types/xxhash.type";
import { createXxh64, type Xxh64 } from "./create-xxh64";
import wasmModule from "./xxh64.wasm?module";
import { XXHash64 } from "./xxhash64";

export type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
export type { XXHash64 } from "./xxhash64";

let xxh64: Xxh64 | undefined;

export const createXXHash64 = (options?: XXHash64DefaultOptions): XXHash64 => {
  xxh64 ??= createXxh64(wasmModule);
  return new XXHash64(xxh64, options);
};
