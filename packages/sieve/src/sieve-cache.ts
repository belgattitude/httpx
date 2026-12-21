import type { ISieveCache } from "./sieve-cache.interface";
import { SieveNode } from "./sieve-node";
import { SieveQueue } from "./sieve-queue";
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

  readonly #cache = new Map<TKey, SieveNode<TValue, TKey>>();
  readonly #queue = new SieveQueue<SieveNode<TValue, TKey>, TKey>();

  constructor(params: SieveCacheParams<TValue, TKey>) {
    const { maxSize, touchOnHas = false, onEviction } = params;
    if (!Number.isSafeInteger(maxSize) || maxSize < 1) {
      throw new TypeError("Invalid maxSize");
    }
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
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
    this.#queue.clear();
    return size;
  }

  has(key: TKey, options?: SieveCacheHasOptions): boolean {
    const node = this.#cache.get(key);
    if (node === undefined) {
      return false;
    }
    if (options?.touch ?? this.#touchOnHas) {
      node.visited = true;
    }
    return true;
  }

  set(key: TKey, value: TValue): boolean {
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      existing.value = value;
      existing.visited = true;
      return false;
    }
    // The victim is detached first, the new entry committed, and only then
    // `onEviction` is called: a callback re-entering the cache sees a
    // consistent state.
    const victim = this.#cache.size >= this.#maxSize ? this.#evict() : null;
    const node = new SieveNode(key, value);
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
    node.visited = true;
    return node.value;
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
    return this.#cache.get(key)?.value;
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
    // entries are deleted or the cache is cleared while iterating.
    for (const [key, node] of this.#cache) {
      yield [key, node.value];
    }
  }

  /**
   * Detach the victim from the cache, `onEviction` is up to the caller.
   */
  #evict(): SieveNode<TValue, TKey> | null {
    const victim = this.#queue.selectVictim();
    if (victim !== null) {
      this.#queue.remove(victim);
      this.#cache.delete(victim.key);
    }
    return victim;
  }
}
