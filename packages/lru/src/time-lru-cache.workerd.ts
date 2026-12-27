import {
  assertClockCacheMs,
  TimeLruCache as BaseTimeLruCache,
  type TimeLruCacheParams,
} from "./time-lru-cache";
import type { BaseCacheKeyTypes, SupportedCacheValues } from "./types";

/**
 * TimeLruCache for Cloudflare Workers: the clock is read on every access,
 * whatever the `clockCacheMs`. Reusing the time needs a timer, and it's lost at
 * the end of the request that created it: the time would never be read again.
 */
export class TimeLruCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> extends BaseTimeLruCache<TValue, TKey> {
  constructor(params: TimeLruCacheParams<TValue, TKey>) {
    // Same errors as the other platforms
    assertClockCacheMs(params.clockCacheMs ?? false);
    super({ ...params, clockCacheMs: false });
  }
}
