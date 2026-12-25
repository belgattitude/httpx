import {
  type ClockCacheMs,
  type ITimeLruCache,
  type SupportedCacheValues,
  TimeLruCache,
} from "@httpx/lru";

import {
  type CacheKeyTuple,
  type CacheStringKey,
  genCacheKeyString,
} from "./cache-key";
import type {
  CacheCompressorConfig,
  CacheCompressSuccessMeta,
  CacheDecompressTimings,
  ICacheCompressor,
} from "./compress/types";
import { omitUndefined } from "./omit-undefined";
import { raceAbort } from "./race-abort";
import {
  type ResolvedRetry,
  resolveRetry,
  waitForRetry,
  type XMemCacheRetryOptions,
} from "./retry";
import { elapsedSince, now, roundMs } from "./timing";
import {
  createCompressedEntry,
  createNativeEntry,
  isXMemCacheEntry,
  type XMemCacheEntry,
  type XMemCacheEntryUsage,
  type XMemCacheTimings,
} from "./x-mem-cache-entry";

/**
 * Options of the lru created by XMemCache to store its entries.
 */
export type XMemCacheLruOptions = {
  /** Maximum number of entries, the least recently used are evicted first */
  maxSize: number;
  /** Default time to live of the entries in milliseconds */
  defaultTTL: number;
  /**
   * Maximum time to live of the entries in milliseconds: caps defaultTTL
   * and the ttl given to runAsync. Entries are still created as usual
   * (function, serializer, compressor), they just expire sooner (ie: a
   * very short cache in development). A positive integer, passed to the
   * lru (TimeLruCache maxTTL).
   *
   * @example
   * ```typescript
   * lru: { maxSize: 500, defaultTTL: 60_000, maxTTL: isDev ? 50 : undefined }
   * ```
   */
  maxTTL?: number | undefined;
  /**
   * How long the time is reused to check the expiry, in milliseconds (1 to
   * 10), or `false` to read the clock on every access: an expired entry is then
   * never returned. Passed to the lru (TimeLruCache clockCacheMs).
   *
   * @default false
   */
  clockCacheMs?: ClockCacheMs | false | undefined;
  /**
   * Called when an entry is evicted by the lru: capacity reached (least
   * recently used entry) or expired entry found when accessed. Not called
   * for entries removed by clear, clearExpired, invalidateTags or delete.
   */
  onEviction?: (key: CacheStringKey, entry: XMemCacheEntry) => void;
};

/**
 * XMemCache constructor options.
 */
export type XMemCacheOptions = {
  /**
   * Options of the lru storing the cache entries (created and owned by the
   * instance).
   *
   * @example
   * ```typescript
   * lru: { maxSize: 500, defaultTTL: 60_000 }
   * ```
   */
  lru: XMemCacheLruOptions;
  /**
   * The default namespace is used to prefix the cache key,
   * allowing for separation of cache entries. If not provided,
   * it will use 'default'. The default namespace can be overridden
   * when calling `runAsync`.
   */
  namespace?: string;
  /**
   * Optional compressor (ie: CacheCompress) to reduce the memory used by
   * the cached data. Without compressor, data is stored as-is.
   */
  compressor?: ICacheCompressor;
  /**
   * Enable or disable the cache globally. When disabled, the function is
   * always executed and nothing is read or written to the cache. Can be
   * overridden per call (runAsync `enabled` param).
   *
   * @example
   * ```typescript
   * enabled: process.env.XCACHE_ENABLED !== 'false'
   * ```
   * @default true
   */
  enabled?: boolean;
  /**
   * Enable or disable compression globally (when a compressor is set). When
   * disabled, entries are stored as-is (same cache keys, existing compressed
   * entries can still be read). Can be overridden per call
   * (runAsync `compressionEnabled` param).
   *
   * @example
   * ```typescript
   * // ie: no compression in development
   * compressionEnabled: process.env.NODE_ENV === 'production'
   * ```
   * @default true
   */
  compressionEnabled?: boolean;
  /**
   * Share the in-flight function execution between concurrent calls having
   * the same generated key (cache stampede protection): on a cache miss, the
   * function is executed once and its result (or error) is returned to all
   * the callers. Can be overridden per call (runAsync `dedupe` param).
   * @default true
   */
  dedupe?: boolean;
  /**
   * Retry the function when it fails. Can be overridden per call (runAsync
   * `retry` param).
   *
   * @example
   * ```typescript
   * retry: {
   *   maxAttempts: 3,
   *   shouldRetry: (error) => error instanceof HttpServiceUnavailable,
   * }
   * ```
   * @default false
   */
  retry?: false | XMemCacheRetryOptions;
};

/**
 * Parameters of XMemCache.runAsync and XMemCache.runAsyncEntry.
 */
export type XMemCacheRunAsyncParams<
  TResult extends SupportedCacheValues,
  TKey extends CacheKeyTuple,
  TTag extends string = string,
> = {
  /** Cache key, first element must be a non-empty string */
  key: TKey;
  /**
   * Async function to execute on cache miss. The signal (when provided)
   * aborts when the call is aborted, or with dedupe when all the waiting
   * calls are aborted.
   */
  fn: (params: { key: TKey; signal?: AbortSignal }) => Promise<TResult>;
  /** Override the default namespace */
  namespace?: string;
  /**
   * Time to live in milliseconds, defaults to the lru defaultTTL (capped by
   * the lru maxTTL)
   */
  ttl?: number;
  /**
   * Tags of the entry, to remove it with invalidateTags (ie: ["users",
   * "user:1"]). A function receives the result of fn, ie:
   * `(user) => [\`org:${user.orgId}\`]`. Empty strings are ignored.
   */
  tags?: readonly TTag[] | ((data: TResult) => readonly TTag[]);
  /** force a revalidation even if a cache entry exists */
  forceRevalidate?: boolean;
  /**
   * Enable or disable the cache for this call (overrides the global
   * `enabled` option). When disabled, the function is executed and the
   * cache is neither read nor written.
   */
  enabled?: boolean;
  /**
   * Enable or disable compression for this call (overrides the global
   * `compressionEnabled` option). When disabled, the entry is stored as-is.
   */
  compressionEnabled?: boolean;
  /**
   * Enable or disable the deduplication of concurrent calls for this call
   * (overrides the global `dedupe` option). When enabled, a call missing the
   * cache waits for the in-flight execution of the same key, if any. Calls
   * with `forceRevalidate` never wait for an in-flight execution, and
   * bypassed calls (cache disabled) are never deduplicated.
   */
  dedupe?: boolean;
  /**
   * Retry the function when it fails: false to never retry, or options
   * overriding the global `retry` ones. Without global options, `shouldRetry`
   * is required. With dedupe, the options of the first caller are used.
   */
  retry?: boolean | Partial<XMemCacheRetryOptions>;
  /**
   * Abort the call (ie: AbortController signal, AbortSignal.timeout()): the
   * call rejects with the signal reason as soon as it's aborted, even if the
   * function ignores the signal. Results of aborted executions are not
   * stored. With dedupe, the shared execution is only aborted when all the
   * waiting calls are aborted.
   */
  signal?: AbortSignal;
  /**
   * Origin of the call, added to the generated cache key to separate the
   * entries created by integrations (ie: "hono") from the ones created by
   * runAsync for the same key. Not set by default.
   */
  origin?: string;
};

