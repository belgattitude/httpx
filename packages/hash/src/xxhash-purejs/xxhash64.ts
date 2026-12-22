import type { SignedInt64 } from "../types/signed-int64.type";
import type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
import { readSafeInteger } from "../utils/read-safe-integer";
import { xxh64 } from "./xxh64";

/**
 * XXHash64 hasher in pure javascript: synchronous, without WebAssembly nor
 * dependencies. It gives the same hashes as `@httpx/hash/xxhash`.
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
  constructor(options: XXHash64DefaultOptions = {}) {
    this.options = options;
  }

  readonly #hash = (input: string, options?: XXHash64Options): DataView =>
    xxh64(input, options?.seed ?? this.options.defaultSeed);

  /**
   * Return a 64-bit unsigned integer hash as a bigint using XXHash64 algorithm.
   */
  toBigint = (input: string, options?: XXHash64Options): bigint =>
    this.#hash(input, options).getBigUint64(0);

  /**
   * Convert input string to signed 64-bit integer using XXHash64 algorithm.
   *
   * This accommodates some databases like mssql that do not support unsigned 64-bit integers.
   */
  toSigned64 = (input: string, options?: XXHash64Options): SignedInt64 =>
    this.#hash(input, options).getBigInt64(0) as SignedInt64;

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
  toSafeInteger = (input: string, options?: XXHash64Options): number =>
    readSafeInteger(this.#hash(input, options));
}
