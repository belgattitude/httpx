/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the cache map or the linked lists */
import type { LruCacheParams } from "./lru-cache";
import type { ITimeLruCache } from "./time-lru-cache.interface";
import type {
  BaseCacheKeyTypes,
  EpochTimeInMilliseconds,
  LruCacheHasOptions,
  Milliseconds,
  SupportedCacheValues,
} from "./types";

/**
 * Entries live in parallel arrays addressed by a slot index, linked in a
 * recency list through `Int32Array` prev/next. -1 means "no slot".
 */
const NIL = -1;
/** Link marker of a slot detached while its eviction callback runs */
const DETACHED = -2;
const MAX_INT32 = 2_147_483_647;
const INITIAL_CAPACITY = 16;

export type TimeLruCacheParams<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> = LruCacheParams<TValue, TKey> & {
  /**
   * Default time to live for each entry in milliseconds
   */
  defaultTTL: Milliseconds;
  /**
   * Optional maximum time to live in milliseconds: caps the defaultTTL and
   * the ttl given to set / getOrSet (shorter ones are kept), ie: a very
   * short lived cache in development.
   */
  maxTTL?: Milliseconds | undefined;
  /**
   * Optional function returning the current time (epoch milliseconds), called on
   * every access to check the expiry. Defaults to `Date.now`. Provide a cheaper
   * clock (ie: a time cached for a few ms, one timestamp per request) to speed up
   * `get()`, at the price of a less precise expiry, or a controlled clock in tests.
   * @default Date.now
   */
  clock?: (() => EpochTimeInMilliseconds) | undefined;
};

const resize = <T extends Float64Array | Int32Array>(
  array: T,
  length: number
): T => {
  const resized = new (array.constructor as new (length: number) => T)(length);
  resized.set(array);
  return resized;
};

const assertPositiveInteger = (value: number, name: string): void => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new TypeError(`Invalid ${name}`);
  }
};

const assertMaxSize = (value: number): void => {
  assertPositiveInteger(value, "maxSize");
  // One extra slot is needed while a new entry is inserted before the tail is evicted
  if (value >= MAX_INT32) {
    throw new TypeError("Invalid maxSize");
  }
};

/**
 * Lru cache that supports get in O(1) and time to live for each entry.
 *
 * Entries are stored in parallel arrays (typed arrays for the recency links and expiry)
 * addressed by a slot index, instead of one linked node object per entry.
 */
export class TimeLruCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> implements ITimeLruCache<TValue, TKey> {
  readonly #maxSize: number;
  readonly #touchOnHas: boolean;
  readonly #clock: () => EpochTimeInMilliseconds;

  readonly #ttl: Milliseconds;
  readonly #maxTTL: Milliseconds | undefined;

  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  /** key -> slot index */
  readonly #cache: Map<TKey, number>;
  readonly #keys: TKey[] = [];
  readonly #values: TValue[] = [];
  #expiries: Float64Array;
  /** Unique id of the entry living in a slot (a reused slot gets a new one) */
  #born: Float64Array;
  #bornCounter = 0;
  #prev: Int32Array;
  #next: Int32Array;
  /** Most recently used slot */
  #head = NIL;
  /** Least recently used slot */
  #tail = NIL;
  /** Top of the free slots stack (chained through #next) */
  #free = NIL;
  /** Slots in [0, #used) were handed out at least once */
  #used = 0;

  /**
   * Create a new LruCache instance
   *
   * 👉 As an alternative to constructor, consider using the helper
   * `getOrCreateTimeLruCache` to ensure only one instance is created.
   *
   * @example
   * ```typescript
   * import { TimeLruCache } from '@httpx/lru';
   *
   * const THIRTY_SECONDS_IN_MILLIS = 30_000
   *
   * const lru = new TimeLruCache({ maxSize: 1000, defaultTTL: THIRTY_SECONDS_IN_MILLIS});
   * lru.set('🦄', ['cool', 'stuff'], THIRTY_SECONDS_IN_MILLIS);
   * if (lru.has('🦄')) {;
   *  console.log(lru.get('🦄'));
   *  // ['cool', 'stuff']
   * }
   * console.log(lru.size); // 1
   * lru.delete('🦄');
   * console.log(lru.size); // 0
   * lru.clear();
   * ```
   */
  constructor(params: TimeLruCacheParams<TValue, TKey>) {
    const {
      maxSize,
      touchOnHas = false,
      onEviction,
      defaultTTL,
      maxTTL,
      clock = Date.now,
    } = params;
    assertMaxSize(maxSize);
    assertPositiveInteger(defaultTTL, "ttl");
    if (maxTTL !== undefined) {
      assertPositiveInteger(maxTTL, "maxTTL");
    }

    this.#clock = clock;
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#ttl = defaultTTL;
    this.#maxTTL = maxTTL;
    this.#cache = new Map();
    // Lazy allocation: the typed arrays grow (doubling, capped at maxSize + 1)
    const capacity = Math.min(INITIAL_CAPACITY, maxSize + 1);
    this.#expiries = new Float64Array(capacity);
    this.#born = new Float64Array(capacity);
    this.#prev = new Int32Array(capacity);
    this.#next = new Int32Array(capacity);
  }