/**
 * Result of XMemCache.runAsyncEntry.
 */
export type XMemCacheRunAsyncEntryResult<
  TResult,
  TTag extends string = string,
> = {
  /** The stored entry (compressed or native) */
  entry: XMemCacheEntry<TResult, TTag>;
  /** Whether the entry was served from the cache */
  cached: boolean;
  /**
   * Whether the cache was bypassed (cache disabled globally or for this
   * call): the entry was created from the function result but not stored.
   */
  bypassed: boolean;
  /**
   * Whether the entry was created by the in-flight execution of a concurrent
   * call with the same key (see the `dedupe` option).
   */
  deduped: boolean;
  /** Generated cache key */
  generatedKey: CacheStringKey;
  /** Namespace of the cache key (undefined for an empty namespace) */
  namespace?: string;
  /**
   * Remaining time to live of the stored entry in milliseconds (undefined
   * when bypassed).
   */
  expiresIn?: number;
};

/**
 * Result of XMemCache.runAsync.
 */
type Result<TResult, TTag extends string = string> = {
  /** The (cached) data returned by the function */
  data: TResult;
  /** Info about how the data was served */
  meta: {
    /** Whether the data was served from the cache */
    cached: boolean;
    /** Set when the cache was bypassed (disabled globally or for this call) */
    bypassed?: true;
    /**
     * Set when the data was returned by the in-flight execution of a
     * concurrent call with the same key (see the `dedupe` option)
     */
    deduped?: true;
    /** Generated cache key */
    generatedKey: CacheStringKey;
    /** Namespace of the cache key (undefined for an empty namespace) */
    namespace?: string;
    /** Identifier of the compressor, when set */
    compressorId?: string;
    /** Tags of the entry, when set */
    tags?: readonly TTag[];
    /** Set when the returned data was stored compressed */
    compression?: CacheCompressSuccessMeta;
    /**
     * Time spent creating the entry on the cache miss (function,
     * serialization, compression). On a cache hit, the timings of the
     * execution that created the entry.
     */
    timings: XMemCacheTimings;
    /**
     * Number of retries of the function, when retried. On a cache hit, the
     * ones of the execution that created the entry.
     */
    retries?: number;
    /**
     * Set on cache hits of compressed entries: time spent decompressing and
     * deserializing the data for this call (milliseconds).
     */
    readTimings?: CacheDecompressTimings;
  };
};

/**
 * Result of a function execution (entry stored in the lru and the function
 * result).
 */
type FetchResult<TResult, TTag extends string = string> = {
  entry: XMemCacheEntry<TResult, TTag>;
  data: TResult;
};

/**
 * In-flight execution shared by concurrent calls (dedupe).
 */
type Inflight<TResult, TTag extends string = string> = {
  promise: Promise<FetchResult<TResult, TTag>>;
  /** Aborts the execution, created when the first caller has a signal */
  controller: AbortController | undefined;
  /** Number of calls waiting for the execution */
  waiters: number;
  /** Tags of the execution (a function when known after the execution) */
  tags: XMemCacheRunAsyncParams<
    SupportedCacheValues,
    CacheKeyTuple,
    TTag
  >["tags"];
};

/**
 * Tags invalidated while a function is executing: its result is not stored
 * when it has one of them.
 */
type PendingStore = {
  key: CacheStringKey;
  /** Tags invalidated during the execution */
  invalidated: Set<string>;
  /** Whether the key was deleted during the execution */
  deleted: boolean;
};

/**
 * Remove duplicates and empty strings from the tags, undefined when none.
 */
const normalizeTags = <TTag extends string>(
  tags: readonly TTag[] | undefined
): readonly TTag[] | undefined => {
  if (tags === undefined || tags.length === 0) {
    return undefined;
  }
  const unique = [...new Set(tags)].filter(
    (tag) => typeof tag === "string" && tag !== ""
  );
  return unique.length === 0 ? undefined : unique;
};

/**
 * Info about a cache entry, returned by getEntryInfo and getStats.
 */
export type XMemCacheEntryInfo<TTag extends string = string> = {
  /** Generated cache key, as returned by runAsync in meta.generatedKey */
  key: CacheStringKey;
  /** Namespace of the cache key, undefined for an empty namespace */
  namespace?: string;
  /** "compressed" or "native" (stored as-is) */
  format: "native" | "compressed";
  /**
   * Size of the stored data for compressed entries (bytes for binary
   * encoding, chars for base64). Undefined for native entries as the size
   * of live objects can't be measured.
   */
  size?: number;
  /**
   * Size of the data before compression: serialized length (bytes for
   * binary serializers) or string length. Set for compressed entries, and
   * for native entries when it could be computed (ie: compression skipped
   * after serialization, strings, Uint8Array).
   */
  originalSize?: number;
  /** Compression meta, for compressed entries */
  compression?: CacheCompressSuccessMeta;
  /** Tags of the entry, when set */
  tags?: readonly TTag[];
  /** Why compression was skipped (when a compressor is set) */
  skippedReason?: string;
  /** Creation time of the entry (epoch milliseconds) */
  createdAt: number;
  /** Time spent creating the entry (function, serialization, compression) */
  timings: XMemCacheTimings;
  /** Usage of the entry since its creation */
  usage: {
    /** Number of cache hits served by the entry */
    hits: number;
    /** Number of concurrent calls that joined the creation execution */
    deduped: number;
    /** Average time spent reading the entry on hits (0 for native entries) */
    avgReadTime: number;
    /**
     * Estimated time saved in milliseconds: function time of hits and
     * deduped calls, minus the read time of hits and the time spent
     * serializing / compressing the entry. Can be negative.
     */
    savedTime: number;
  };
  /** Remaining time to live in milliseconds */
  expiresIn: number;
  /** Expiry time of the entry (epoch milliseconds) */
  expiresAt: number;
};

