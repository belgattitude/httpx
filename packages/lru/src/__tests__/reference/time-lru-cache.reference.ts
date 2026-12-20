// Test-only reference: the original linked-node implementation, kept to differential-test the index-based TimeLruCache.
import { DoublyLinkedNode } from "../../doubly-linked-node";
import type { LruCacheParams } from "../../lru-cache";
import type { ITimeLruCache } from "../../time-lru-cache.interface";
import type {
  BaseCacheKeyTypes,
  EpochTimeInMilliseconds,
  LruCacheHasOptions,
  Milliseconds,
  SupportedCacheValues,
} from "../../types";

type TimeLruCacheEntry<TValue, TKey extends BaseCacheKeyTypes = string> = {
  value: TValue;
  expiry: EpochTimeInMilliseconds;
  node: DoublyLinkedNode<TValue, TKey>;
};

export type ReferenceTimeLruCacheParams<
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
};

const assertPositiveInteger = (value: number, name: string): void => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new TypeError(`Invalid ${name}`);
  }
};

/**
 * Double linked list based lru cache that supports get in O(1) and time to live for each entry
 */
export class ReferenceTimeLruCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> implements ITimeLruCache<TValue, TKey> {
  readonly #maxSize: number;
  readonly #touchOnHas: boolean;

  readonly #ttl: Milliseconds;
  readonly #maxTTL: Milliseconds | undefined;

  readonly #onEviction?: ((key: TKey, value: TValue) => void) | undefined;

  readonly #cache: Map<TKey, TimeLruCacheEntry<TValue, TKey>>;
  #head: DoublyLinkedNode<TValue, TKey> | null = null;
  #tail: DoublyLinkedNode<TValue, TKey> | null = null;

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
  constructor(params: ReferenceTimeLruCacheParams<TValue, TKey>) {
    const {
      maxSize,
      touchOnHas = false,
      onEviction,
      defaultTTL,
      maxTTL,
    } = params;
    assertPositiveInteger(maxSize, "maxSize");
    assertPositiveInteger(defaultTTL, "ttl");
    if (maxTTL !== undefined) {
      assertPositiveInteger(maxTTL, "maxTTL");
    }

    this.#touchOnHas = touchOnHas;
    this.#onEviction = onEviction;
    this.#maxSize = maxSize;
    this.#ttl = defaultTTL;
    this.#maxTTL = maxTTL;
    this.#cache = new Map();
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
    this.#head = null;
    this.#tail = null;
    return size;
  }

  has(key: TKey, options?: LruCacheHasOptions): boolean {
    const value = this.#cache.get(key);
    const hasEntry = value !== undefined;
    const hasExpired = hasEntry && value.expiry < Date.now();

    if (hasExpired) {
      if (this.#onEviction) {
        this.#onEviction(key, value.value);
      }
      this.#removeNode(value.node);
      this.#cache.delete(key);
      return false;
    }

    if (hasEntry && (options?.touch ?? this.#touchOnHas)) {
      this.#moveToHead(value.node);
    }
    return hasEntry;
  }

  set(key: TKey, value: TValue, ttl?: Milliseconds): boolean {
    const existing = this.#cache.get(key);
    if (existing !== undefined) {
      existing.value = value;
      existing.expiry = this.#getExpiry(ttl);
      this.#moveToHead(existing.node);
      return false;
    }

    const newNode = new DoublyLinkedNode(key);
    const data: TimeLruCacheEntry<TValue, TKey> = {
      value,
      expiry: this.#getExpiry(ttl),
      node: newNode,
    };

    this.#cache.set(key, data);
    this.#moveToHead(newNode);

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
    return Date.now() + Math.min(ttl ?? this.#ttl, this.#maxTTL ?? Infinity);
  }

  get(key: TKey): TValue | undefined {
    const data = this.#cache.get(key);
    if (data === undefined) {
      return undefined;
    }
    if (data.expiry < Date.now()) {
      if (this.#onEviction) {
        this.#onEviction(key, data.value);
      }
      this.#removeNode(data.node);
      this.#cache.delete(key);
      return undefined;
    }

    this.#moveToHead(data.node);

    return data.value;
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
    const val = this.#cache.get(key);
    if (val === undefined) {
      return undefined;
    }
    return val.expiry < Date.now() ? undefined : val.value;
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
    const val = this.#cache.get(key);
    if (val === undefined) {
      return undefined;
    }
    const remaining = val.expiry - Date.now();
    return remaining < 0 ? undefined : remaining;
  }

  /**
   * Return the expiry time of an item (epoch milliseconds), or undefined if
   * the item doesn't exist. Returned for expired items not evicted yet.
   * Doesn't mark the item as recently used nor evict expired items.
   */
  expiresAt(key: TKey): EpochTimeInMilliseconds | undefined {
    return this.#cache.get(key)?.expiry;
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
    const tailKey = this.#tail.key;
    const tailData = this.#cache.get(tailKey);
    this.#removeNode(this.#tail);
    if (this.#onEviction && tailData !== undefined) {
      this.#onEviction(tailKey, tailData.value);
    }
    this.#cache.delete(tailKey);
  }
}
