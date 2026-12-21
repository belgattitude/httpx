/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the cache map */
import type { SieveCacheParams } from "./sieve-cache";
import { MAX_SLOTS, SieveSlots } from "./sieve-slots";
import type { ITimeSieveCache } from "./time-sieve-cache.interface";
import type {
  BaseCacheKeyTypes,
  EpochTimeInMilliseconds,
  Milliseconds,
  SieveCacheHasOptions,
  SupportedCacheValues,
} from "./types";

export type TimeSieveCacheParams<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> = SieveCacheParams<TValue, TKey> & {
  /**
   * Default time to live of an item, in milliseconds.
   */
  defaultTTL: Milliseconds;
  /**
   * Upper bound of the ttl, including the ones given to `set` / `getOrSet`.
   */
  maxTTL?: Milliseconds | undefined;
  /**
   * Resolution in ms of the clock used to check the expiry. Reading the
   * clock (`Date.now()`) costs about as much as the rest of a `get`: when
   * greater than 0 it is read at most once per resolution (the cached value
   * is dropped by an unref'd timer). Faster, but the expiry is only accurate
   * to the resolution, and a synchronous block holds the clock until the
   * timer can fire.
   * @default 0 (exact, `Date.now()` on every call)
   */
  ttlResolution?: Milliseconds | undefined;
};

const assertPositiveInteger = (value: number, name: string): void => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new TypeError(`Invalid ${name}`);
  }
};

/**
 * SIEVE cache with a time to live per item. Expired items are removed lazily
 * (on `get`, `has`) or evicted like any other item.
 *
 * @example
 * ```typescript
 * import { TimeSieveCache } from '@httpx/sieve';
 *
 * const cache = new TimeSieveCache({ maxSize: 1000, defaultTTL: 60_000 });
 * cache.set('🦄', 'cool');
 * cache.set('short', 'lived', 1000);
 * cache.expiresIn('short'); // ~1000
 * ```
 */
export class TimeSieveCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> implements ITimeSieveCache<TValue, TKey> {
  readonly #maxSize: number;
  readonly #touchOnHas: boolean;
  readonly #ttl: Milliseconds;
  readonly #maxTTL: Milliseconds | undefined;
  readonly #resolution: Milliseconds;
  #cachedNow = 0;
  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  /** key -> slot */
  readonly #cache = new Map<TKey, number>();
  readonly #slots: SieveSlots<TKey, TValue>;

  constructor(params: TimeSieveCacheParams<TValue, TKey>) {
    const {
      maxSize,
      touchOnHas = false,
      onEviction,
      defaultTTL,
      maxTTL,
      ttlResolution = 0,
    } = params;
    assertPositiveInteger(maxSize, "maxSize");
    if (maxSize >= MAX_SLOTS) {
      throw new TypeError("Invalid maxSize");
    }
    assertPositiveInteger(defaultTTL, "ttl");
    if (maxTTL !== undefined) {
      assertPositiveInteger(maxTTL, "maxTTL");
    }
    if (!Number.isSafeInteger(ttlResolution) || ttlResolution < 0) {
      throw new TypeError("Invalid ttlResolution");
    }
    this.#resolution = ttlResolution;
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#ttl = defaultTTL;
    this.#maxTTL = maxTTL;
    this.#slots = new SieveSlots(maxSize, true);
  }