/**
 * Info about a tag, returned by getTags.
 */
export type XMemCacheTagInfo<TTag extends string = string> = {
  /** The tag, as provided to runAsync */
  tag: TTag;
  /** Number of (non-expired) entries having the tag */
  items: number;
};

/**
 * Totals of the XMemCache instance since its creation (or resetStats), kept
 * when entries expire or are cleared.
 */
export type XMemCacheTotals = {
  /** Calls served from the cache */
  hits: number;
  /** Calls that executed the function (cache enabled) */
  misses: number;
  /** Calls that joined the in-flight execution of a concurrent call */
  deduped: number;
  /** Calls that bypassed the cache (disabled globally or for the call) */
  bypassed: number;
  /** Entries removed by invalidateTags */
  invalidated: number;
  /** Retries of the functions, including the ones that failed in the end */
  retries: number;
  /**
   * Estimated time saved by the cache in milliseconds: function time of
   * hits and deduped calls, minus the read time of hits and the time spent
   * serializing / compressing on misses. Can be negative.
   */
  savedTime: number;
  /**
   * Highest measured size of the entries (compressedSize +
   * nativeOriginalSize) encountered. Sampled when calling getStats, clear
   * and clearExpired: peaks between those calls are not seen.
   * An estimate: it sums lengths that can be string chars or bytes (see
   * XMemCacheStats.compressionSavings).
   */
  peakSize: number;
};

/**
 * Cache statistics, returned by getStats.
 */
export type XMemCacheStats<TTag extends string = string> = {
  /** Number of (non-expired) cache entries */
  items: number;
  /** Number of entries stored as-is (no compressor or compression skipped) */
  nativeItems: number;
  /** Number of compressed entries */
  compressedItems: number;
  /** Total size of the compressed entries */
  compressedSize: number;
  /** Total size of the compressed entries before compression (serialized) */
  originalSize: number;
  /**
   * Total original size of the native entries having one (see
   * XMemCacheEntryInfo.originalSize). Entries without measurable size (ie:
   * live objects stored without serialization) are not included.
   */
  nativeOriginalSize: number;
  /**
   * Size saved by compression (originalSize - compressedSize). Can be
   * negative with a custom compressor storing entries bigger than the
   * original.
   * An estimate: sizes are lengths, string chars for string serializers
   * and base64 encoding, bytes for binary ones (non-ASCII chars take
   * more than one byte), the same lengths used for the compression ratio.
   */
  compressionSavings: number;
  /** Entries info, least recently used first */
  entries: XMemCacheEntryInfo<TTag>[];
  /** Totals since the creation of the instance (or resetStats) */
  totals: XMemCacheTotals;
};

/**
 * XMemCache configuration, returned by getConfig.
 */
export type XMemCacheConfig = {
  /** Default namespace */
  namespace: string;
  /** Default time to live in milliseconds (lru defaultTTL) */
  ttl: number;
  /** Maximum time to live in milliseconds (lru maxTTL), when set */
  maxTTL?: number;
  /** How long the time is reused in milliseconds (lru clockCacheMs), when set */
  clockCacheMs?: ClockCacheMs;
  /** Maximum number of entries (lru maxSize) */
  maxSize: number;
  /** Whether the cache is globally enabled */
  enabled: boolean;
  /** Whether compression is globally enabled (false without compressor) */
  compressionEnabled: boolean;
  /** Whether concurrent calls are deduplicated */
  dedupe: boolean;
  /** Retry options (without shouldRetry), when set */
  retry?: { maxAttempts: number; baseDelayMs: number; maxDelayMs: number };
  /**
   * The compressor, when set: its identifier and its configuration when
   * the compressor provides it (ie: CacheCompress).
   */
  compressor?: { id: string } & Partial<CacheCompressorConfig>;
};

/**
 * Size of the data when it can be computed without serializing (strings
 * and bytes).
 */
const getNativeSize = (data: unknown): number | undefined => {
  if (typeof data === "string") {
    return data.length;
  }
  return data instanceof Uint8Array ? data.byteLength : undefined;
};

/**
 * Time spent serializing and compressing an entry on the miss.
 */
const getStoreTime = (timings: XMemCacheTimings): number =>
  (timings.serialize ?? 0) + (timings.compress ?? 0);

/**
 * Convert the usage counters of an entry into its public info.
 */
const toUsageInfo = (
  usage: XMemCacheEntryUsage,
  timings: XMemCacheTimings
): NonNullable<XMemCacheEntryInfo["usage"]> => {
  const { hits, deduped, readTime } = usage;
  return {
    hits,
    deduped,
    avgReadTime: hits > 0 ? roundMs(readTime / hits) : 0,
    savedTime: roundMs(
      (hits + deduped) * timings.fn - readTime - getStoreTime(timings)
    ),
  };
};

/**
 * Create zeroed totals.
 */
const createTotals = (): XMemCacheTotals => {
  return {
    hits: 0,
    misses: 0,
    deduped: 0,
    bypassed: 0,
    invalidated: 0,
    retries: 0,
    savedTime: 0,
    peakSize: 0,
  };
};

/**
 * Convert a stored entry into its public info.
 */
const toEntryInfo = <TTag extends string>(
  key: CacheStringKey,
  value: XMemCacheEntry<unknown, TTag>,
  expiresAt: number
): XMemCacheEntryInfo<TTag> => {
  const ttl = {
    ...(typeof value.namespace === "string"
      ? { namespace: value.namespace }
      : {}),
    ...(value.tags === undefined ? {} : { tags: value.tags }),
    createdAt: value.createdAt,
    timings: value.timings,
    usage: toUsageInfo(value.usage, value.timings),
    // 0 if it expired since it was read
    expiresIn: Math.max(0, expiresAt - Date.now()),
    expiresAt,
  };
  if (value.format === "compressed") {
    return {
      key,
      format: "compressed",
      size: value.meta.compressedSize,
      originalSize: value.meta.originalSize,
      compression: omitUndefined(value.meta),
      ...ttl,
    };
  }
  const { reason, originalSize } = value.meta ?? {};
  return {
    key,
    format: "native",
    ...(originalSize === undefined ? {} : { originalSize }),
    ...(reason === undefined ? {} : { skippedReason: reason }),
    ...ttl,
  };
};

/**
 * Memory cache for async functions, with optional compression.
 *
 * @example
 * ```typescript
 * import { XMemCache } from '@httpx/xcache';
 *
 * const xMemCache = new XMemCache({
 *   lru: { maxSize: 50, defaultTTL: 5000 },
 * });
 * ```
 *
 * @typeParam TTag - type of the tags, any string by default (see
 * defineCacheTags and InferCacheTag to restrict them)
 */
