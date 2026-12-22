import { XMemCache, type XMemCacheOptions } from "./x-mem-cache";

/**
 * Create a cached runAsync function bound to a new XMemCache instance.
 *
 * @example
 * ```typescript
 * const runAsync = createCacheFn({ lru: { maxSize: 50, defaultTTL: 5000 } });
 * const { data } = await runAsync({ key: ['/api/data'], fn: () => fetchData() });
 * ```
 */
export const createCacheFn = <TTag extends string = string>(
  options: XMemCacheOptions
) => new XMemCache<TTag>(options).runAsync;
