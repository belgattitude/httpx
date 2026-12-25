/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the map or the queue links */
import { getNow } from "./get-now";
import type { SieveCacheParams } from "./sieve-cache";
import {
  assertPositiveInteger,
  INITIAL_CAPACITY,
  MAX_SLOTS,
  NIL,
  resize,
} from "./sieve-utils";
import type { ITimeSieveCache } from "./time-sieve-cache.interface";
import type {
  BaseCacheKeyTypes,
  ClockCacheMs,
  EpochTimeInMilliseconds,
  Milliseconds,
  SieveCacheHasOptions,
  SupportedCacheValues,
} from "./types";

/** No cached time: the monotonic clock is never negative */
const NO_TIME = -1;
const MAX_CLOCK_CACHE_MS = 10;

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
   * How long the time is reused to check the expiry, in milliseconds (1 to
   * 10), or `false` to read the clock on every access. Reading it costs about
   * as much as the rest of a `get`.
   *
   * When reused, an expired item can be returned until the unref'd timer that
   * drops the time runs: about that long, or longer when the event loop is
   * blocked (synchronous code, chained promises). `set` always reads the clock,
   * an item keeps its whole ttl.
   *
   * No effect on Cloudflare Workers (`workerd` export condition), where the
   * clock is read on every access: a timer is lost at the end of the request
   * that created it.
   *
   * @default false
   */
  clockCacheMs?: ClockCacheMs | false | undefined;
};

export const assertClockCacheMs = (value: number | false): void => {
  if (value !== false) {
    assertPositiveInteger(value, "clockCacheMs", MAX_CLOCK_CACHE_MS + 1);
  }
};

