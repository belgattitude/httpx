import type { ISieveCache } from "./sieve-cache.interface";
import type {
  BaseCacheKeyTypes,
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
    /** Only when a resolution is used */
    ttlResolution?: Milliseconds;
  };

  /**
   * Set a value with an optional ttl (defaults to `defaultTTL`, capped by `maxTTL`).
   * @throws TypeError if the supplied ttl is not a positive safe integer.
   * @returns true when a new entry was created, false when overwritten
   */
  set: (key: TKey, value: TValue, ttl?: Milliseconds) => boolean;

  /**
   * @throws TypeError if the supplied ttl is not a positive safe integer.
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
   */
  expiresAt: (key: TKey) => EpochTimeInMilliseconds | undefined;
}
