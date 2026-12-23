import type { RapidHashV1DefaultOptions } from "../types/rapidhash.type";
import { getRapidhashV1 } from "./get-rapidhash-v1";
import { RapidHashV1 } from "./rapidhash-v1";

export type {
  RapidHashV1DefaultOptions,
  RapidHashV1Options,
} from "../types/rapidhash.type";
export type { RapidHashV1 } from "./rapidhash-v1";

/**
 * Create an instance of the `RapidHashV1` hasher. The wasm module is inlined,
 * and compiled synchronously on the first call. Where compiling is refused, e.g.
 * with a strict CSP, the pure javascript version is used: same hashes.
 *
 * The other versions of rapidhash (V2, V3) give different hashes.
 *
 * ```typescript
 * import { createRapidHashV1 } from '@httpx/hash/rapidhash';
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
): RapidHashV1 => new RapidHashV1(getRapidhashV1(), options);