/**
 * SIEVE cache with a time to live per item. Expired items are removed lazily
 * (on `get`, `has`) or evicted like any other item.
 *
 * Same storage as `SieveCache` (parallel arrays addressed by a slot index)
 * with the expiry in a `Float64Array`.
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
  /** Infinity when not set */
  readonly #maxTTL: Milliseconds;
  /** 0 when exact */
  readonly #clockCacheMs: ClockCacheMs | 0;
  /** Time reused until the timer drops it, or NO_TIME */
  #cachedNow = NO_TIME;
  readonly #dropCachedNow = (): void => {
    this.#cachedNow = NO_TIME;
  };
  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  /** key -> slot. Its insertion order is the queue order (SIEVE never reorders). */
  readonly #map = new Map<TKey, number>();
  readonly #keys: TKey[] = [];
  readonly #values: TValue[] = [];
  /** Expiry times on the monotonic clock (see getNow), not epoch times */
  #expiries: Float64Array;
  #visited: Uint8Array;
  /** Slot of the next newer entry */
  #prev: Int32Array;
  /** Slot of the next older entry, or the next free slot */
  #next: Int32Array;
  /** Newest entry */
  #head = NIL;
  /** Oldest entry */
  #tail = NIL;
  /** SIEVE hand, moves from the oldest towards the newest entries */
  #hand = NIL;
  /** Top of the stack of free slots (chained through #next) */
  #free = NIL;
  /** Slots in [0, #used) were handed out at least once */
  #used = 0;

  constructor(params: TimeSieveCacheParams<TValue, TKey>) {
    const {
      maxSize,
      touchOnHas = false,
      onEviction,
      defaultTTL,
      maxTTL,
      clockCacheMs = false,
    } = params;
    assertPositiveInteger(maxSize, "maxSize", MAX_SLOTS);
    assertPositiveInteger(defaultTTL, "ttl");
    if (maxTTL !== undefined) {
      assertPositiveInteger(maxTTL, "maxTTL");
    }
    assertClockCacheMs(clockCacheMs);
    this.#clockCacheMs = clockCacheMs === false ? 0 : clockCacheMs;
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#ttl = defaultTTL;
    this.#maxTTL = maxTTL ?? Infinity;
    // Lazy allocation: the arrays grow (doubling, capped at maxSize)
    const capacity = Math.min(INITIAL_CAPACITY, maxSize);
    this.#expiries = new Float64Array(capacity);
    this.#visited = new Uint8Array(capacity);
    this.#prev = new Int32Array(capacity);
    this.#next = new Int32Array(capacity);
  }

  get params(): ITimeSieveCache["params"] {
    const params: ITimeSieveCache["params"] = {
      maxSize: this.#maxSize,
      defaultTTL: this.#ttl,
    };
    if (this.#maxTTL !== Infinity) {
      params.maxTTL = this.#maxTTL;
    }
    if (this.#clockCacheMs !== 0) {
      params.clockCacheMs = this.#clockCacheMs;
    }
    return params;
  }

  get size(): number {
    return this.#map.size;
  }

  clear(): number {
    const { size } = this.#map;
    this.#map.clear();
    // release the references, the typed arrays are kept
    this.#keys.length = 0;
    this.#values.length = 0;
    this.#head = NIL;
    this.#tail = NIL;
    this.#hand = NIL;
    this.#free = NIL;
    this.#used = 0;
    return size;
  }

  has(key: TKey, options?: SieveCacheHasOptions): boolean {
    const slot = this.#map.get(key);
    if (slot === undefined) {
      return false;
    }
    if (this.#expiries[slot]! < this.#now()) {
      this.#expire(slot);
      return false;
    }
    if (options?.touch ?? this.#touchOnHas) {
      this.#touch(slot);
    }
    return true;
  }

  set(key: TKey, value: TValue, ttl?: Milliseconds): boolean {
    // false for NaN: the entry would never expire
    if (ttl !== undefined && !(ttl <= Infinity)) {
      throw new TypeError("Invalid ttl");
    }
    const map = this.#map;
    const existing = map.get(key);
    if (existing !== undefined) {
      // touch first: reading the visited bit after the stores is slower
      this.#touch(existing);
      this.#expiries[existing] = this.#getExpiry(ttl);
      this.#values[existing] = value;
      return false;
    }
    if (map.size < this.#maxSize) {
      map.set(key, this.#link(this.#alloc(), key, value, ttl));
      return true;
    }
    // Full: the new entry takes the slot of the victim. The victim is
    // detached and the new entry committed before `onEviction` is called, so
    // a callback re-entering the cache sees a consistent state.
    const slot = this.#selectVictim();
    const evictedKey = this.#keys[slot]!;
    const evictedValue = this.#values[slot]!;
    map.delete(evictedKey);
    this.#unlink(slot);
    map.set(key, this.#link(slot, key, value, ttl));
    this.#onEviction?.(evictedKey, evictedValue);
    return true;
  }

  get(key: TKey): TValue | undefined {
    const slot = this.#map.get(key);
    if (slot === undefined) {
      return undefined;
    }
    if (this.#expiries[slot]! < this.#now()) {
      this.#expire(slot);
      return undefined;
    }
    this.#touch(slot);
    return this.#values[slot];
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
    const slot = this.#map.get(key);
    return slot === undefined || this.#expiries[slot]! < this.#now()
      ? undefined
      : this.#values[slot];
  }

  expiresIn(key: TKey): Milliseconds | undefined {
    const slot = this.#map.get(key);
    if (slot === undefined) {
      return undefined;
    }
    const remaining = this.#expiries[slot]! - this.#now();
    return remaining < 0 ? undefined : Math.round(remaining);
  }

  expiresAt(key: TKey): EpochTimeInMilliseconds | undefined {
    const slot = this.#map.get(key);
    return slot === undefined
      ? undefined
      : Math.round(Date.now() + (this.#expiries[slot]! - getNow()));
  }

  delete(key: TKey): boolean {
    const slot = this.#map.get(key);
    if (slot === undefined) {
      return false;
    }
    this.#remove(slot);
    return true;
  }

  *[Symbol.iterator](): IterableIterator<[TKey, TValue]> {
    // Iterating the map (oldest first) stays valid when entries are deleted,
    // expired or the cache is cleared while iterating.
    for (const [key, slot] of this.#map) {
      yield [key, this.#values[slot]!];
    }
  }

  /** Time used to check the expiry, reused for clockCacheMs */
  #now(): Milliseconds {
    if (this.#cachedNow !== NO_TIME) {
      return this.#cachedNow;
    }
    const now = getNow();
    if (this.#clockCacheMs !== 0) {
      this.#cachedNow = now;
      const timer = setTimeout(this.#dropCachedNow, this.#clockCacheMs);
      // not available in browsers, where it is not needed either
      (timer as { unref?: () => void }).unref?.();
    }
    return now;
  }

  /** Expiry time on the monotonic clock (see getNow) */
  #getExpiry(ttl: Milliseconds | undefined): Milliseconds {
    // Never the cached time: a late one would shorten the ttl, ie: getOrSet
    // with a slow synchronous function
    const now = getNow();
    if (this.#cachedNow !== NO_TIME) {
      this.#cachedNow = now;
    }
    return now + Math.min(ttl ?? this.#ttl, this.#maxTTL);
  }

  #expire(slot: number): void {
    const key = this.#keys[slot]!;
    const value = this.#values[slot]!;
    this.#remove(slot);
    this.#onEviction?.(key, value);
  }

  /**
   * Remove the entry, release its references and its slot.
   */
  #remove(slot: number): void {
    this.#map.delete(this.#keys[slot]!);
    this.#unlink(slot);
    this.#keys[slot] = undefined as unknown as TKey;
    this.#values[slot] = undefined as unknown as TValue;
    this.#next[slot] = this.#free;
    this.#free = slot;
  }

  /**
   * Mark the entry as visited. Writing the bit costs as much as the map
   * lookup, while it is usually already set on a hit (the hand clears it once
   * per pass): reading it first makes most hits store free.
   */
  #touch(slot: number): void {
    if (this.#visited[slot] === 0) {
      this.#visited[slot] = 1;
    }
  }

  /**
   * A free slot, the cache must not be full.
   */
  #alloc(): number {
    const free = this.#free;
    if (free !== NIL) {
      this.#free = this.#next[free]!;
      return free;
    }
    if (this.#used === this.#prev.length) {
      this.#grow();
    }
    return this.#used++;
  }

  /**
   * Double the capacity of the slot arrays (capped at maxSize). Cold path,
   * kept out of #alloc so that `set` stays small enough to be inlined.
   */
  #grow(): void {
    const capacity = Math.min(this.#used * 2, this.#maxSize);
    this.#expiries = resize(this.#expiries, capacity);
    this.#visited = resize(this.#visited, capacity);
    this.#prev = resize(this.#prev, capacity);
    this.#next = resize(this.#next, capacity);
  }

  /**
   * Store the entry in the slot, as the newest one.
   */
  #link(
    slot: number,
    key: TKey,
    value: TValue,
    ttl: Milliseconds | undefined
  ): number {
    const head = this.#head;
    this.#keys[slot] = key;
    this.#values[slot] = value;
    this.#expiries[slot] = this.#getExpiry(ttl);
    this.#visited[slot] = 0;
    this.#prev[slot] = NIL;
    this.#next[slot] = head;
    if (head === NIL) {
      this.#tail = slot;
    } else {
      this.#prev[head] = slot;
    }
    this.#head = slot;
    return slot;
  }

  /**
   * Remove the slot from the queue, the hand moves to the next newer entry.
   */
  #unlink(slot: number): void {
    const newer = this.#prev[slot]!;
    const older = this.#next[slot]!;
    if (this.#hand === slot) {
      this.#hand = newer;
    }
    if (newer === NIL) {
      this.#head = older;
    } else {
      this.#next[newer] = older;
    }
    if (older === NIL) {
      this.#tail = newer;
    } else {
      this.#prev[older] = newer;
    }
  }

  /**
   * From the hand (or the oldest entry), visited entries get a second chance
   * (their bit is cleared) until an unvisited one is found: the victim. The
   * hand moves past it. The cache must not be empty.
   */
  #selectVictim(): number {
    const visited = this.#visited;
    const prev = this.#prev;
    let slot = this.#hand === NIL ? this.#tail : this.#hand;
    while (visited[slot] === 1) {
      visited[slot] = 0;
      slot = prev[slot]!;
      if (slot === NIL) {
        slot = this.#tail;
      }
    }
    this.#hand = prev[slot]!;
    return slot;
  }
}
