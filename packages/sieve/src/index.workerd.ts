/**
 * Cloudflare Workers build: TimeSieveCache reads the clock on every expiry check, as a
 * timer is lost at the end of the request. Selected by the "workerd" export
 * condition.
 */
export type { SieveCacheParams } from "./sieve-cache";
export { SieveCache } from "./sieve-cache";
export type { ISieveCache } from "./sieve-cache.interface";
export type { TimeSieveCacheParams } from "./time-sieve-cache";
export { TimeSieveCache } from "./time-sieve-cache.workerd";
export type { ITimeSieveCache } from "./time-sieve-cache.interface";
export type {
  BaseCacheKeyTypes,
  ClockCacheMs,
  SieveCacheHasOptions,
  SupportedCacheValues,
} from "./types";
