import { DoublyLinkedNode } from "./doubly-linked-node";
import type { ILruCache } from "./lru-cache.interface";
import type {
  BaseCacheKeyTypes,
  LruCacheHasOptions,
  SupportedCacheValues,
} from "./types";

type LruCacheEntry<TValue, TKey extends BaseCacheKeyTypes = string> = {
  value: TValue;
  node: DoublyLinkedNode<TValue, TKey>;
};

export type LruCacheParams<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> = {
  /**
   * The maximum number of items that the cache can hold.
   */
  maxSize: number;
  /**
   * If true, the item will be marked as recently used when calling has.
   * @default false
   */
  touchOnHas?: boolean;
  /**
   * Callback that will be called when an item is evicted from the cache.
   * Useful for side effects or for items like object URLs that need explicit cleanup (revokeObjectURL).
   *
   * The item is already removed: the callback can use the cache, ie: `set` it again.
   * Keeping some items this way needs others that can be evicted, otherwise it never ends.
   */
  onEviction?: (key: TKey, value: TValue) => void;
};

/**
 * Double-linked list based lru cache that supports get in O(1)
 */
export class LruCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> implements ILruCache<TValue, TKey> {
  readonly #maxSize: number;
  readonly #touchOnHas: boolean;
  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  readonly #cache: Map<TKey, LruCacheEntry<TValue, TKey>>;
  #head: DoublyLinkedNode<TValue, TKey> | null = null;
  #tail: DoublyLinkedNode<TValue, TKey> | null = null;

  /**
   * Create a new LruCache instance.
   *
   * 👉 As an alternative to constructor, consider using the helper
   * `getOrCreateLruCache` to ensure only one instance is created.
   *
   * @example
   * ```typescript
   * import { LruCache } from '@httpx/lru';
   *
   * const lru = new LruCache({ maxSize: 1000 });
   *
   * lru.set('🦄', ['cool', 'stuff']);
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
  constructor(params: LruCacheParams<TValue, TKey>) {
    const { maxSize, touchOnHas = false, onEviction } = params;
    if (!Number.isSafeInteger(maxSize) || maxSize < 1) {
      throw new TypeError("Invalid maxSize");
    }
    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#cache = new Map();
  }

  get params(): ILruCache["params"] {
    return {
      maxSize: this.#maxSize,
    };
  }

  /**
   * Return the current number of items in the cache
   */
  get size(): number {
    return this.#cache.size;
  }

  clear(): number {
    const { size } = this.#cache;
    this.#cache.clear();
    this.#head = null;
    this.#tail = null;
    return size;
  }

  has(key: TKey, options?: LruCacheHasOptions): boolean {
    const entry = this.#cache.get(key);
    if (entry !== undefined && (options?.touch ?? this.#touchOnHas)) {
      this.#moveToHead(entry.node);
    }
    return entry !== undefined;
  }

  set(key: TKey, value: TValue): boolean {
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      existing.value = value;
      this.#moveToHead(existing.node);
      return false;
    }

    const newNode = new DoublyLinkedNode(key);
    const data: LruCacheEntry<TValue, TKey> = { value, node: newNode };

    this.#cache.set(key, data);
    this.#moveToHead(newNode);

    if (this.#cache.size > this.#maxSize) {
      this.#removeTail();
    }
    return true;
  }

  get(key: TKey): TValue | undefined {
    const data = this.#cache.get(key);
    if (data === undefined) {
      return undefined;
    }
    this.#moveToHead(data.node);
    return data.value;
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
    const node = this.#cache.get(key)?.node;
    if (node === undefined) {
      return false;
    }
    this.#removeNode(node);
    return this.#cache.delete(key);
  }

  /**
   * Iterate over the cache from the least recently used to the most recently used.
   *
   * Iterating over results does not mark the items as recently.
   *
   * @yields The `[key, value]` entries, from the least to the most recently used
   *
   * @example
   * ```typescript
   * import { LruCache } from '@httpx/lru';
   *
   * const lru = new LruCache({ maxSize: 2 });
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
    let current = this.#tail;

    while (current) {
      const data = this.#cache.get(current.key);
      if (data !== undefined) {
        yield [current.key, data.value];
      }
      current = current.prev;
    }
  }

  #moveToHead(node: DoublyLinkedNode<TValue, TKey>): void {
    if (node === this.#head) {
      return;
    }
    this.#removeNode(node);
    node.next = this.#head;
    node.prev = null;
    if (this.#head) {
      this.#head.prev = node;
    }
    this.#head = node;
    this.#tail ??= node;
  }

  #removeNode(node: DoublyLinkedNode<TValue, TKey>): void {
    if (node.prev) {
      node.prev.next = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    }
    if (node === this.#head) {
      this.#head = node.next;
    }
    if (node === this.#tail) {
      this.#tail = node.prev;
    }
  }

  #removeTail(): void {
    if (this.#tail === null) {
      return;
    }
    const { key } = this.#tail;
    const data = this.#cache.get(key);
    // Removed before the callback: it can use the cache, or throw
    this.#removeNode(this.#tail);
    this.#cache.delete(key);
    if (data !== undefined) {
      this.#onEviction?.(key, data.value);
    }
  }
}
