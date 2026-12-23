/**
 * Cloudflare Workers don't allow to compile wasm from bytes: the module is
 * imported instead. Selected by the "workerd" export condition.
 */
import type { RapidHashV1DefaultOptions } from "../types/rapidhash.type";
import { createWasmHash, type Hash64 } from "../utils/create-wasm-hash";
import { RapidHashV1 } from "./rapidhash-v1";
import wasmModule from "./rapidhash-v1.wasm";

export type {
  RapidHashV1DefaultOptions,
  RapidHashV1Options,
} from "../types/rapidhash.type";
export type { RapidHashV1 } from "./rapidhash-v1";

let rapidhashV1: Hash64 | undefined;

export const createRapidHashV1 = (
  options?: RapidHashV1DefaultOptions
): RapidHashV1 => {
  rapidhashV1 ??= createWasmHash(wasmModule);
  return new RapidHashV1(rapidhashV1, options);
};