  /**
   * Return the current size of the cache
   */
  get params(): ITimeLruCache["params"] {
    return {
      maxSize: this.#maxSize,
      defaultTTL: this.#ttl,
      ...(this.#maxTTL === undefined ? {} : { maxTTL: this.#maxTTL }),
    };
  }

  /**
   * Return the current number of entries in the cache
   */
  get size(): number {
    return this.#cache.size;
  }

  clear(): number {
    const { size } = this.#cache;
    this.#cache.clear();
    this.#keys.length = 0;
    this.#values.length = 0;
    this.#head = NIL;
    this.#tail = NIL;
    this.#free = NIL;
    this.#used = 0;
    return size;
  }

  has(key: TKey, options?: LruCacheHasOptions): boolean {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return false;
    }
    if (this.#expiries[slot]! < this.#clock()) {
      this.#expire(slot, key);
      return false;
    }
    if (options?.touch ?? this.#touchOnHas) {
      this.#moveToHead(slot);
    }
    return true;
  }

  set(key: TKey, value: TValue, ttl?: Milliseconds): boolean {
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      this.#values[existing] = value;
      this.#expiries[existing] = this.#getExpiry(ttl);
      this.#moveToHead(existing);
      return false;
    }

    // Before allocating: a throwing clock must not leak a slot
    const expiry = this.#getExpiry(ttl);
    const slot = this.#allocate();
    this.#keys[slot] = key;
    this.#values[slot] = value;
    this.#expiries[slot] = expiry;
    this.#born[slot] = ++this.#bornCounter;
    this.#cache.set(key, slot);
    this.#pushHead(slot);

