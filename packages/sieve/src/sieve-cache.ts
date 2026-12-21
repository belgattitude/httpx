/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the map or the queue links */
import type { ISieveCache } from "./sieve-cache.interface";
import {
  assertPositiveInteger,
  INITIAL_CAPACITY,
  MAX_SLOTS,
  NIL,
  resize,
} from "./sieve-utils";
import type {
  BaseCacheKeyTypes,
  SieveCacheHasOptions,
  SupportedCacheValues,
} from "./types";

export type SieveCacheParams<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> = {
  /**
   * The maximum number of items that the cache can hold.
   */
  maxSize: number;
  /**
   * If true, `has` marks the item as visited.
   * @default false
   */
  touchOnHas?: boolean;
  /**
   * Callback called when an item is evicted from the cache.
   * Useful for side effects or items needing explicit cleanup (revokeObjectURL).
   */
  onEviction?: (key: TKey, value: TValue) => void;
};

/**
 * SIEVE cache: a FIFO queue where hits only set a "visited" bit and a moving
 * hand evicts the first unvisited item. O(1) operations, no reordering on get.
 *
 * Entries live in parallel arrays addressed by a slot index (typed arrays for
 * the queue links and the visited bit) instead of one node object per entry.
 * @link https://yazhuozhang.com/assets/pdf/nsdi24-sieve.pdf
 *
 * @example
 * ```typescript
 * import { SieveCache } from '@httpx/sieve';
 *
 * const cache = new SieveCache({ maxSize: 1000 });
 * cache.set('🦄', ['cool', 'stuff']);
 * cache.get('🦄'); // ['cool', 'stuff']
 * ```
 */
export class SieveCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> implements ISieveCache<TValue, TKey> {
  readonly #maxSize: number;
  readonly #touchOnHas: boolean;
  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  /** key -> slot. Its insertion order is the queue order (SIEVE never reorders). */
  readonly #map = new Map<TKey, number>();
  readonly #keys: TKey[] = [];
  readonly #values: TValue[] = [];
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

  constructor(params: SieveCacheParams<TValue, TKey>) {
    const { maxSize, touchOnHas = false, onEviction } = params;
    assertPositiveInteger(maxSize, "maxSize", MAX_SLOTS);
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    // Lazy allocation: the arrays grow (doubling, capped at maxSize)
    const capacity = Math.min(INITIAL_CAPACITY, maxSize);
    this.#visited = new Uint8Array(capacity);
    this.#prev = new Int32Array(capacity);
    this.#next = new Int32Array(capacity);
  }

  get params(): ISieveCache["params"] {
    return { maxSize: this.#maxSize };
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
    if (options?.touch ?? this.#touchOnHas) {
      this.#touch(slot);
    }
    return true;
  }

  set(key: TKey, value: TValue): boolean {
    const map = this.#map;
    const existing = map.get(key);
    if (existing !== undefined) {
      // touch first: reading the visited bit after the values store is slower
      this.#touch(existing);
      this.#values[existing] = value;
      return false;
    }
    if (map.size < this.#maxSize) {
      map.set(key, this.#link(this.#alloc(), key, value));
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
    map.set(key, this.#link(slot, key, value));
    this.#onEviction?.(evictedKey, evictedValue);
    return true;
  }

  get(key: TKey): TValue | undefined {
    const slot = this.#map.get(key);
    if (slot === undefined) {
      return undefined;
    }
    this.#touch(slot);
    return this.#values[slot];
  }

  getOrSet<T extends TValue>(
    key: TKey,
    valueOrFn: T | (() => T),
    options?: {
      forceRevalidate?: boolean;
    }
  ): T {
    const val = this.get(key);
    if (val === undefined || options?.forceRevalidate === true) {
      const value = typeof valueOrFn === "function" ? valueOrFn() : valueOrFn;
      this.set(key, value as unknown as TValue);
      return value;
    }
    return val as unknown as T;
  }

  peek(key: TKey): TValue | undefined {
    const slot = this.#map.get(key);
    return slot === undefined ? undefined : this.#values[slot];
  }

  delete(key: TKey): boolean {
    const slot = this.#map.get(key);
    if (slot === undefined) {
      return false;
    }
    this.#map.delete(key);
    this.#unlink(slot);
    // release the references and the slot
    this.#keys[slot] = undefined as unknown as TKey;
    this.#values[slot] = undefined as unknown as TValue;
    this.#next[slot] = this.#free;
    this.#free = slot;
    return true;
  }

  *[Symbol.iterator](): IterableIterator<[TKey, TValue]> {
    // Iterating the map (oldest first) stays valid when entries are deleted
    // or the cache is cleared while iterating.
    for (const [key, slot] of this.#map) {
      yield [key, this.#values[slot]!];
    }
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
    this.#visited = resize(this.#visited, capacity);
    this.#prev = resize(this.#prev, capacity);
    this.#next = resize(this.#next, capacity);
  }

  /**
   * Store the entry in the slot, as the newest one.
   */
  #link(slot: number, key: TKey, value: TValue): number {
    const head = this.#head;
    this.#keys[slot] = key;
    this.#values[slot] = value;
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
