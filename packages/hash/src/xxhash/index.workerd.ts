/**
 * Cloudflare Workers don't allow to compile wasm from bytes: the module is
 * imported instead. Selected by the "workerd" export condition.
 */
import type { XXHash64DefaultOptions } from "../types/xxhash.type";
import { createWasmHash, type Hash64 } from "../utils/create-wasm-hash";
import wasmModule from "./xxh64.wasm";
import { XXHash64 } from "./xxhash64";

export type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
export type { XXHash64 } from "./xxhash64";

let xxh64: Hash64 | undefined;

export const createXXHash64 = (options?: XXHash64DefaultOptions): XXHash64 => {
  xxh64 ??= createWasmHash(wasmModule);
  return new XXHash64(xxh64, options);
};
