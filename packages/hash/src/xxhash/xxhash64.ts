import type { SignedInt64 } from "../types/signed-int64.type";
import type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
import type { Hash64 } from "../utils/create-wasm-hash";
import { readSafeInteger } from "../utils/read-safe-integer";

/** Holds a hash to read it by parts, without creating other bigints */
const view = new DataView(new ArrayBuffer(8));

/**
 * XXHash64 hasher, synchronous and without dependencies.
 *
 * @see createXXHash64
 */
export class XXHash64 {
  readonly #xxh64: Hash64;
  readonly options: XXHash64DefaultOptions;
  constructor(xxh64: Hash64, options: XXHash64DefaultOptions = {}) {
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

  /**
   * Return the low 53 bits of the hash as a number, between 0 and
   * `Number.MAX_SAFE_INTEGER`. Unlike a bigint, it can be serialized in JSON.
   * It's the same as `Number(BigInt.asUintN(53, xxHash64.toBigint(input)))`.
   *
   * **Collisions**: with 11 bits less, they are 2048 times more likely than with
   * `toBigint` or `toSigned64`. Chances that at least 2 different strings have
   * the same hash:
   *
   * | Different strings | toSafeInteger    | toBigint         |
   * | ----------------- | ---------------- | ---------------- |
   * | 100,000           | 1 in 1.8 million | 1 in 3.7 billion |
   * | 1 million         | 1 in 18,000      | 1 in 37 million  |
   * | 10 million        | 0.55%            | 1 in 370,000     |
   * | 100 million       | 43%              | 0.03%            |
   *
   * - Use it up to a few million strings, where a collision is harmless or
   *   detected: cache keys (compare the original string), sharding, bucketing...
   * - Prefer `toBigint` or `toSigned64` above, or when a collision would corrupt
   *   data: unique ids, deduplication...
   * - Never use it for security, whatever the number of bits: xxHash isn't
   *   cryptographic, collisions can be crafted on purpose.
   *
   * @example
   * ```typescript
   * const hash = xxHash64.toSafeInteger('some input string');
   * Number.isSafeInteger(hash); // true
   * ```
   */
  toSafeInteger = (input: string, options?: XXHash64Options): number => {
    view.setBigInt64(0, this.#hash(input, options));
    return readSafeInteger(view);
  };
}