  get params(): ITimeSieveCache["params"] {
    return {
      maxSize: this.#maxSize,
      defaultTTL: this.#ttl,
      ...(this.#maxTTL === undefined ? {} : { maxTTL: this.#maxTTL }),
      ...(this.#resolution === 0 ? {} : { ttlResolution: this.#resolution }),
    };
  }

  get size(): number {
    return this.#cache.size;
  }

  clear(): number {
    const { size } = this.#cache;
    this.#cache.clear();
    this.#slots.clear();
    return size;
  }

  has(key: TKey, options?: SieveCacheHasOptions): boolean {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return false;
    }
    if (this.#slots.expiries[slot]! < this.#now()) {
      this.#expire(slot);
      return false;
    }
    if (options?.touch ?? this.#touchOnHas) {
      this.#slots.visited[slot] = 1;
    }
    return true;
  }

  set(key: TKey, value: TValue, ttl?: Milliseconds): boolean {
    const slots = this.#slots;
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      slots.values[existing] = value;
      slots.expiries[existing] = this.#getExpiry(ttl);
      slots.visited[existing] = 1;
      return false;
    }
    // The victim is detached first, the new entry committed, and only then
    // `onEviction` is called: a callback re-entering the cache sees a
    // consistent state.
    let evictedKey!: TKey;
    let evictedValue!: TValue;
    let evicted = false;
    if (this.#cache.size >= this.#maxSize) {
      const victim = slots.selectVictim();
      evictedKey = slots.keys[victim]!;
      evictedValue = slots.values[victim]!;
      evicted = true;
      this.#cache.delete(evictedKey);
      slots.remove(victim);
    }
    const slot = slots.add(key, value);
    slots.expiries[slot] = this.#getExpiry(ttl);
    this.#cache.set(key, slot);
    if (evicted) {
      this.#onEviction?.(evictedKey, evictedValue);
    }
    return true;
  }

  get(key: TKey): TValue | undefined {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return undefined;
    }
    const slots = this.#slots;
    if (slots.expiries[slot]! < this.#now()) {
      this.#expire(slot);
      return undefined;
    }
    slots.visited[slot] = 1;
    return slots.values[slot];
  }

  getOrSet<T extends TValue>(
    key: TKey,
    valueOrFn: T | (() => T),
    options?: {
      ttl?: Milliseconds;
      forceRevalidate?: boolean;
    }
  ): T {
    const val = this.get(key);
    if (val === undefined || options?.forceRevalidate === true) {
      const value = typeof valueOrFn === "function" ? valueOrFn() : valueOrFn;
      this.set(key, value as unknown as TValue, options?.ttl);
      return value;
    }
    return val as unknown as T;
  }

  peek(key: TKey): TValue | undefined {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return undefined;
    }
    return this.#slots.expiries[slot]! < this.#now()
      ? undefined
      : this.#slots.values[slot];
  }

  expiresIn(key: TKey): Milliseconds | undefined {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return undefined;
    }
    const remaining = this.#slots.expiries[slot]! - this.#now();
    return remaining < 0 ? undefined : remaining;
  }

  expiresAt(key: TKey): EpochTimeInMilliseconds | undefined {
    const slot = this.#cache.get(key);
    return slot === undefined ? undefined : this.#slots.expiries[slot];
  }

  delete(key: TKey): boolean {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return false;
    }
    this.#slots.remove(slot);
    return this.#cache.delete(key);
  }

  *[Symbol.iterator](): IterableIterator<[TKey, TValue]> {
    // The map keeps the insertion order, which is the queue order (SIEVE
    // never reorders). It stays valid when entries are deleted, expired or
    // the cache is cleared while iterating.
    for (const [key, slot] of this.#cache) {
      yield [key, this.#slots.values[slot]!];
    }
  }

  #now(): number {
    if (this.#cachedNow !== 0) {
      return this.#cachedNow;
    }
    const now = Date.now();
    if (this.#resolution > 0) {
      this.#cachedNow = now;
      const timer = setTimeout(() => {
        this.#cachedNow = 0;
      }, this.#resolution);
      // not available in browsers, where it is not needed either
      (timer as { unref?: () => void }).unref?.();
    }
    return now;
  }

  #getExpiry(ttl: Milliseconds | undefined): EpochTimeInMilliseconds {
    return this.#now() + Math.min(ttl ?? this.#ttl, this.#maxTTL ?? Infinity);
  }

  #expire(slot: number): void {
    const key = this.#slots.keys[slot]!;
    const value = this.#slots.values[slot]!;
    this.#cache.delete(key);
    this.#slots.remove(slot);
    this.#onEviction?.(key, value);
  }
}