    if (this.#cache.size > this.#maxSize) {
      this.#removeTail();
    }
    return true;
  }

  /**
   * Expiry time of an entry set now with the ttl (or the defaultTTL),
   * capped by maxTTL.
   */
  #getExpiry(ttl: Milliseconds | undefined): EpochTimeInMilliseconds {
    return this.#clock() + Math.min(ttl ?? this.#ttl, this.#maxTTL ?? Infinity);
  }

  get(key: TKey): TValue | undefined {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return undefined;
    }
    if (this.#expiries[slot]! < this.#clock()) {
      this.#expire(slot, key);
      return undefined;
    }

    this.#moveToHead(slot);

    return this.#values[slot];
  }

  getOrSet<T extends TValue>(
    key: TKey,
    valueOrFn: T | (() => T),
    options?: {
      /**
       * Optional time to live for this specific item in milliseconds.
       * If not provided, the cache defaultTTL will be used.
       */
      ttl?: Milliseconds;
      /**
       * Force revalidation even if the item exists and hasn't expired. T
       * This means that the valueOrFn will be used to update the value and reset the TTL.
       */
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
    return this.#expiries[slot]! < this.#clock()
      ? undefined
      : this.#values[slot];
  }

  /**
   * Return the remaining time to live of an item in milliseconds, or
   * undefined if the item doesn't exist or has expired. Doesn't mark the
   * item as recently used nor evict expired items.
   *
   * @deprecated Use expiresAt, which also returns the expiry time of expired
   * items not evicted yet.
   */
  expiresIn(key: TKey): Milliseconds | undefined {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return undefined;
    }
    const remaining = this.#expiries[slot]! - this.#clock();
    return remaining < 0 ? undefined : remaining;
  }

  /**
   * Return the expiry time of an item (epoch milliseconds), or undefined if
   * the item doesn't exist. Returned for expired items not evicted yet.
   * Doesn't mark the item as recently used nor evict expired items.
   */
  expiresAt(key: TKey): EpochTimeInMilliseconds | undefined {
    const slot = this.#cache.get(key);
    return slot === undefined ? undefined : this.#expiries[slot];
  }

  delete(key: TKey): boolean {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return false;
    }
    this.#unlink(slot);
    this.#cache.delete(key);
    this.#release(slot);
    return true;
  }

  /**
   * Iterate over the cache from the least recently used to the most recently used.
   *
   * Iterating over results does not mark the items as recently used and doesn't skip expired items.
   *
   * @yields The `[key, value]` entries, from the least to the most recently used
   *
   * @example
   * import { TimeLruCache } from '@httpx/lru';
   *
   * const lru = new TimeLruCache({ maxSize: 2, defaultTTL: 60_000 });
   *
   * // 👇 Fill the cache with 3 entries
   * lru.set('key1', 'value1');
   * lru.set('key2', 'value2');
   * lru.set('key3', 'value3'); // 👈 Will evict key1 as maxSize is 2
   *
   * lru.get('key2'); // 👈 Trigger a get to move key2 to the head
   *
   * const results = [];
   *
   * // 🖖 Iterate over the cache entries
   * for (const [key, value] of lru) {
   *   results.push([key, value]);
   * }
   *
   * expect(results).toStrictEqual([
   *    ['key3', 'value3'], // 👈  Least recently used first
   *    ['key2', 'value2'], // 👈  Most recently used last
   * ]);
   * ```
   */
  *[Symbol.iterator](): IterableIterator<[TKey, TValue]> {
    let slot = this.#tail;

    while (slot !== NIL) {
      const key = this.#keys[slot]!;
      const saved = this.#prev[slot]!;
      const born = this.#born[slot];
      yield [key, this.#values[slot]!];
      // The consumer may have mutated the cache: follow the live link when the
      // very same entry is still cached (not deleted, nor replaced in a reused slot),
      // else the link saved before yielding
      slot =
        this.#cache.get(key) === slot && this.#born[slot] === born
          ? this.#prev[slot]!
          : saved;
      // Skip the slots released meanwhile (delete, clear): a released slot keeps its last link
      while (slot !== NIL && this.#cache.get(this.#keys[slot]!) !== slot) {
        slot = this.#prev[slot]!;
      }
    }
  }

  /** Evict an expired entry: callback first, then removal (same order as before) */
  #expire(slot: number, key: TKey): void {
    const born = this.#born[slot];
    this.#onEviction?.(key, this.#values[slot]!);
    // The callback may have removed (or replaced) the entry: never release a slot twice
    if (this.#cache.get(key) === slot && this.#born[slot] === born) {
      this.#unlink(slot);
      this.#cache.delete(key);
      this.#release(slot);
    }
  }

  /** Take a free slot, growing the typed arrays when needed */
  #allocate(): number {
    if (this.#free !== NIL) {
      const slot = this.#free;
      this.#free = this.#next[slot]!;
      return slot;
    }
    if (this.#used === this.#prev.length) {
      this.#grow();
    }
    return this.#used++;
  }

  #grow(): void {
    const { length } = this.#prev;
    // Normally capped at maxSize + 1, but a re-entrant onEviction (a set() called
    // from the callback, while the evicted slot is still in use) needs more slots
    const capacity =
      length > this.#maxSize
        ? length * 2
        : Math.min(length * 2, this.#maxSize + 1);
    this.#expiries = resize(this.#expiries, capacity);
    this.#born = resize(this.#born, capacity);
    this.#prev = resize(this.#prev, capacity);
    this.#next = resize(this.#next, capacity);
  }

  #release(slot: number): void {
    this.#keys[slot] = undefined as unknown as TKey;
    this.#values[slot] = undefined as unknown as TValue;
    this.#next[slot] = this.#free;
    this.#free = slot;
  }

  /** Link a detached slot at the head */
  #pushHead(slot: number): void {
    this.#prev[slot] = NIL;
    this.#next[slot] = this.#head;
    if (this.#head !== NIL) {
      this.#prev[this.#head] = slot;
    }
    this.#head = slot;
    if (this.#tail === NIL) {
      this.#tail = slot;
    }
  }

  #moveToHead(slot: number): void {
    if (slot === this.#head) {
      return;
    }
    this.#unlink(slot);
    this.#pushHead(slot);
  }

  #unlink(slot: number): void {
    const prev = this.#prev[slot]!;
    const next = this.#next[slot]!;
    if (prev !== NIL) {
      this.#next[prev] = next;
    }
    if (next !== NIL) {
      this.#prev[next] = prev;
    }
    if (slot === this.#head) {
      this.#head = next;
    }
    if (slot === this.#tail) {
      this.#tail = prev;
    }
  }

  #removeTail(): void {
    const slot = this.#tail;
    const key = this.#keys[slot]!;
    const value = this.#values[slot]!;
    const born = this.#born[slot];
    const prev = this.#prev[slot]!;
    this.#unlink(slot);
    this.#prev[slot] = DETACHED;
    this.#onEviction?.(key, value);
    if (this.#cache.get(key) === slot && this.#born[slot] === born) {
      if (this.#prev[slot] === DETACHED) {
        this.#prev[slot] = prev;
      } else {
        // The callback relinked the victim (get, has with touch, set): detach it again
        this.#unlink(slot);
      }
      this.#cache.delete(key);
      this.#release(slot);
    } else if (this.#prev[slot] === DETACHED && this.#born[slot] === born) {
      // Removed by the callback: keep the link a running iterator may follow
      this.#prev[slot] = prev;
    }
  }
}
