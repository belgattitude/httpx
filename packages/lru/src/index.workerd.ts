/**
 * Cloudflare Workers build: TimeLruCache reads the clock on every access, as a
 * timer is lost at the end of the request. Selected by the "workerd" export
 * condition.
 */
export type { GetOrCreateLruCacheOptions } from "./helpers/get-or-create-lru-cache";
export { getOrCreateLruCache } from "./helpers/get-or-create-lru-cache";
export type { GetOrCreateTimeLruCacheOptions } from "./helpers/get-or-create-time-lru-cache";
export { getOrCreateTimeLruCache } from "./helpers/get-or-create-time-lru-cache.workerd";
export type { LruCacheParams } from "./lru-cache";
export { LruCache } from "./lru-cache";
export type { ILruCache } from "./lru-cache.interface";
export { NullLruCache } from "./null-lru-cache";
export { NullTimeLruCache } from "./null-time-lru-cache";
export type { TimeLruCacheParams } from "./time-lru-cache";
export { TimeLruCache } from "./time-lru-cache.workerd";
export type { ITimeLruCache } from "./time-lru-cache.interface";
export type {
  BaseCacheKeyTypes,
  ClockCacheMs,
  LruCacheHasOptions,
  SupportedCacheValues,
} from "./types";
