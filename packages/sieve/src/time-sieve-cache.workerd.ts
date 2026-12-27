import {
  assertClockCacheMs,
  TimeSieveCache as BaseTimeSieveCache,
  type TimeSieveCacheParams,
} from "./time-sieve-cache";
import type { BaseCacheKeyTypes, SupportedCacheValues } from "./types";

/**
 * TimeSieveCache for Cloudflare Workers: the clock is read on every expiry check,
 * whatever the `clockCacheMs`. Reusing the time needs a timer, and it's lost at
 * the end of the request that created it: the time would never be read again.
 */
export class TimeSieveCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> extends BaseTimeSieveCache<TValue, TKey> {
  constructor(params: TimeSieveCacheParams<TValue, TKey>) {
    // Same errors as the other platforms
    assertClockCacheMs(params.clockCacheMs ?? false);
    super({ ...params, clockCacheMs: false });
  }
}
