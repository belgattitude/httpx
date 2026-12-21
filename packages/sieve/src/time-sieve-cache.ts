import type { SieveCacheParams } from "./sieve-cache";
import { SieveNodeWithExpiry } from "./sieve-node";
import { SieveQueue } from "./sieve-queue";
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

  readonly #cache = new Map<TKey, SieveNodeWithExpiry<TValue, TKey>>();
  readonly #queue = new SieveQueue<SieveNodeWithExpiry<TValue, TKey>, TKey>();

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
    this.#queue.clear();
    return size;
  }

  has(key: TKey, options?: SieveCacheHasOptions): boolean {
    const node = this.#cache.get(key);
    if (node === undefined) {
      return false;
    }
    if (node.expiry < this.#now()) {
      this.#expire(node);
      return false;
    }
    if (options?.touch ?? this.#touchOnHas) {
      node.visited = true;
    }
    return true;
  }

  set(key: TKey, value: TValue, ttl?: Milliseconds): boolean {
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      existing.value = value;
      existing.expiry = this.#getExpiry(ttl);
      existing.visited = true;
      return false;
    }
    // The victim is detached first, the new entry committed, and only then
    // `onEviction` is called: a callback re-entering the cache sees a
    // consistent state.
    const victim = this.#cache.size >= this.#maxSize ? this.#evict() : null;
    const node = new SieveNodeWithExpiry(key, value, this.#getExpiry(ttl));
    this.#cache.set(key, node);
    this.#queue.push(node);
    if (victim !== null) {
      this.#onEviction?.(victim.key, victim.value);
    }
    return true;
  }

  get(key: TKey): TValue | undefined {
    const node = this.#cache.get(key);
    if (node === undefined) {
      return undefined;
    }
    if (node.expiry < this.#now()) {
      this.#expire(node);
      return undefined;
    }
    node.visited = true;
    return node.value;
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
    const node = this.#cache.get(key);
    if (node === undefined) {
      return undefined;
    }
    return node.expiry < this.#now() ? undefined : node.value;
  }

  expiresIn(key: TKey): Milliseconds | undefined {
    const node = this.#cache.get(key);
    if (node === undefined) {
      return undefined;
    }
    const remaining = node.expiry - this.#now();
    return remaining < 0 ? undefined : remaining;
  }

  expiresAt(key: TKey): EpochTimeInMilliseconds | undefined {
    return this.#cache.get(key)?.expiry;
  }

  delete(key: TKey): boolean {
    const node = this.#cache.get(key);
    if (node === undefined) {
      return false;
    }
    this.#queue.remove(node);
    return this.#cache.delete(key);
  }

  *[Symbol.iterator](): IterableIterator<[TKey, TValue]> {
    // The map keeps the insertion order, which is the queue order (SIEVE
    // never reorders). Unlike walking the node links, it stays valid when
    // entries are deleted, expired or the cache is cleared while iterating.
    for (const [key, node] of this.#cache) {
      yield [key, node.value];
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

  #expire(node: SieveNodeWithExpiry<TValue, TKey>): void {
    this.#detach(node);
    this.#onEviction?.(node.key, node.value);
  }

  #detach(node: SieveNodeWithExpiry<TValue, TKey>): void {
    this.#queue.remove(node);
    this.#cache.delete(node.key);
  }

  /**
   * Detach the victim from the cache, `onEviction` is up to the caller.
   */
  #evict(): SieveNodeWithExpiry<TValue, TKey> | null {
    const victim = this.#queue.selectVictim();
    if (victim !== null) {
      this.#detach(victim);
    }
    return victim;
  }
}
