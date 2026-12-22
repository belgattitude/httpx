import type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
import type { SignedInt64 } from "../utils/bigint-to-signed-int64";
import type { Xxh64 } from "./create-xxh64";

/**
 * XXHash64 hasher in WebAssembly, synchronous and without dependencies.
 *
 * @see createXXHash64
 */
export class XXHash64 {
  readonly #xxh64: Xxh64;
  readonly options: XXHash64DefaultOptions;
  constructor(xxh64: Xxh64, options: XXHash64DefaultOptions = {}) {
    this.#xxh64 = xxh64;
    this.options = options;
  }

  readonly #hash = (input: string, options?: XXHash64Options): bigint =>
    this.#xxh64(input, options?.seed ?? this.options.defaultSeed ?? 0n);

  /**
   * Return a 64-bit unsigned integer hash as a bigint using XXHash64 algorithm.
   */
  toBigint = (input: string, options?: XXHash64Options): bigint =>
    BigInt.asUintN(64, this.#hash(input, options));

  /**
   * Convert input string to signed 64-bit integer using XXHash64 algorithm.
   *
   * This accommodates some databases like mssql that do not support unsigned 64-bit integers.
   */
  toSigned64 = (input: string, options?: XXHash64Options): SignedInt64 =>
    BigInt.asIntN(64, this.#hash(input, options)) as SignedInt64;
}
