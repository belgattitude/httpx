import type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
import type { SignedInt64 } from "../utils/bigint-to-signed-int64";
import { xxh64 } from "./xxh64";

const toLow = (seed: bigint): number => Number(BigInt.asIntN(32, seed));
// oxlint-disable-next-line no-bitwise -- high word of the seed
const toHigh = (seed: bigint): number => toLow(seed >> 32n);

/**
 * XXHash64 hasher in pure javascript: synchronous, without WebAssembly nor
 * dependencies. It gives the same hashes as `@httpx/hash/xxhash-wasm`.
 *
 * ```typescript
 * import { XXHash64 } from '@httpx/hash/xxhash-purejs';
 *
 * const xxHash64 = new XXHash64({
 *   defaultSeed: 0n, // optional
 * });
 *
 * const hash = xxHash64.toBigint('some input string');
 * ```
 *
 * @see createXXHash64
 */
export class XXHash64 {
  readonly options: XXHash64DefaultOptions;
  readonly #seedLow: number;
  readonly #seedHigh: number;
  constructor(options?: XXHash64DefaultOptions) {
    this.options = options ?? {};
    const seed = this.options.defaultSeed ?? 0n;
    this.#seedLow = toLow(seed);
    this.#seedHigh = toHigh(seed);
  }

  readonly #hash = (input: string, seed: bigint | undefined): DataView =>
    seed === undefined
      ? xxh64(input, this.#seedLow, this.#seedHigh)
      : xxh64(input, toLow(seed), toHigh(seed));

  /**
   * Return a 64-bit unsigned integer hash as a bigint using XXHash64 algorithm.
   */
  toBigint = (input: string, options?: XXHash64Options): bigint =>
    this.#hash(input, options?.seed).getBigUint64(0, true);

  /**
   * Convert input string to signed 64-bit integer using XXHash64 algorithm.
   *
   * This accommodates some databases like mssql that do not support unsigned 64-bit integers.
   */
  toSigned64 = (input: string, options?: XXHash64Options): SignedInt64 =>
    this.#hash(input, options?.seed).getBigInt64(0, true) as SignedInt64;
}
