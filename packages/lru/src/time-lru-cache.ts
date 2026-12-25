/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the cache map or the linked lists */
import { getNow } from "./get-now";
import type { LruCacheParams } from "./lru-cache";
import type { ITimeLruCache } from "./time-lru-cache.interface";
import type {
  BaseCacheKeyTypes,
  ClockCacheMs,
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
const MAX_INT32 = 2_147_483_647;
const INITIAL_CAPACITY = 16;
/** No cached time: the monotonic clock is never negative */
const NO_TIME = -1;
const MAX_CLOCK_CACHE_MS = 10;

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
   * How long the time is reused to check the expiry, in milliseconds (1 to
   * 10), or `false` to read the clock on every access. Reading it costs more than the
   * rest of a `get()`.
   *
   * When reused, an expired entry can be returned until the timer that drops
   * the time runs: about that long, or longer when the event loop is
   * blocked (synchronous code, chained promises). `set()` always reads the clock.
   *
   * No effect on Cloudflare Workers, where the clock is read on every access: a
   * timer is lost at the end of the request that created it.
   *
   * @default 1
   */
  clockCacheMs?: ClockCacheMs | false | undefined;
};

const resize = <T extends Float64Array | Int32Array>(
  array: T,
  length: number
): T => {
  const resized = new (array.constructor as new (length: number) => T)(length);
  resized.set(array);
  return resized;
};

/** The upper bound is exclusive (one extra slot is needed while a new entry is inserted before the tail is evicted) */
const assertPositiveInteger = (
  value: number,
  name: string,
  max = Infinity
): void => {
  if (!Number.isSafeInteger(value) || value < 1 || value >= max) {
    throw new TypeError(`Invalid ${name}`);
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

  readonly #ttl: Milliseconds;
  readonly #maxTTL: Milliseconds | undefined;
  /** 0 when the clock is read on every access */
  readonly #clockCacheMs: ClockCacheMs | 0;
  /** Time reused until the timer drops it, or NO_TIME */
  #cachedNow = NO_TIME;
  readonly #dropCachedNow = (): void => {
    this.#cachedNow = NO_TIME;
  };

  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  /** key -> slot index */
  readonly #cache: Map<TKey, number>;
  readonly #keys: TKey[] = [];
  readonly #values: TValue[] = [];
  /** Expiry times on the monotonic clock (see getNow), not epoch times */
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
      clockCacheMs = 1,
    } = params;
    assertPositiveInteger(maxSize, "maxSize", MAX_INT32);
    assertPositiveInteger(defaultTTL, "ttl");
    if (maxTTL !== undefined) {
      assertPositiveInteger(maxTTL, "maxTTL");
    }
    if (clockCacheMs !== false) {
      assertPositiveInteger(
        clockCacheMs,
        "clockCacheMs",
        MAX_CLOCK_CACHE_MS + 1
      );
    }

    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#ttl = defaultTTL;
    this.#maxTTL = maxTTL;
    this.#clockCacheMs = clockCacheMs === false ? 0 : clockCacheMs;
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
      ...(this.#clockCacheMs === 0 ? {} : { clockCacheMs: this.#clockCacheMs }),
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
    if (!(this.#expiries[slot]! >= this.#now())) {
      this.#evict(slot, key);
      return false;
    }
    if (options?.touch ?? this.#touchOnHas) {
      this.#moveToHead(slot);
    }
    return true;
  }

  set(key: TKey, value: TValue, ttl?: Milliseconds): boolean {
    const expiry = this.#getExpiry(ttl);
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      this.#values[existing] = value;
      this.#expiries[existing] = expiry;
      this.#moveToHead(existing);
      return false;
    }

    const slot = this.#allocate();
    this.#keys[slot] = key;
    this.#values[slot] = value;
    this.#expiries[slot] = expiry;
    this.#born[slot] = ++this.#bornCounter;
    this.#cache.set(key, slot);
    this.#pushHead(slot);

    if (this.#cache.size > this.#maxSize) {
      this.#evict(this.#tail, this.#keys[this.#tail]!);
    }
    return true;
  }

  /**
   * Expiry time (monotonic clock, see getNow) of an entry set now with the
   * ttl (or the defaultTTL), capped by maxTTL.
   *
   * @throws TypeError if the ttl isn't a number, the entry would never expire
   */
  #getExpiry(ttl: Milliseconds | undefined): Milliseconds {
    const duration = Math.min(ttl ?? this.#ttl, this.#maxTTL ?? Infinity);
    if (Number.isNaN(duration)) {
      throw new TypeError("Invalid ttl");
    }
    // Never the cached time: a late one would shorten the ttl, ie: getOrSet
    // with a slow synchronous function
    const now = getNow();
    if (this.#cachedNow !== NO_TIME) {
      this.#cachedNow = now;
    }
    return now + duration;
  }

  /** Time used to check the expiry, reused for clockCacheMs */
  #now(): Milliseconds {
    if (this.#cachedNow !== NO_TIME) {
      return this.#cachedNow;
    }
    const now = getNow();
    if (
      this.#clockCacheMs > 0 &&
      // only defined on Cloudflare Workers
      (globalThis as { WebSocketPair?: unknown }).WebSocketPair === undefined
    ) {
      this.#cachedNow = now;
      const timer = setTimeout(this.#dropCachedNow, this.#clockCacheMs);
      // not available in browsers, where it is not needed either
      (timer as { unref?: () => void }).unref?.();
    }
    return now;
  }

  get(key: TKey): TValue | undefined {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return undefined;
    }
    if (!(this.#expiries[slot]! >= this.#now())) {
      this.#evict(slot, key);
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
    return this.#expiries[slot]! >= this.#now()
      ? this.#values[slot]
      : undefined;
  }

  /**
   * Return the expiry time of an item (epoch milliseconds), or undefined if
   * the item doesn't exist. Returned for expired items not evicted yet.
   * Doesn't mark the item as recently used nor evict expired items.
   *
   * Computed from the current system time: it follows the clock adjustments,
   * and can differ by a millisecond between calls.
   */
  expiresAt(key: TKey): EpochTimeInMilliseconds | undefined {
    const slot = this.#cache.get(key);
    return slot === undefined
      ? undefined
      : Math.round(Date.now() + (this.#expiries[slot]! - getNow()));
  }

  delete(key: TKey): boolean {
    const slot = this.#cache.get(key);
    if (slot === undefined) {
      return false;
    }
    this.#drop(slot, key);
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

  /** Remove an entry, then call onEviction: the callback can use the cache, or throw */
  #evict(slot: number, key: TKey): void {
    const value = this.#values[slot]!;
    this.#drop(slot, key);
    this.#onEviction?.(key, value);
  }

  /** Unlink an entry, remove it from the map and free its slot */
  #drop(slot: number, key: TKey): void {
    this.#unlink(slot);
    this.#cache.delete(key);
    this.#release(slot);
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
    const capacity = Math.min(this.#prev.length * 2, this.#maxSize + 1);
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
}