export class XMemCache<TTag extends string = string> {
  readonly #lru: ITimeLruCache;
  /**
   * Keys of the tagged entries by tag, and tags by key (kept in sync with
   * the lru: evictions, replacements, deletions).
   */
  readonly #keysByTag = new Map<TTag, Set<CacheStringKey>>();
  readonly #tagsByKey = new Map<CacheStringKey, readonly TTag[]>();
  /**
   * Executions storing their result, to skip the ones having a tag
   * invalidated in the meantime.
   */
  readonly #pendingStores = new Set<PendingStore>();
  /**
   * Start order of the executions: a result is not stored over an entry
   * created by an execution started after it (ie: forceRevalidate, or an
   * execution detached by invalidateTags).
   */
  #executionSeq = 0;
  readonly #entrySeq = new WeakMap<XMemCacheEntry, number>();
  /**
   * Default namespace for the cache key.
   */
  readonly #defaultNs: string;
  readonly #compressor?: ICacheCompressor | undefined;
  readonly #compressorId?: string | undefined;
  readonly #enabled: boolean;
  readonly #compressionEnabled: boolean;
  readonly #dedupe: boolean;
  readonly #retry: ResolvedRetry | undefined;
  #totals: XMemCacheTotals = createTotals();
  /**
   * In-flight executions by generated key (dedupe).
   */
  readonly #inflight = new Map<CacheStringKey, Inflight<unknown, TTag>>();

