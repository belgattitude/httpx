import type {
  BaseCacheKeyTypes,
  SieveCacheHasOptions,
  SupportedCacheValues,
} from "./types";

export interface ISieveCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> {
  /**
   * The parameters the cache was created with.
   */
  readonly params: {
    maxSize: number;
  };

  /**
   * The current number of items in the cache.
   */
  readonly size: number;

  /**
   * Remove all items (without calling `onEviction`).
   * @returns the number of removed items
   */
  clear: () => number;

  /**
   * Check if a key exists. Does not mark the item as visited unless
   * `touch` (or the `touchOnHas` constructor option) is true.
   */
  has: (key: TKey, options?: SieveCacheHasOptions) => boolean;

  /**
   * Get a value and mark it as visited.
   * @returns the value or undefined when missing
   */
  get: (key: TKey) => TValue | undefined;

  /**
   * Set a value. An existing item is overwritten and marked as visited.
   * @returns true when a new entry was created, false when overwritten
   */
  set: (key: TKey, value: TValue) => boolean;

  /**
   * Get the value or compute, store and return it.
   */
  getOrSet: <T extends TValue>(
    key: TKey,
    valueOrFn: T | (() => T),
    options?: {
      forceRevalidate?: boolean;
    }
  ) => T;

  /**
   * Get a value without marking it as visited.
   */
  peek: (key: TKey) => TValue | undefined;

  /**
   * Delete an item (without calling `onEviction`).
   * @returns true when the item existed
   */
  delete: (key: TKey) => boolean;

  /**
   * Iterate over entries, oldest first (insertion order).
   */
  [Symbol.iterator]: () => IterableIterator<[TKey, TValue]>;
}
