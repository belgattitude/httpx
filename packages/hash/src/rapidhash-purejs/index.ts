import { RapidHashV1 } from "../rapidhash/rapidhash-v1";
import type { RapidHashV1DefaultOptions } from "../types/rapidhash.type";
import type { Hash64 } from "../utils/create-wasm-hash";
import { rapidhashV1 } from "./rapidhash-v1";

export type {
  RapidHashV1DefaultOptions,
  RapidHashV1Options,
} from "../types/rapidhash.type";
export type { RapidHashV1 } from "../rapidhash/rapidhash-v1";

const hash: Hash64 = (input, seed) => rapidhashV1(input, seed).getBigInt64(0);

/**
 * Create an instance of the `RapidHashV1` hasher in pure javascript:
 * synchronous, without WebAssembly nor dependencies. It gives the same hashes as
 * `@httpx/hash/rapidhash`.
 *
 * ```typescript
 * import { createRapidHashV1 } from '@httpx/hash/rapidhash-purejs';
 *
 * const rapidHash = createRapidHashV1({
 *   defaultSeed: 0n, // optional
 * });
 *
 * const hash = rapidHash.toBigint('some input string');
 * ```
 */
export const createRapidHashV1 = (
  options?: RapidHashV1DefaultOptions
): RapidHashV1 => new RapidHashV1(hash, options);
