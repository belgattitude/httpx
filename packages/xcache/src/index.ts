export type { CacheKeyTuple, CacheStringKey } from "./cache-key";
export type {
  CacheTagDefinitions,
  CacheTags,
  InferCacheTag,
} from "./cache-tags";
export { defineCacheTags } from "./cache-tags";
export { CacheCompress } from "./compress/cache-compress";
export type {
  CacheCompressAlgorithm,
  CacheCompressContent,
  CacheCompressEncoding,
  CacheCompressorConfig,
  CacheCompressResult,
  CacheCompressSuccessMeta,
  CacheCompressTimings,
  CacheDecompressTimings,
  ICacheCompressor,
} from "./compress/types";
export { createCacheFn } from "./create-cache-fn";
// serializers requiring an optional peer dependency have their own entry
// (@httpx/xcache/superjson, /devalue, /cbor-x)
export { JsonSerializer } from "./serializer/json-serializer";
export type {
  ICacheBinarySerializer,
  ICacheSerializer,
  ICacheSerializerJsonDetection,
} from "./serializer/types";
export type { XMemCacheRetryOptions } from "./retry";
export type {
  CacheableAsyncFunction,
  XCacheRunAsyncParams,
} from "./x-cache.types";
export type {
  XMemCacheConfig,
  XMemCacheEntryInfo,
  XMemCacheLruOptions,
  XMemCacheOptions,
  XMemCacheRunAsyncEntryResult,
  XMemCacheRunAsyncParams,
  XMemCacheStats,
  XMemCacheTagInfo,
  XMemCacheTotals,
} from "./x-mem-cache";
export { XMemCache } from "./x-mem-cache";
export { isXMemCacheEntry } from "./x-mem-cache-entry";
export type {
  XMemCacheEntry,
  XMemCacheEntryUsage,
  XMemCacheTimings,
} from "./x-mem-cache-entry";
// part of the runAsync signature: must be nameable in the declarations of
// the projects exporting it (ie: createCacheFn result)
export type { SupportedCacheValues } from "@httpx/lru";
