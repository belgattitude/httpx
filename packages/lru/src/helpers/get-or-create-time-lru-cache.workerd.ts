import type {
  TimeLruCache as BaseTimeLruCache,
  TimeLruCacheParams,
} from "../time-lru-cache";
import { TimeLruCache } from "../time-lru-cache.workerd";
import type { BaseCacheKeyTypes, SupportedCacheValues } from "../types";
import {
  getOrCreateInstance,
  type GetOrCreateTimeLruCacheOptions,
} from "./get-or-create-time-lru-cache";

/**
 * Creates or retrieves a singleton TimeLruCache instance by name
 * ensuring that only one instance exists for each unique name.
 *
 * This helper function relies on globalThis to store and retrieve
 * the instance.
 *
 * @example
 * ```typescript
 * import { getOrCreateTimeLruCache } from '@httpx/lru';
 *
 * const ttlLru = getOrCreateTimeLruCache('main-cache', { maxSize: 500, defaultTTL: 60000 });
 * ```
 *
 * @warning The same name must always be used with consistent TValue and TKey types.
 *          Calling this function with different type parameters for the same name will cause
 *          type safety violations and unexpected behavior.
 */
export const getOrCreateTimeLruCache = <
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
>(
  name: string,
  lruCacheParams: TimeLruCacheParams<TValue, TKey>,
  options?: GetOrCreateTimeLruCacheOptions
): BaseTimeLruCache<TValue, TKey> =>
  getOrCreateInstance(TimeLruCache, name, lruCacheParams, options);
