/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the cache map */
import type { ISieveCache } from "./sieve-cache.interface";
import { MAX_SLOTS, SieveSlots } from "./sieve-slots";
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

  /** key -> slot */
  readonly #cache = new Map<TKey, number>();
  readonly #slots: SieveSlots<TKey, TValue>;

  constructor(params: SieveCacheParams<TValue, TKey>) {
    const { maxSize, touchOnHas = false, onEviction } = params;
    if (!Number.isSafeInteger(maxSize) || maxSize < 1 || maxSize >= MAX_SLOTS) {
      throw new TypeError("Invalid maxSize");
    }
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#slots = new SieveSlots(maxSize, false);
  }

  get params(): ISieveCache["params"] {
    return { maxSize: this.#maxSize };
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
    if (options?.touch ?? this.#touchOnHas) {
      this.#slots.visited[slot] = 1;
    }
    return true;
  }

  set(key: TKey, value: TValue): boolean {
    const slots = this.#slots;
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      slots.values[existing] = value;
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
    this.#cache.set(key, slots.add(key, value));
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
    this.#slots.visited[slot] = 1;
    return this.#slots.values[slot];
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
    const slot = this.#cache.get(key);
    return slot === undefined ? undefined : this.#slots.values[slot];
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
    // never reorders). It stays valid when entries are deleted or the cache
    // is cleared while iterating.
    for (const [key, slot] of this.#cache) {
      yield [key, this.#slots.values[slot]!];
    }
  }
}
