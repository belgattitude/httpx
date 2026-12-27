import type { ISieveCache } from "./sieve-cache.interface";
import type {
  BaseCacheKeyTypes,
  ClockCacheMs,
  EpochTimeInMilliseconds,
  Milliseconds,
  SupportedCacheValues,
} from "./types";

export interface ITimeSieveCache<
  TValue extends SupportedCacheValues = SupportedCacheValues,
  TKey extends BaseCacheKeyTypes = string,
> extends ISieveCache<TValue, TKey> {
  readonly params: {
    maxSize: number;
    defaultTTL: Milliseconds;
    maxTTL?: Milliseconds;
    /** Unless the clock is read on every expiry check (false) */
    clockCacheMs?: ClockCacheMs;
  };

  /**
   * Set a value with an optional ttl (defaults to `defaultTTL`, capped by `maxTTL`).
   * @throws TypeError if the supplied ttl isn't a number.
   * @returns true when a new entry was created, false when overwritten
   */
  set: (key: TKey, value: TValue, ttl?: Milliseconds) => boolean;

  /**
   * @throws TypeError if the supplied ttl isn't a number.
   */
  getOrSet: <T extends TValue>(
    key: TKey,
    valueOrFn: T | (() => T),
    options?: {
      ttl?: Milliseconds;
      forceRevalidate?: boolean;
    }
  ) => T;

  /**
   * Remaining time to live in ms, undefined when missing or expired.
   */
  expiresIn: (key: TKey) => Milliseconds | undefined;

  /**
   * Expiry timestamp (epoch in ms), undefined when missing.
   *
   * It's computed from the current system time and remaining time on the ttl
   * clock, so it can differ by a millisecond between calls.
   */
  expiresAt: (key: TKey) => EpochTimeInMilliseconds | undefined;
}