  /**
   * @param options - lru, namespace, compressor and enabled options
   * @throws TypeError if an option of the lru or retry is invalid
   */
  constructor(options: XMemCacheOptions) {
    const {
      lru,
      compressor,
      namespace = "default",
      enabled = true,
      compressionEnabled = true,
      dedupe = true,
      retry,
    } = options;
    const { maxSize, defaultTTL, maxTTL, clockCacheMs, onEviction } = lru;
    this.#lru = new TimeLruCache({
      maxSize,
      defaultTTL,
      maxTTL,
      clockCacheMs,
      onEviction: (key, value) => {
        this.#setKeyTags(key as CacheStringKey, undefined);
        if (onEviction !== undefined && isXMemCacheEntry(value)) {
          onEviction(key as CacheStringKey, value);
        }
      },
    });
    this.#defaultNs = namespace;
    this.#compressor = compressor;
    this.#compressorId = compressor?.getIdentifier() ?? undefined;
    this.#enabled = enabled;
    this.#compressionEnabled = compressionEnabled;
    this.#dedupe = dedupe;
    this.#retry = resolveRetry(retry);
  }

  /**
   * Whether the cache is globally enabled.
   */
  get enabled(): boolean {
    return this.#enabled;
  }

  /**
   * Whether compression is globally enabled (false without compressor).
   */
  get compressionEnabled(): boolean {
    return this.#compressor !== undefined && this.#compressionEnabled;
  }

  /**
   * Number of entries stored in the lru, including expired entries not
   * removed yet (see clearExpired).
   */
  get size(): number {
    return this.#lru.size;
  }

  /**
   * Execute the provided async function if it's not in the cache, otherwise
   * return the cached value.
   *
   * @example
   * ```typescript
   * const xMemCache = new XMemCache({ lru: { maxSize: 50, defaultTTL: 5000 } });
   *
   * const asyncDataFetcher = async (params: { id: number }) => {
   *   return { id: params.id, data: `Data for ${params.id}` };
   * }
   *
   * const params: { id: number } = { id: 1 };
   *
   * const { data } = await xMemCache.runAsync({
   *  key: ['/api/data', params],
   *  fn: ({ key }) => asyncDataFetcher(params),
   * })
   * ```
   *
   * @throws TypeError if the key is not a valid stable key.
   * @throws the signal reason (ie: AbortError) when aborted.
   */
  runAsync = async <
    TResult extends SupportedCacheValues,
    TKey extends CacheKeyTuple,
  >(
    params: XMemCacheRunAsyncParams<TResult, TKey, TTag>
  ): Promise<Result<TResult, TTag>> => {
    // Hot path: the cache hit is resolved synchronously, without awaiting
    // another async function (each await adds a promise and a microtask)
    params.signal?.throwIfAborted();
    const namespace = params.namespace ?? this.#defaultNs;
    const generatedKey = this.#genKey(params, namespace);
    const enabled = params.enabled ?? this.#enabled;
    if (enabled && params.forceRevalidate !== true) {
      const entry = this.#getReadable<TResult>(generatedKey);
      if (entry !== undefined) {
        if (entry.format === "native") {
          this.#trackHit(entry, 0);
          return {
            data: entry.data,
            meta: this.#createMeta(
              true,
              false,
              false,
              generatedKey,
              entry,
              namespace
            ),
          };
        }
        const readTimings: CacheDecompressTimings = {};
        const data = await this.readEntry<TResult>(entry, readTimings);
        const meta = this.#createMeta(
          true,
          false,
          false,
          generatedKey,
          entry,
          namespace
        );
        const { decompress, deserialize } = readTimings;
        if (decompress !== undefined || deserialize !== undefined) {
          meta.readTimings = readTimings;
        }
        this.#trackHit(entry, (decompress ?? 0) + (deserialize ?? 0));
        return { data, meta };
      }
    }
    const { entry, data, deduped } = await this.#fetchOrJoin(
      params,
      generatedKey,
      enabled
    );
    this.#trackMiss(entry, enabled, deduped);
    return {
      // on a miss, the function result is returned (not decompressed)
      data,
      meta: this.#createMeta(
        false,
        !enabled,
        deduped,
        generatedKey,
        entry,
        namespace
      ),
    };
  };

  /**
   * Return the data of an entry (ie: from runAsyncEntry), decompressed and
   * deserialized when compressed. When provided, timings is filled with the
   * time spent decompressing and deserializing (milliseconds).
   *
   * @throws TypeError if the entry is compressed and can't be decompressed
   * by the compressor of this instance.
   */
  readEntry = async <TResult>(
    entry: XMemCacheEntry<TResult, TTag>,
    timings?: CacheDecompressTimings
  ): Promise<TResult> => {
    if (entry.format === "native") {
      return entry.data;
    }
    if (this.#compressor === undefined) {
      throw new TypeError("Cannot read a compressed entry without compressor");
    }
    const data = await this.#compressor.decompress<TResult>(
      {
        status: "success",
        data: entry.data,
        meta: entry.meta,
      },
      timings
    );
    // rounded, as custom compressors may report more decimals
    if (timings?.decompress !== undefined) {
      timings.decompress = roundMs(timings.decompress);
    }
    if (timings?.deserialize !== undefined) {
      timings.deserialize = roundMs(timings.deserialize);
    }
    return data;
  };

  /**
   * Same as runAsync, but returns the stored cache entry as-is (compressed
   * data is not decompressed). Useful to send already compressed data
   * directly (ie: http responses with Content-Encoding).
   *
   * @example
   * ```typescript
   * const { entry, cached } = await xMemCache.runAsyncEntry({
   *   key: ['/api/data', params],
   *   fn: () => asyncDataFetcher(params),
   * });
   * if (entry.format === 'compressed') {
   *   // entry.data: compressed Uint8Array (or base64 string)
   *   // entry.meta: { algorithm, encoding, serializer, ... }
   * } else {
   *   // entry.data: the data as returned by fn
   * }
   * ```
   *
   * @throws TypeError if the key is not a valid stable key.
   * @throws the signal reason (ie: AbortError) when aborted.
   */
  runAsyncEntry = async <
    TResult extends SupportedCacheValues,
    TKey extends CacheKeyTuple,
  >(
    params: XMemCacheRunAsyncParams<TResult, TKey, TTag>
  ): Promise<XMemCacheRunAsyncEntryResult<TResult, TTag>> => {
    params.signal?.throwIfAborted();
    const namespace = params.namespace ?? this.#defaultNs;
    const generatedKey = this.#genKey(params, namespace);
    const enabled = params.enabled ?? this.#enabled;
    let entry: XMemCacheEntry<TResult, TTag> | undefined;
    let cached = false;
    let deduped = false;
    if (enabled && params.forceRevalidate !== true) {
      entry = this.#getReadable<TResult>(generatedKey);
      cached = entry !== undefined;
    }
    if (entry === undefined) {
      ({ entry, deduped } = await this.#fetchOrJoin(
        params,
        generatedKey,
        enabled
      ));
      this.#trackMiss(entry, enabled, deduped);
    } else {
      // the entry is returned as-is: nothing to read
      this.#trackHit(entry, 0);
    }
    const result: XMemCacheRunAsyncEntryResult<TResult, TTag> = {
      entry,
      cached,
      bypassed: !enabled,
      deduped,
      generatedKey,
    };
    if (namespace !== "") {
      result.namespace = namespace;
    }
    const expiresIn = enabled ? this.#expiresIn(generatedKey) : undefined;
    if (expiresIn !== undefined) {
      result.expiresIn = expiresIn;
    }
    return result;
  };

  /**
   * Update the usage of an entry and the totals on a cache hit.
   */
  readonly #trackHit = (entry: XMemCacheEntry, readTime: number): void => {
    const totals = this.#totals;
    totals.hits++;
    entry.usage.hits++;
    entry.usage.readTime += readTime;
    totals.savedTime += entry.timings.fn - readTime;
  };

  /**
   * Update the usage of an entry and the totals when the function was
   * executed (or joined with dedupe).
   */
  readonly #trackMiss = (
    entry: XMemCacheEntry,
    enabled: boolean,
    deduped: boolean
  ): void => {
    const totals = this.#totals;
    if (!enabled) {
      totals.bypassed++;
    } else if (deduped) {
      totals.deduped++;
      entry.usage.deduped++;
      totals.savedTime += entry.timings.fn;
    } else {
      totals.misses++;
      totals.savedTime -= getStoreTime(entry.timings);
    }
  };

  /**
   * Generate the cache key of a runAsync / runAsyncEntry call.
   */
  readonly #genKey = <
    TResult extends SupportedCacheValues,
    TKey extends CacheKeyTuple,
  >(
    params: XMemCacheRunAsyncParams<TResult, TKey, TTag>,
    namespace: string
  ): CacheStringKey =>
    genCacheKeyString({
      key: params.key,
      namespace,
      compressorId: this.#compressorId,
      origin: params.origin,
    });

  /**
   * Return the cached entry if it exists (created by XMemCache), otherwise
   * undefined.
   */
  readonly #getReadable = <TResult>(
    generatedKey: CacheStringKey
  ): XMemCacheEntry<TResult, TTag> | undefined => {
    const existing = this.#lru.get(generatedKey);
    return isXMemCacheEntry<TResult, TTag>(existing) ? existing : undefined;
  };

  /**
   * Execute the function and store its result, or wait for the in-flight
   * execution of a concurrent call with the same key (dedupe).
   */
  readonly #fetchOrJoin = async <
    TResult extends SupportedCacheValues,
    TKey extends CacheKeyTuple,
  >(
    params: XMemCacheRunAsyncParams<TResult, TKey, TTag>,
    generatedKey: CacheStringKey,
    enabled: boolean
  ): Promise<FetchResult<TResult, TTag> & { deduped: boolean }> => {
    const { signal } = params;
    // bypassed calls behave as if there was no cache
    if (!enabled || !(params.dedupe ?? this.#dedupe)) {
      const result = await raceAbort(
        this.#fetchAndStore(params, generatedKey, enabled, signal),
        signal
      );
      return { ...result, deduped: false };
    }
    // a forced revalidation must not reuse an execution started before it
    if (params.forceRevalidate !== true) {
      const inflight = this.#inflight.get(generatedKey) as
        | Inflight<TResult, TTag>
        | undefined;
      if (inflight !== undefined) {
        const result = await this.#wait(inflight, generatedKey, signal);
        return { ...result, deduped: true };
      }
    }
    // the execution is shared: it's aborted when all the callers are
    const controller = signal === undefined ? undefined : new AbortController();
    const fetchAndRemove = async (inflight: Inflight<TResult, TTag>) => {
      try {
        return await this.#fetchAndStore(
          params,
          generatedKey,
          enabled,
          controller?.signal
        );
      } finally {
        // a forced revalidation may have replaced it in the meantime
        if (this.#inflight.get(generatedKey) === inflight) {
          this.#inflight.delete(generatedKey);
        }
      }
    };
    // Rejections are always handled: Promise.race in raceAbort keeps its
    // handlers even when all the callers have been aborted.
    const inflight = {
      controller,
      waiters: 0,
      tags: params.tags,
    } as Inflight<TResult, TTag>;
    inflight.promise = fetchAndRemove(inflight);
    this.#inflight.set(generatedKey, inflight);
    const result = await this.#wait(inflight, generatedKey, signal);
    return { ...result, deduped: false };
  };

  /**
   * Wait for an in-flight execution. When the last waiting call is aborted,
   * the execution is aborted and can't be joined anymore.
   */
  readonly #wait = <TResult>(
    inflight: Inflight<TResult, TTag>,
    generatedKey: CacheStringKey,
    signal: AbortSignal | undefined
  ): Promise<FetchResult<TResult, TTag>> => {
    inflight.waiters++;
    return raceAbort(inflight.promise, signal, () => {
      if (--inflight.waiters === 0) {
        inflight.controller?.abort(signal?.reason);
        if (this.#inflight.get(generatedKey) === inflight) {
          this.#inflight.delete(generatedKey);
        }
      }
    });
  };

  /**
   * Execute the function and store its result (compressed when possible),
   * or only execute it when the cache is disabled (bypass). Results of
   * aborted executions are not stored.
   */
  readonly #fetchAndStore = async <
    TResult extends SupportedCacheValues,
    TKey extends CacheKeyTuple,
  >(
    params: XMemCacheRunAsyncParams<TResult, TKey, TTag>,
    generatedKey: CacheStringKey,
    enabled: boolean,
    signal: AbortSignal | undefined
  ): Promise<FetchResult<TResult, TTag>> => {
    if (!enabled) {
      return await this.#fetch(params, generatedKey, enabled, signal);
    }
    // tracks the tags invalidated during the execution
    const pending: PendingStore = {
      key: generatedKey,
      invalidated: new Set(),
      deleted: false,
    };
    this.#pendingStores.add(pending);
    try {
      return await this.#fetch(params, generatedKey, enabled, signal, pending);
    } finally {
      this.#pendingStores.delete(pending);
    }
  };

  readonly #fetch = async <
    TResult extends SupportedCacheValues,
    TKey extends CacheKeyTuple,
  >(
    params: XMemCacheRunAsyncParams<TResult, TKey, TTag>,
    generatedKey: CacheStringKey,
    enabled: boolean,
    signal: AbortSignal | undefined,
    pending?: PendingStore
  ): Promise<FetchResult<TResult, TTag>> => {
    const { fn, key, ttl } = params;
    const compressionEnabled =
      params.compressionEnabled ?? this.#compressionEnabled;
    const seq = ++this.#executionSeq;
    const retry = resolveRetry(params.retry, this.#retry);
    let retries = 0;
    let start: number;
    let data: TResult;
    for (;;) {
      start = now();
      try {
        // oxlint-disable-next-line no-await-in-loop -- one attempt at a time
        data = await (signal === undefined ? fn({ key }) : fn({ key, signal }));
        break;
      } catch (error) {
        // oxlint-disable-next-line no-await-in-loop -- one attempt at a time
        await waitForRetry(error, retries, retry, signal);
        retries++;
        this.#totals.retries++;
      }
    }
    // only the last attempt: closer to the time saved by a cache hit
    const timings: XMemCacheTimings = { fn: elapsedSince(start) };
    const tags = normalizeTags(
      typeof params.tags === "function" ? params.tags(data) : params.tags
    );
    let entry: XMemCacheEntry<TResult, TTag>;
    if (!enabled) {
      entry = createNativeEntry(data, timings);
    } else if (this.#compressor !== undefined && !compressionEnabled) {
      entry = createNativeEntry(
        data,
        timings,
        "compression_disabled",
        getNativeSize(data)
      );
    } else if (
      this.#compressor !== undefined &&
      data !== null &&
      data !== undefined
    ) {
      const compressed = await this.#compressor.compress(data);
      // rounded, as custom compressors may report more decimals
      const { serialize, compress } = compressed.timings ?? {};
      if (serialize !== undefined) {
        timings.serialize = roundMs(serialize);
      }
      if (compress !== undefined) {
        timings.compress = roundMs(compress);
      }
      if (compressed.status === "success") {
        entry = createCompressedEntry(
          compressed.data,
          compressed.meta,
          timings
        );
      } else {
        const originalSize =
          compressed.status === "skipped"
            ? compressed.meta.originalSize
            : undefined;
        entry = createNativeEntry(
          data,
          timings,
          compressed.meta.reason,
          originalSize ?? getNativeSize(data)
        );
      }
    } else {
      entry = createNativeEntry(data, timings, undefined, getNativeSize(data));
    }
    const namespace = params.namespace ?? this.#defaultNs;
    if (namespace !== "") {
      entry.namespace = namespace;
    }
    if (tags !== undefined) {
      entry.tags = tags;
    }
    if (retries > 0) {
      entry.retries = retries;
    }
    // bypassed: the entry is not stored
    if (!enabled) {
      return { entry, data };
    }
    // the key was deleted during the execution: the result may be stale
    if (pending?.deleted === true) {
      return { entry, data };
    }
    // a tag was invalidated during the execution: the result may be stale
    if (
      tags !== undefined &&
      pending !== undefined &&
      pending.invalidated.size > 0 &&
      tags.some((tag) => pending.invalidated.has(tag))
    ) {
      return { entry, data };
    }
    const previous = this.#lru.peek(generatedKey);
    if (isXMemCacheEntry(previous)) {
      // created by an execution started after this one: more recent
      if ((this.#entrySeq.get(previous) ?? 0) > seq) {
        return { entry, data };
      }
      // A replacement entry must be more recent than the one it replaces
      // (ie: forceRevalidate in the same millisecond), so that createdAt
      // based validators (ie: ETag) change when the content may have changed.
      if (entry.createdAt <= previous.createdAt) {
        entry.createdAt = previous.createdAt + 1;
      }
    }
    // ie: a function returning a fallback value when aborted
    if (signal?.aborted !== true) {
      // capped by the lru maxTTL
      this.#lru.set(generatedKey, entry, ttl);
      this.#entrySeq.set(entry, seq);
      this.#setKeyTags(generatedKey, tags);
    }
    return { entry, data };
  };

  /**
   * Update the tag index of a key: removes its previous tags and adds the
   * new ones (none when undefined).
   */
  readonly #setKeyTags = (
    key: CacheStringKey,
    tags: readonly TTag[] | undefined
  ): void => {
    const previous = this.#tagsByKey.get(key);
    if (previous === undefined && tags === undefined) {
      return;
    }
    if (previous !== undefined) {
      for (const tag of previous) {
        const keys = this.#keysByTag.get(tag);
        keys?.delete(key);
        if (keys?.size === 0) {
          this.#keysByTag.delete(tag);
        }
      }
      this.#tagsByKey.delete(key);
    }
    if (tags !== undefined) {
      this.#tagsByKey.set(key, tags);
      for (const tag of tags) {
        let keys = this.#keysByTag.get(tag);
        if (keys === undefined) {
          keys = new Set();
          this.#keysByTag.set(tag, keys);
        }
        keys.add(key);
      }
    }
  };

  /**
   * Remove the entries having at least one of the tags and return the
   * number of entries removed. Functions executing for those tags
   * won't store their result, and new calls won't join them (dedupe).
   *
   * @example
   * ```typescript
   * await xMemCache.runAsync({
   *   key: ['/api/user', { id: 1 }],
   *   fn: () => getUser(1),
   *   tags: ['users', 'user:1'],
   * });
   * xMemCache.invalidateTags('user:1'); // 1
   * xMemCache.invalidateTags(['users', 'orgs']);
   * ```
   */
  invalidateTags = (tags: TTag | readonly TTag[]): number => {
    const list = normalizeTags<TTag>(typeof tags === "string" ? [tags] : tags);
    if (list === undefined) {
      return 0;
    }
    for (const pending of this.#pendingStores) {
      for (const tag of list) {
        pending.invalidated.add(tag);
      }
    }
    // new calls must not join an execution that may be stale (tags as a
    // function are only known after the execution)
    for (const [key, inflight] of this.#inflight) {
      const inflightTags = inflight.tags;
      if (
        typeof inflightTags === "function" ||
        inflightTags?.some((tag) => list.includes(tag)) === true
      ) {
        this.#inflight.delete(key);
      }
    }
    const keys = new Set<CacheStringKey>();
    for (const tag of list) {
      for (const key of this.#keysByTag.get(tag) ?? []) {
        keys.add(key);
      }
    }
    for (const key of keys) {
      this.#lru.delete(key);
      this.#setKeyTags(key, undefined);
    }
    this.#totals.invalidated += keys.size;
    return keys.size;
  };

  /**
   * Remove cache entries by generated key and return the number of
   * (non-expired) entries removed. Functions executing for those keys won't
   * store their result, and new calls won't join them (dedupe).
   *
   * Generated keys are returned in meta.generatedKey, entries(),
   * getStats().entries[].key, getEntryInfo().key and onEviction.
   *
   * @example
   * ```typescript
   * const { meta } = await xMemCache.runAsync({ key: ['/api/user', { id: 1 }], fn });
   * xMemCache.delete(meta.generatedKey); // 1
   * xMemCache.delete([key1, key2]);
   * ```
   */
  delete = (keys: CacheStringKey | readonly CacheStringKey[]): number => {
    const cacheKeys = new Set<CacheStringKey>(
      typeof keys === "string" ? [keys] : keys
    );
    for (const pending of this.#pendingStores) {
      if (cacheKeys.has(pending.key)) {
        pending.deleted = true;
      }
    }
    let removed = 0;
    for (const cacheKey of cacheKeys) {
      // new calls must not join an execution that may be stale
      this.#inflight.delete(cacheKey);
      // peek skips expired entries
      if (isXMemCacheEntry(this.#lru.peek(cacheKey))) {
        removed++;
      }
      this.#lru.delete(cacheKey);
      this.#setKeyTags(cacheKey, undefined);
    }
    return removed;
  };

  /**
   * Create the runAsync result meta (without object spreads, hot path).
   */
  readonly #createMeta = (
    cached: boolean,
    bypassed: boolean,
    deduped: boolean,
    generatedKey: CacheStringKey,
    entry: XMemCacheEntry<unknown, TTag>,
    namespace: string
  ): Result<unknown, TTag>["meta"] => {
    const meta: Result<unknown, TTag>["meta"] = {
      cached,
      generatedKey,
      timings: entry.timings,
    };
    if (namespace !== "") {
      meta.namespace = namespace;
    }
    if (bypassed) {
      meta.bypassed = true;
    }
    if (deduped) {
      meta.deduped = true;
    }
    if (this.#compressorId !== undefined) {
      meta.compressorId = this.#compressorId;
    }
    if (entry.tags !== undefined) {
      meta.tags = entry.tags;
    }
    if (entry.retries !== undefined) {
      meta.retries = entry.retries;
    }
    if (entry.format === "compressed") {
      meta.compression = entry.meta;
    }
    return meta;
  };

  /**
   * Return info about a cache entry, or undefined if not cached (or expired).
   * Does not affect the lru order.
   *
   * @example
   * ```typescript
   * const info = xMemCache.getEntryInfo({ key: ['/api/data', params] });
   * // { key: '{"key":[...],"ns":"default"}', format: 'compressed', size: 90333, compression: {...} }
   * ```
   *
   * @throws TypeError if the key is not a valid stable key.
   */
  getEntryInfo = <TKey extends CacheKeyTuple>(params: {
    /** Cache key, as provided to runAsync */
    key: TKey;
    /** Namespace, if overridden in runAsync */
    namespace?: string;
    /** Origin used when the entry was created (ie: "hono") */
    origin?: string;
  }): XMemCacheEntryInfo<TTag> | undefined => {
    const cacheKey = genCacheKeyString({
      key: params.key,
      namespace: params.namespace ?? this.#defaultNs,
      compressorId: this.#compressorId,
      origin: params.origin,
    });
    const value = this.#lru.peek(cacheKey);
    return isXMemCacheEntry<unknown, TTag>(value)
      ? toEntryInfo(cacheKey, value, this.#lru.expiresAt(cacheKey) ?? 0)
      : undefined;
  };

  /**
   * Return statistics about the entries stored in the lru (total items,
   * compressed sizes...), info for each entry (timings, usage...) and the
   * totals of the instance (hits, misses, saved time...).
   * Expired entries are ignored, the lru order is not affected.
   *
   * Note that native (uncompressed) entries have no measurable size.
   *
   * @example
   * ```typescript
   * const { items, compressedSize, originalSize, entries } = xMemCache.getStats();
   * ```
   */
  getStats = (): XMemCacheStats<TTag> => {
    const stats: XMemCacheStats<TTag> = {
      items: 0,
      nativeItems: 0,
      compressedItems: 0,
      compressedSize: 0,
      originalSize: 0,
      nativeOriginalSize: 0,
      compressionSavings: 0,
      entries: [],
      totals: {
        ...this.#totals,
        savedTime: roundMs(this.#totals.savedTime),
      },
    };
    for (const [key, value] of this.#iterate()) {
      stats.items++;
      if (value.format === "compressed") {
        stats.compressedItems++;
        stats.compressedSize += value.meta.compressedSize;
        stats.originalSize += value.meta.originalSize;
      } else {
        stats.nativeItems++;
        stats.nativeOriginalSize += value.meta?.originalSize ?? 0;
      }
      stats.entries.push(
        toEntryInfo(key, value, this.#lru.expiresAt(key) ?? 0)
      );
    }
    stats.compressionSavings = stats.originalSize - stats.compressedSize;
    this.#totals.peakSize = Math.max(
      this.#totals.peakSize,
      stats.compressedSize + stats.nativeOriginalSize
    );
    stats.totals.peakSize = this.#totals.peakSize;
    return stats;
  };

  /**
   * Return the configuration of the instance: default namespace and ttl,
   * enabled toggles and the compressor configuration (algorithm, encoding,
   * serializer...) when set.
   *
   * @example
   * ```typescript
   * const { ttl, compressor } = xMemCache.getConfig();
   * // compressor: { id: 'cache-compress:superjson', algorithm: 'gzip', encoding: 'binary', serializer: 'superjson', ... }
   * ```
   */
  getConfig = (): XMemCacheConfig => {
    const { defaultTTL, maxTTL, clockCacheMs, maxSize } = this.#lru.params;
    const config: XMemCacheConfig = {
      namespace: this.#defaultNs,
      ttl: defaultTTL,
      ...(maxTTL === undefined ? {} : { maxTTL }),
      ...(clockCacheMs === undefined ? {} : { clockCacheMs }),
      maxSize,
      enabled: this.#enabled,
      compressionEnabled: this.compressionEnabled,
      dedupe: this.#dedupe,
    };
    if (this.#retry !== undefined) {
      const { shouldRetry: _, ...retry } = this.#retry;
      config.retry = retry;
    }
    if (this.#compressor !== undefined) {
      config.compressor = omitUndefined({
        id: this.#compressorId ?? this.#compressor.getIdentifier(),
        ...this.#compressor.getConfig?.(),
      });
    }
    return config;
  };

  /**
   * Clear the cache and return the number of items removed. The totals
   * returned by getStats are kept (see resetStats).
   */
  clear = (): number => {
    this.#samplePeakSize();
    this.#keysByTag.clear();
    this.#tagsByKey.clear();
    return this.#lru.clear();
  };

  /**
   * Remove the expired entries and return the number of items removed.
   * Expired entries are never served, but they're only removed from the lru
   * when accessed or evicted: use it to release their memory (ie: on an
   * interval).
   */
  clearExpired = (): number => {
    this.#samplePeakSize();
    // collected first: deleting while iterating the lru would skip entries
    const expiredKeys = [...this.#iterate(true)].map(([key]) => key);
    for (const key of expiredKeys) {
      this.#lru.delete(key);
      this.#setKeyTags(key, undefined);
    }
    return expiredKeys.length;
  };

  /**
   * Update the peak size with the measured size of the non-expired entries.
   */
  readonly #samplePeakSize = (): void => {
    let size = 0;
    for (const [, value] of this.#iterate()) {
      size +=
        value.format === "compressed"
          ? value.meta.compressedSize
          : (value.meta?.originalSize ?? 0);
    }
    this.#totals.peakSize = Math.max(this.#totals.peakSize, size);
  };

  /**
   * Iterate over the non-expired entries, least recently used first, without
   * changing the lru order. Entries are returned as stored: use readEntry to
   * get the data of compressed entries.
   *
   * @example
   * ```typescript
   * for (const [key, entry] of xMemCache.entries()) {
   *   console.log(key, entry.format, entry.tags);
   *   const data = await xMemCache.readEntry(entry);
   * }
   * ```
   */
  entries = (): IterableIterator<
    [CacheStringKey, XMemCacheEntry<unknown, TTag>]
  > => this.#iterate();

  /**
   * Iterate over the expired entries not removed yet, least recently used
   * first. Expired entries are never served: they stay in the lru until
   * accessed, evicted or removed by clearExpired. Iterating doesn't remove
   * them nor change the lru order.
   *
   * @example
   * ```typescript
   * for (const [key, entry] of xMemCache.expiredEntries()) {
   *   console.log(key, entry.format, entry.createdAt);
   * }
   * xMemCache.clearExpired();
   * ```
   */
  expiredEntries = (): IterableIterator<
    [CacheStringKey, XMemCacheEntry<unknown, TTag>]
  > => this.#iterate(true);

  /**
   * Return the expiry time (epoch milliseconds) of an entry by generated
   * key, or undefined if it doesn't exist. Also returned for expired entries
   * not removed yet (see expiredEntries), to know when they expired.
   * Doesn't change the lru order.
   *
   * @example
   * ```typescript
   * for (const [key] of xMemCache.expiredEntries()) {
   *   const expiredAt = xMemCache.expiresAt(key);
   * }
   * ```
   */
  expiresAt = (key: CacheStringKey): number | undefined =>
    this.#lru.expiresAt(key);

  /**
   * Remaining time to live of an entry in milliseconds, undefined when
   * missing or expired (same expiry rule as the lru).
   */
  readonly #expiresIn = (key: string): number | undefined => {
    // The lru decides if it expired: expiresAt is rounded to the millisecond
    const expiresAt =
      this.#lru.peek(key) === undefined ? undefined : this.#lru.expiresAt(key);
    return expiresAt === undefined
      ? undefined
      : Math.max(0, expiresAt - Date.now());
  };

  /**
   * Iterate over the non-expired entries, or the expired ones.
   *
   * @yields The `[key, entry]` pairs, least recently used first
   */
  *#iterate(
    expired = false
  ): IterableIterator<[CacheStringKey, XMemCacheEntry<unknown, TTag>]> {
    for (const [key, value] of this.#lru) {
      if (
        isXMemCacheEntry<unknown, TTag>(value) &&
        (this.#expiresIn(key) === undefined) === expired
      ) {
        yield [key as CacheStringKey, value];
      }
    }
  }

  /**
   * Return the tags of the (non-expired) entries with their number of
   * entries, sorted by tag.
   *
   * @example
   * ```typescript
   * xMemCache.getTags();
   * // [{ tag: 'user:1', items: 1 }, { tag: 'users', items: 3 }]
   * ```
   */
  getTags = (): XMemCacheTagInfo<TTag>[] => {
    const tags: XMemCacheTagInfo<TTag>[] = [];
    for (const [tag, keys] of this.#keysByTag) {
      let items = 0;
      for (const key of keys) {
        // expired entries are only removed when accessed or evicted
        if (this.#expiresIn(key) !== undefined) {
          items++;
        }
      }
      if (items > 0) {
        tags.push({ tag, items });
      }
    }
    // tags are unique
    return tags.toSorted((a, b) => (a.tag < b.tag ? -1 : 1));
  };

  /**
   * Reset the totals returned by getStats (hits, misses, saved time, peak
   * size...).
   * The usage of the entries is kept, it's reset when they're replaced.
   */
  resetStats = (): void => {
    this.#totals = createTotals();
  };
}
