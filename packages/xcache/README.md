# @httpx/xcache

[![npm](https://img.shields.io/npm/v/@httpx/xcache?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/xcache) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/xcache/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-xcache-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fxcache) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/xcache/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E91%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/xcache?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/xcache) [![license](https://img.shields.io/npm/l/@httpx/xcache?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

In-memory cache for async functions, with optional compression, statistics and a hono integration.

## Install

```bash
$ npm install @httpx/xcache
$ yarn add @httpx/xcache
$ pnpm add @httpx/xcache
```

## Features

- 🗝️&nbsp; Stable cache keys from any serializable params ([@httpx/stable-hash](https://github.com/belgattitude/httpx/tree/main/packages/stable-hash)).
- 🗜️&nbsp; Optional [compression](#with-compression) (gzip/deflate) with json, superjson, devalue or cbor-x serializers.
- 📊&nbsp; [Statistics](#statistics), [enable / disable](#enable--disable) globally or per call.
- 🐘&nbsp; [Deduplication](#deduplication) of concurrent calls (cache stampede protection).
- 🏷️&nbsp; [Tags](#tags) to invalidate related entries at once, optionally [typed](#typed-tags).
- 🛑&nbsp; [Abort signal](#abort-signal) support (AbortController, timeouts, client disconnects).
- 🔁&nbsp; [Retries](#retries) with a random delay, off by default.
- 🔥&nbsp; [Hono](#hono) helper: compressed responses sent as-is, ETag, Cache-Control.
- 🧩&nbsp; [Effect](#effect) v3 service example.
- 📐&nbsp; Lightweight (starts at [~4.9kB](#bundle-size), lru included).
- 🛡️&nbsp; Tested on [node 22-26, bun, browser and cloudflare workers](#compatibility).
- 🗝️&nbsp; Available in ESM.

## Documentation

👉 [Official website](https://belgattitude.github.io/httpx/xcache) or [GitHub Readme](https://github.com/belgattitude/httpx/tree/main/packages/xcache#readme)

## Simple usage

```typescript
import { XMemCache } from "@httpx/xcache";

const xMemCache = new XMemCache({
  // The lru is created and owned by the instance:
  // maxSize: maximum number of entries (least recently used evicted first)
  // defaultTTL: default time to live in milliseconds
  // maxTTL: optional, caps defaultTTL and any runAsync ttl (see "Max TTL")
  // onEviction: optional (key, entry) => void, called on lru evictions
  lru: { maxSize: 50, defaultTTL: 60_000 },
  namespace: "default",
  // Optional: false to bypass the cache globally, the function is always
  // executed (default: true, see "Enable / disable"). To keep creating the
  // entries while caching very briefly, use lru.maxTTL instead (see "Max TTL")
  enabled: process.env.XCACHE_ENABLED !== "false",
});

const fetchSmth = async (params: { id: number }) => {
  return { id: params.id, data: `Data for ${params.id}` };
};

const params = { id: 1 };

const { data } = await xMemCache.runAsync({
  key: ["/api/data", params],
  fn: () => fetchSmth(params),
});

// data: { id: 1, data: 'Data for 1' }
```

`runAsync` options and result:

```typescript
const { data, meta } = await xMemCache.runAsync({
  // Cache key: a non-empty string followed by any serializable values
  // (objects keys are sorted, so { a: 1, b: 2 } and { b: 2, a: 1 } give the same key)
  key: ["/api/data", params],
  // Executed on cache miss, errors are not cached
  fn: () => fetchSmth(params),
  // Optional: time to live in milliseconds (default: the lru defaultTTL)
  ttl: 30_000,
  // Optional: override the default namespace
  namespace: "other",
  // Optional: tags to remove related entries with invalidateTags (see "Tags")
  tags: ["data", `data:${params.id}`],
  // Optional: execute the function and refresh the entry even if cached
  forceRevalidate: false,
  // Optional: see "Enable / disable"
  enabled: true,
  compressionEnabled: true,
});

// meta.cached: true when served from the cache
// meta.timings: { fn: 152.37, serialize: 3.12, compress: 8.4 } (ms, see Statistics)
// meta.readTimings: { decompress: 1.05, deserialize: 2.3 } (compressed cache hits)
// meta.generatedKey: '{"key":["/api/data",{"id":1}],"ns":"other"}'
// meta.namespace: "other" (undefined for an empty namespace)
```

Or with `createCacheFn` to get a bound `runAsync` function:

```typescript
import { createCacheFn } from "@httpx/xcache";

const cacheFn = createCacheFn({
  lru: { maxSize: 50, defaultTTL: 60_000 },
});

const { data } = await cacheFn({
  key: ["/api/data", params],
  fn: () => fetchSmth(params),
});
```

## With compression

You can use compression to reduce the size of the cached data. The library supports `gzip` and `deflate` compression algorithms. To be able to serialize and deserialize the data, you can use adapters like `JsonSerializer` or, with their optional peer dependency installed, `SuperjsonSerializer`, `DevalueSerializer` and `CborxSerializer`:

| Serializer            | Import                    | Peer dependency |
| --------------------- | ------------------------- | --------------- |
| `JsonSerializer`      | `@httpx/xcache`           | none            |
| `SuperjsonSerializer` | `@httpx/xcache/superjson` | `superjson`     |
| `DevalueSerializer`   | `@httpx/xcache/devalue`   | `devalue`       |
| `CborxSerializer`     | `@httpx/xcache/cbor-x`    | `cbor-x`        |

> [!NOTE]
> A serializer is only needed with compression. Without a compressor, `XMemCache` keeps the values as-is in the LRU (no serialization cost, all types supported, same instance returned on each hit). See [choosing a serializer](#choosing-a-serializer) for the memory gains.

```typescript
import { XMemCache, CacheCompress } from "@httpx/xcache";
// serializers with a peer dependency have their own entry
import { SuperjsonSerializer } from "@httpx/xcache/superjson";

const xMemCache = new XMemCache({
  lru: { maxSize: 50, defaultTTL: 120_000 },

  compressor: new CacheCompress({
    // To enable compression the data needs to be serialized
    // Choose between SuperjsonSerializer, CborxSerializer, DevalueSerializer,
    // JsonSerializer
    // (see "Choosing a serializer")
    serializer: new SuperjsonSerializer(),
    algorithm: "gzip", // or 'deflate'

    // Skip compression if the achieved compression ratio is less than
    // the provided ratio. 1.3 means that the compression will be skipped
    // if the ratio does not give at least 30% memory reduction
    // @default 1.3
    minimumRatio: 1.3,

    // Skip compression if the data (or its serialized form) is shorter
    // than 16K characters: small payloads are never compressed
    // @default 16_384
    minimumStringLength: 16_384,

    // Skip compression if the achieved byte saving is less than 32 KB
    // @default 32_768
    minimumByteSaving: 32_768,

    // Compressed bytes are kept as Uint8Array ("binary"), use "base64"
    // or "base64_urlsafe" if a string is required (~33% larger)
    // @default "binary"
    encoding: "binary",

    // Store plain data (without extended types) as JSON, read with
    // JSON.parse (meta.content: "json"). Supported by SuperjsonSerializer
    // at no extra cost, not by DevalueSerializer (see "JSON detection")
    // @default true
    detectJson: true,
  }),
});

const fetchThings = async (params: { name: string }) => {
  return {
    message: `Hello ${params.name}`,
    bigint: BigInt("1234567890123456789012345678901234567890"),
    date: new Date(),
  };
};

// Params are converted into a stable key (@httpx/stable-hash)
const params = { name: "cool", createdAt: new Date() };

const { data } = await xMemCache.runAsync({
  key: ["/api/data", params],
  fn: () => fetchThings(params),
});
```

### Compression meta

Compressed entries keep a meta describing how they were stored. It's returned by `runAsync` in `meta.compression` (when the data was stored compressed):

```typescript
const { data, meta } = await xMemCache.runAsync({
  key: ["/api/data", params],
  fn: () => fetchThings(params),
});

// meta.compression
// {
//   algorithm: "gzip",        // "gzip" | "deflate"
//   encoding: "binary",       // "binary" | "base64" | "base64_urlsafe"
//   serializer: "superjson",  // serializer identifier
//   content: "json",          // "string": compressed as-is (not serialized)
//                             // "json": plain JSON detected (see "JSON detection")
//   originalSize: 974025,     // serialized string length
//   compressedSize: 90333,    // compressed length
//   ratio: 10.78,
// }
```

### JSON detection

With `SuperjsonSerializer`, data without extended types (no `Date`, `Map`, `undefined`, shared references...) is stored as plain JSON (`meta.content: "json"`) and read with `JSON.parse`. The detection has no extra cost: superjson only adds a meta when it encountered extended types. Plain JSON is slightly smaller (no superjson envelope) and can be sent as-is by [createHonoXCache](#hono) to json responses.

`DevalueSerializer` doesn't support it: its output is never plain JSON and it doesn't tell whether extended types were found. Disable it with `detectJson: false`. Custom serializers can support it by implementing `serializeWithJsonDetection`, and `cacheCompress.supportsJsonDetection()` tells whether it's active.

```typescript
const compressor = new CacheCompress({
  serializer: new SuperjsonSerializer(),
  algorithm: "gzip",
});
compressor.supportsJsonDetection(); // true (false with DevalueSerializer)
```

## Enable / disable

The cache and the compression can be enabled or disabled globally, and overridden per call.

| Option | Default | When disabled |
| --- | --- | --- |
| `enabled` | `true` | The function is always executed, the cache is neither read nor written (`meta.bypassed: true`). |
| `compressionEnabled` | `true` | Entries are stored as-is (no serialization cost). Cache keys are unchanged and compressed entries still read. |

```typescript
const xMemCache = new XMemCache({
  lru: { maxSize: 50, defaultTTL: 120_000 },
  compressor: new CacheCompress({
    algorithm: "gzip",
    serializer: new SuperjsonSerializer(),
  }),
  // 👇 Global: ie: disable the cache with an env variable
  enabled: process.env.XCACHE_ENABLED !== "false",
  // 👇 Global: ie: no compression in development
  compressionEnabled: process.env.NODE_ENV === "production",
});

const isPreview = true;

const { data, meta } = await xMemCache.runAsync({
  key: ["/api/data", params],
  fn: () => fetchThings(params),
  // 👇 Per call: overrides the global options
  enabled: !isPreview,
  compressionEnabled: false,
});

// meta.bypassed === true when the cache was disabled for this call
xMemCache.enabled; // global state (readonly)
xMemCache.compressionEnabled; // false when disabled or without compressor
```

> [!TIP]
> Disabling the cache for a call doesn't remove an existing entry, use `forceRevalidate: true` to refresh it. Entries stored while compression is disabled are reported with `skippedReason: "compression_disabled"` in the [statistics](#statistics).

## Deduplication

On a cache miss, concurrent calls having the same key share the in-flight function execution: the function runs once, and all the callers get its result (or its error). This protects the data source when many requests miss the cache at the same time (ie: after expiration).

```typescript
const xMemCache = new XMemCache({
  lru: { maxSize: 50, defaultTTL: 120_000 },
  // 👇 Global, enabled by default
  dedupe: true,
});

const [a, b] = await Promise.all([
  xMemCache.runAsync({
    key: ["/api/data", params],
    fn: () => fetchThings(params),
  }),
  xMemCache.runAsync({
    key: ["/api/data", params],
    fn: () => fetchThings(params),
  }),
]);
// 👆 fetchThings is called once
// a.meta: { cached: false }
// b.meta: { cached: false, deduped: true }

// 👇 Per call: overrides the global option
await xMemCache.runAsync({ key: ["/api/data"], fn, dedupe: false });
```

- Errors are not cached: all the waiting callers get the same error, and the next call executes the function again.
- Calls with `forceRevalidate: true` never wait for an in-flight execution (it may have started before the data changed), but the following calls wait for theirs. A result never replaces an entry created by an execution started after it: an older execution completing last returns its data to its callers, but keeps the newer entry.
- Bypassed calls (`enabled: false`) are never deduplicated.
- The first caller's `ttl` (and `fn`) is used, and all the callers get the same data reference (as with cache hits).
- Deduplication is done per `XMemCache` instance.

## Tags

Entries can be tagged, and removed by tag with `invalidateTags()`. It's useful when a mutation affects several cached keys (ie: a user and the lists containing it):

```typescript
const getUser = (id: number) =>
  xMemCache.runAsync({
    key: ["/api/user", { id }],
    fn: () => fetchUser(id),
    tags: ["users", `user:${id}`],
  });

const listUsers = (page: number) =>
  xMemCache.runAsync({
    key: ["/api/users", { page }],
    fn: () => fetchUsers(page),
    // tags can also be computed from the result
    tags: (users) => ["users", ...users.map((u) => `user:${u.id}`)],
  });

// after updating user 1: removes its entry and the pages containing it
const removed = xMemCache.invalidateTags("user:1"); // number of removed entries
// several tags: entries having at least one of them
xMemCache.invalidateTags(["users", "orgs"]);
```

- Invalidation is immediate: the entries are removed from the lru (memory is released), the next calls execute the function again.
- A function executing while one of its tags is invalidated returns its result, but doesn't store it (it may be stale). With [deduplication](#deduplication), calls made after the invalidation don't join that execution. When `tags` is a function, the tags are only known after the execution: any invalidation detaches it.
- The tags of an entry are returned in `meta.tags` (on misses and hits), `getEntryInfo().tags`, `getStats().entries[].tags` and `entries()`, the number of removed entries in `getStats().totals.invalidated`.
- `getTags()` returns the tags in use, with their number of (non-expired) entries:

```typescript
xMemCache.getTags();
// [{ tag: "user:1", items: 2 }, { tag: "users", items: 5 }]
```

- Tags are not namespaced: `invalidateTags("users")` removes the entries of all namespaces. Prefix them if needed (ie: `admin:users`).
- Like the cache, tags are local to the `XMemCache` instance (and process): use a pub/sub to invalidate across processes.

### Typed tags

By default any string is accepted. Use `defineCacheTags()` to define the tags in one place, and type the cache with them to catch typos:

```typescript
import { defineCacheTags, XMemCache, type InferCacheTag } from "@httpx/xcache";

export const tags = defineCacheTags({
  users: true, // tags.users: "users"
  user: (id: number) => id, // tags.user(1): "user:1"
  member: (orgId: number, id: number) => `${orgId}/${id}`, // tags.member(1, 2): "member:1/2"
});

// "users" | `user:${number}` | `member:${string}`
type AppTag = InferCacheTag<typeof tags>;

const xMemCache = new XMemCache<AppTag>({
  lru: { maxSize: 50, defaultTTL: 60_000 },
});

await xMemCache.runAsync({
  key: ["/api/users", { page }],
  fn: () => fetchUsers(page),
  tags: (users) => [tags.users, ...users.map((u) => tags.user(u.id))],
});

xMemCache.invalidateTags(tags.user(1));
xMemCache.invalidateTags("usr:1"); // ❌ type error
```

| Definition | Tag | Type |
| --- | --- | --- |
| `users: true` | `tags.users` → `"users"` | `"users"` |
| `user: (id: number) => id` | `tags.user(1)` → `"user:1"` | `` `user:${number}` `` |
| `locale: (l: "fr" \| "en") => l` | `tags.locale("fr")` → `"locale:fr"` | `"locale:fr" \| "locale:en"` |
| `org: (slug: string) => slug` | `tags.org("acme")` → `"org:acme"` | `` `org:${string}` `` |

- Tags are still plain strings, only checked by TypeScript: matching literals like `"user:1"` are accepted too, and anything can follow the prefix of a `string` value (ie: `"org:"`).
- When combining several strings in a tag, use a separator they can't contain: `("a/b", "c")` and `("a", "b/c")` would both give `a/b/c`.
- There are no wildcards (ie: `user:*`): add a common tag to the entries, like `tags.users` above, to invalidate them all.
- `createCacheFn<AppTag>()` only returns `runAsync`: use an `XMemCache` instance to call `invalidateTags()`.

#### Split the definitions

Tags can be defined next to each feature, and merged for the cache. Names must be unique, as they are the tags:

```typescript
const userTags = defineCacheTags({ users: true, user: (id: number) => id });
const orgTags = defineCacheTags({ org: (slug: string) => slug });

const tags = { ...userTags, ...orgTags };

const xMemCache = new XMemCache<InferCacheTag<typeof tags>>({
  lru: { maxSize: 50, defaultTTL: 60_000 },
});
```

To adopt typed tags progressively, allow the existing ones in the union: ``XMemCache<AppTag | `legacy:${string}`>``.

#### Pass a typed cache to a function

A typed cache isn't assignable to `XMemCache`, as it doesn't accept any tag. Use its type, a generic, or only the methods needed:

```typescript
// a given type of tags
const onUserUpdated = (cache: XMemCache<AppTag>, id: number) =>
  cache.invalidateTags(tags.user(id));

// any type of tags
const purge = <TTag extends string>(cache: XMemCache<TTag>, tag: TTag) =>
  cache.invalidateTags(tag);

// read only: accepts all the caches
const report = (cache: Pick<XMemCache, "getStats" | "getTags">) =>
  cache.getStats().totals;
```

#### Tags received from another process

Tags received as strings (ie: a pub/sub message) can't be verified by TypeScript. Unknown tags are harmless, as they don't match any entry, so a cast is enough:

```typescript
const onMessage = (message: string) => {
  const received = JSON.parse(message) as AppTag[];
  xMemCache.invalidateTags(received);
};
```

## Delete entries

`delete()` removes entries by generated key, and returns the number of (non-expired) entries removed. Generated keys are returned in `meta.generatedKey`, `getEntryInfo().key`, `getStats().entries[].key`, `entries()` and `onEviction`:

```typescript
const { meta } = await xMemCache.runAsync({
  key: ["/api/user", { id: 1 }],
  fn: () => fetchUser(1),
});

xMemCache.delete(meta.generatedKey); // 1
// several entries
xMemCache.delete([key1, key2]);
// entries created by the hono helper (the generated key includes the origin)
const info = xcache.getEntryInfo({ key: ["/api/products", { id: "1" }] });
if (info) xcache.cache.delete(info.key);
```

- Like `invalidateTags()`, a function executing for a deleted key returns its result but doesn't store it, and with [deduplication](#deduplication), calls made after the deletion don't join that execution.
- To remove related entries without tracking their keys, see [tags](#tags).

## Abort signal

Pass a `signal` to abort a call (ie: `AbortController`, `AbortSignal.timeout()`). The function receives it to cancel its own work (ie: `fetch`).

```typescript
const { data } = await xMemCache.runAsync({
  key: ["/api/products", { id }],
  fn: ({ signal }) =>
    fetch(`/api/products/${id}`, { signal }).then((r) => r.json()),
  // 👇 ie: abort after 5 seconds
  signal: AbortSignal.timeout(5_000),
});
```

- The call rejects with the signal reason (ie: `AbortError`, `TimeoutError`) as soon as it's aborted, even if the function ignores the signal. An already aborted signal rejects immediately, cache hits included.
- The result of an aborted execution is never stored (ie: a function returning a fallback value when aborted).
- With [deduplication](#deduplication), the execution is shared: aborting a call only rejects that call, and the function's signal is aborted when **all** the waiting calls are aborted (an aborted execution is never joined). Calls without a signal keep the execution alive.
- The function receives no signal when the call has none.

## Retries

When the function fails because of a short outage (a 503, a refused connection), it can be executed again. Retries are off by default.

```typescript
const xMemCache = new XMemCache({
  lru: { maxSize: 50, defaultTTL: 60_000 },
  // Global, for all the calls
  retry: {
    maxAttempts: 3,
    // only a failure worth retrying
    shouldRetry: (error) => error instanceof HttpServiceUnavailable,
  },
});

// Per call: the given fields win over the global ones
await xMemCache.runAsync({ key: ["/api/data"], fn, retry: { maxAttempts: 5 } });

// never retried
await xMemCache.runAsync({ key: ["/api/data"], fn, retry: false });
```

| Option | Default | Description |
| --- | --- | --- |
| `shouldRetry` | none, required | Whether to retry after an error. |
| `maxAttempts` | `4` | Maximum number of attempts, the first one included. |
| `baseDelayMs` | `250` | Maximum delay before the first retry in milliseconds, doubled for each retry. |
| `maxDelayMs` | `5000` | Upper limit of the delay in milliseconds. |

The delay is random between 0 and its maximum: 0-250ms, 0-500ms, then 0-1s. Without the random part, all the instances of a service would retry at the same time.

`shouldRetry` has no default: only you know if running the function again is safe. Invalid options, or enabling the retries without `shouldRetry`, throw a `TypeError`.

- With [deduplication](#deduplication), the attempts and the waits are shared: all the waiting callers get the result of the last attempt, and the `retry` of the first caller is used.
- The [abort signal](#abort-signal) covers all the attempts and the waits. `AbortSignal.timeout(5_000)` limits the total time, retries included.
- When a tag is invalidated or the key deleted between two attempts, the result is returned but not stored.
- The function is also retried when the cache is disabled (`enabled: false`).
- `meta.retries` is the number of retries, when there are some, and `totals.retries` their sum in the [statistics](#statistics). `timings.fn` is the time of the last attempt, without the waits.

> [!TIP]
> With [hono](#hono), the client waits for the response: up to 1.75 seconds more with the default options. Prefer a shorter `baseDelayMs`, and a `signal` to limit the total time.

## Statistics

`getStats()` returns statistics about the cached entries and the totals of the instance, and `getEntryInfo()` the info of a single entry. Expired entries are ignored and the lru order is not affected.

```typescript
const stats = xMemCache.getStats();
// {
//   items: 3,                // non-expired entries
//   nativeItems: 1,          // stored as-is (no compressor or compression skipped)
//   compressedItems: 2,
//   compressedSize: 180666,  // total size of the compressed entries
//   originalSize: 1948050,   // same entries, serialized size before compression
//   nativeOriginalSize: 1520, // native entries with a known original size
//   compressionSavings: 1767384, // originalSize - compressedSize
//   entries: [               // least recently used first
//     {
//       key: '{"compressorId":"cache-compress:superjson","key":["/api/data",{"name":"cool"}],"ns":"default"}',
//       namespace: "default",
//       format: "compressed",
//       size: 90333,
//       originalSize: 974025, // size before compression
//       compression: { algorithm: "gzip", encoding: "binary", serializer: "superjson", originalSize: 974025, compressedSize: 90333, ratio: 10.78 },
//       createdAt: 1792411200000,
//       timings: { fn: 152.37, serialize: 3.12, compress: 8.4 },
//       usage: { hits: 42, deduped: 3, avgReadTime: 1.12, savedTime: 6798.09 },
//       expiresIn: 118500,   // remaining ttl in milliseconds
//       expiresAt: 1792411320000, // expiry time (epoch milliseconds)
//     },
//     {
//       key: '{"compressorId":"cache-compress:superjson","key":["/api/small"],"ns":"default"}',
//       namespace: "default",
//       format: "native",
//       originalSize: 1520,  // serialized size, when computed
//       skippedReason: "minimum_byte_saving_not_met",
//       createdAt: 1792411123000,
//       timings: { fn: 12.5, serialize: 0.08 },
//       usage: { hits: 10, deduped: 0, avgReadTime: 0, savedTime: 124.92 },
//       expiresIn: 42000,
//       expiresAt: 1792411243000,
//     },
//     // ...
//   ],
//   totals: {                // since the instance creation (or resetStats)
//     hits: 1250,
//     misses: 80,
//     deduped: 12,
//     bypassed: 5,
//     invalidated: 3,        // entries removed by invalidateTags
//     retries: 2,            // retries of the functions
//     savedTime: 184320.12,  // estimated time saved in milliseconds
//     peakSize: 245010,      // highest compressedSize + nativeOriginalSize seen
//   },
// }

const info = xMemCache.getEntryInfo({ key: ["/api/data", params] });
// same shape as an entry above, or undefined when not cached
```

`timings` holds the time spent creating the entry on the cache miss, in milliseconds. It's also returned by `runAsync` in `meta.timings` (on a cache hit: the timings of the execution that created the entry, ie: the time saved).

| Timing | Description |
| --- | --- |
| `fn` | Time taken by the cached function (the last attempt when retried). |
| `serialize` | Serialization time. Absent when not serialized (no compressor, strings, trivial values). |
| `compress` | Compression time. Absent when compression wasn't attempted, present when skipped afterwards (ie: ratio not met). |

On a cache hit of a compressed entry, `runAsync` also returns the time spent reading the entry for this call in `meta.readTimings` (`{ decompress, deserialize }`, `deserialize` being absent for strings). It's not set for native entries (nothing to read) and cache misses.

### Usage and savings

Each entry keeps its `usage` since its creation: `hits`, `deduped` calls (joined the execution that created it), `avgReadTime` (decompress + deserialize, 0 for native entries) and the estimated `savedTime` in milliseconds:

```
savedTime = (hits + deduped) × timings.fn − total read time − (timings.serialize + timings.compress)
```

The usage is tied to the entry: it's dropped when the entry expires and starts over when it's replaced (ie: `forceRevalidate`), always measured against the timings of the current entry. A negative `savedTime` means the cache costs more than it saves for that key (ie: a fast function with a large payload to compress).

`totals` sums all the calls of the instance (`runAsync` and `runAsyncEntry`) and is kept when entries expire or the cache is cleared. Use `resetStats()` to reset it.

`totals.peakSize` is the highest measured size of the entries (`compressedSize + nativeOriginalSize`) encountered. It's sampled when calling `getStats()`, `clear()` and `clearExpired()`, so peaks between those calls are not seen (ie: call `clearExpired()` on an interval).

> [!NOTE]
> `compressionSavings` and `peakSize` are estimates: sizes are lengths, string chars for string serializers and base64 encoding, bytes for binary ones (non-ASCII chars take more than one byte). They're the same lengths used for the compression `ratio`.

```typescript
const { totals } = xMemCache.getStats();
const hitRatio = totals.hits / (totals.hits + totals.misses + totals.deduped);

xMemCache.resetStats(); // ie: after a deployment warmup
```

> [!NOTE]
> Native (uncompressed) entries are live objects: their `originalSize` is only set when it could be computed (serialized before compression was skipped, strings and `Uint8Array`), and only those are included in `nativeOriginalSize`.

### Iterating over the entries

`entries()` iterates over the non-expired entries (least recently used first) without changing the lru order. Entries are returned as stored, use `readEntry()` to get the data of compressed entries:

```typescript
for (const [key, entry] of xMemCache.entries()) {
  // entry: { format, data, meta, tags, namespace, createdAt, timings, usage }
  const data = await xMemCache.readEntry(entry);
}
```

### Clearing expired entries

Expired entries are never served, but they're only removed from the lru when accessed or evicted. `clearExpired()` removes them and returns the number of removed entries. `clear()` removes all the entries.

```typescript
const removed = xMemCache.clearExpired();

// ie: periodically release the memory of expired entries
setInterval(() => xMemCache.clearExpired(), 60_000).unref();
```

`expiredEntries()` iterates over the expired entries not removed yet (least recently used first), without removing them or changing the lru order. Like `entries()`, entries are returned as stored:

```typescript
for (const [key, entry] of xMemCache.expiredEntries()) {
  // expiresAt: expiry time (epoch milliseconds), also for expired entries
  console.log(key, entry.format, entry.createdAt, xMemCache.expiresAt(key));
}
// number of expired entries
const expiredCount = xMemCache.size - xMemCache.getStats().items;
```

### Max TTL

`lru.maxTTL` caps the time to live of all the entries: `defaultTTL` and any `ttl` given to `runAsync()` (shorter ones are kept). Entries are still created as usual (function, serializer, compressor, dedupe, tags), they just expire sooner. Useful in development: unlike `enabled: false`, the whole cache pipeline keeps running while the cache stays very short lived.

```typescript
const xMemCache = new XMemCache({
  lru: {
    maxSize: 500,
    defaultTTL: 60_000,
    maxTTL: process.env.NODE_ENV === "development" ? 50 : undefined,
  },
});

// stored for 50ms in development, 10 minutes otherwise
await xMemCache.runAsync({ key: ["/api/data"], fn, ttl: 600_000 });
```

`expiresIn` / `expiresAt` (stats, entry info) and the hono `cacheControl: { maxAge: "ttl" }` header reflect the capped ttl.

### Clock cache

The underlying `TimeLruCache` reads the clock on every expiry check by default (`lru.clockCacheMs: false`). Its `get()` and `has()` don't return expired entries and remove them; `peek()` returns `undefined` for an expired entry but doesn't remove it or call `onEviction`. Iteration can still yield expired entries. Set `lru.clockCacheMs` to reuse the time for a few milliseconds (from 1 to 10), when the entries are read a lot; a stale cached time can then let expiry-checking methods treat an expired entry as live until the timer refreshes it, or longer while the event loop is blocked:

```typescript
const xMemCache = new XMemCache({
  lru: {
    maxSize: 500,
    defaultTTL: 60_000,
    clockCacheMs: 1,
  },
});
```

It has no effect on [Cloudflare Workers](https://belgattitude.github.io/httpx/lru/api#clockcachems). See the [Cloudflare clock edge case](#cloudflare) for how deployed Workers affect ttl expiry.

### Configuration

`getConfig()` returns the configuration of the instance, including the compressor options when set.

```typescript
xMemCache.getConfig();
// {
//   namespace: "default",
//   ttl: 120000,              // lru defaultTTL
//   maxTTL: 50,               // lru maxTTL, when set
//   clockCacheMs: 1,         // lru clockCacheMs, when set
//   maxSize: 50,              // lru maxSize
//   enabled: true,
//   compressionEnabled: true, // false when disabled or without compressor
//   dedupe: true,
//   retry: {                  // undefined when not set
//     maxAttempts: 3,
//     baseDelayMs: 250,
//     maxDelayMs: 5000,
//   },
//   compressor: {             // undefined without compressor
//     id: "cache-compress:superjson",
//     algorithm: "gzip",
//     encoding: "binary",     // "binary" | "base64" | "base64_urlsafe"
//     serializer: "superjson",
//     binarySerializer: false,
//     jsonDetection: true,
//     minimumRatio: 1.3,
//     minimumStringLength: 16384,
//     minimumByteSaving: 32768,
//   },
// }
```

Custom compressors can implement the optional `getConfig()` method, otherwise only their `id` is returned.

## Hono

`@httpx/xcache/hono` provides a helper to cache [hono](https://hono.dev) route responses (`hono` is an optional peer dependency).

```typescript
import { createHonoXCache } from "@httpx/xcache/hono";
import { Hono } from "hono";

// One instance per app (JsonSerializer + gzip by default)
const xcache = createHonoXCache({
  lru: { maxSize: 500, defaultTTL: 60_000 },
});

const app = new Hono();

app.get("/api/products/:id", (c) =>
  xcache.json(c, {
    key: ["/api/products", { id: c.req.param("id") }],
    fn: () => fetchProduct(c.req.param("id")),
    ttl: 30_000, // optional
  })
);
```

- **Compressed entries are sent as-is**: when the client accepts the compression algorithm (`Accept-Encoding`), the stored gzip/deflate bytes are sent with `Content-Encoding`, without decompression nor serialization. Otherwise they are decompressed (but not deserialized). Note that browsers don't allow setting `Accept-Encoding` (forbidden header): requests created in a browser (ie: hono in a service worker, `app.request()` in browser tests) never get a `Content-Encoding` response.
- **ETag**: a weak `ETag` is sent, and `304 Not Modified` is returned when `If-None-Match` matches. It changes every time the entry is refreshed.
- **Deduplication**: concurrent requests missing the cache for the same key share one function execution (see [deduplication](#deduplication)).
- **Enable / disable**: `enabled` and `compressionEnabled` work as for `XMemCache`, globally or per call (ie: `xcache.json(c, { key, fn, enabled: c.req.query("nocache") === undefined })`). When the cache is bypassed, no `ETag` is sent. Prefer `compressionEnabled: false` over `compression: false` to toggle compression, as it keeps the same cache keys.
- **Cache-Control**: none by default, the data is only cached on the server (see [Cache-Control](#cache-control)).
- **Errors are not cached**: see [error handling](#error-handling).
- **Abort**: see [client disconnects and timeouts](#client-disconnects-and-timeouts).
- `Vary: Accept-Encoding` is sent when compression is enabled, merged with the `Vary` set by the middlewares and by the `headers` option. Hono's `compress()` middleware skips responses already having a `Content-Encoding`.

Options:

```typescript
createHonoXCache({
  // A dedicated XMemCache is created with these lru options (or use an
  // existing instance, see "With an existing XMemCache instance")
  lru: { maxSize: 500, defaultTTL: 60_000 },
  namespace: "default",
  // The serialized string is the response body
  serializer: new JsonSerializer(),
  contentType: "application/json; charset=utf-8",
  // or false to disable compression
  compression: {
    algorithm: "gzip", // or "deflate"
    minimumRatio: 1.3,
    minimumStringLength: 16_384,
    minimumByteSaving: 32_768,
  },
  etag: true,
  cacheControl: false, // see "Cache-Control"
  debugHeaders: false, // "X-XCache: HIT|MISS|DEDUPED|BYPASS" header
  // Global enable / disable (see "Enable / disable")
  enabled: true,
  // Share the in-flight execution of concurrent requests (see "Deduplication")
  dedupe: true,
  // Run the function again when it fails (default: false), see "Retries"
  retry: { baseDelayMs: 50, shouldRetry: (error) => isUnavailable(error) },
  compressionEnabled: process.env.NODE_ENV === "production",
});
```

> [!NOTE]
> The response body is the serialized string. With `SuperjsonSerializer` or `DevalueSerializer`, set a matching `contentType` (ie: `application/superjson+json`), the client will need to deserialize it.

### With an existing XMemCache instance

Instead of an `lru`, an existing `XMemCache` instance can be provided. Its lru, namespace, compressor and enabled options are used:

> [!TIP]
> Compressed entries are sent as-is (`Content-Encoding`) when created with the response serializer, or when stored as plain JSON ([JSON detection](#json-detection)) for a `JsonSerializer` response. When the instance compressor and the responses use the same `SuperjsonSerializer`, set `detectJson: false`: plain JSON entries would need to be re-serialized for superjson responses.

```typescript
const xMemCache = new XMemCache({
  lru: { maxSize: 500, defaultTTL: 60_000 },
  compressor: new CacheCompress({
    algorithm: "gzip",
    serializer: new JsonSerializer(),
  }),
});

const xcache = createHonoXCache({ cache: xMemCache });
```

| Entry stored by the instance | Response |
| --- | --- |
| compressed, same serializer as the helper (`json`) | sent as-is with `Content-Encoding` (base64 entries are decoded first) |
| compressed with another serializer (ie: `superjson`) | decompressed, deserialized and re-serialized with the helper serializer |
| native | serialized with the helper serializer |

> [!TIP]
> To benefit from sending compressed bytes as-is, use the same serializer in the instance compressor and in the helper (`JsonSerializer` by default), and `encoding: "binary"` (default). The `lru`, `namespace`, `compression`, `enabled` and `compressionEnabled` options can't be used with `cache` (the instance ones are used, `namespace`, `enabled` and `compressionEnabled` can still be set per call).

#### Cache keys origin

Keys created by the hono helper include an `"origin":"hono"` part, so a route and a service calling `xMemCache.runAsync()` with the same key on the same instance don't share (or overwrite) entries, as the cached data and the route response may differ:

```typescript
// '{"compressorId":"cache-compress:json","key":["/api/products",{"id":"1"}],"ns":"default"}'
await xMemCache.runAsync({ key: ["/api/products", { id: "1" }], fn });

// '{"compressorId":"cache-compress:json","key":["/api/products",{"id":"1"}],"ns":"default","origin":"hono"}'
await xcache.json(c, { key: ["/api/products", { id: "1" }], fn });

xcache.getEntryInfo({ key: ["/api/products", { id: "1" }] }); // hono entry info
```

The `origin` param is also available on `runAsync()`, `runAsyncEntry()` and `getEntryInfo()` for other integrations.

### Tags with hono

Cached responses can be tagged like any other entry (see [tags](#tags)), and invalidated with the underlying `cache`:

```typescript
import { defineCacheTags, type InferCacheTag } from "@httpx/xcache";
import { createHonoXCache } from "@httpx/xcache/hono";
import { Hono } from "hono";

const tags = defineCacheTags({
  products: true,
  product: (id: string) => id,
});

const xcache = createHonoXCache<InferCacheTag<typeof tags>>({
  lru: { maxSize: 500, defaultTTL: 60_000 },
});

const app = new Hono();

app.get("/api/products/:id", (c) => {
  const id = c.req.param("id");
  return xcache.json(c, {
    key: ["/api/products", { id }],
    fn: () => fetchProduct(id),
    tags: [tags.products, tags.product(id)],
  });
});

app.put("/api/products/:id", async (c) => {
  const id = c.req.param("id");
  await updateProduct(id, await c.req.json());
  xcache.cache.invalidateTags(tags.product(id));
  return c.body(null, 204);
});
```

- With an existing instance, `createHonoXCache({ cache })` infers the type of the tags from the cache. Invalidating a tag removes its entries whether they were created by the helper or by `cache.runAsync()`.
- Only the server cache is invalidated: with a [Cache-Control](#cache-control) header, clients may keep their copy until it expires.

### Cache-Control

By default no `Cache-Control` header is sent: a server memory cache shouldn't make browsers or CDNs cache data that might be private. Use the `cacheControl` option, globally or per call:

```typescript
const xcache = createHonoXCache({
  lru: { maxSize: 500, defaultTTL: 60_000 },
  // 👇 max-age = remaining ttl of the server cache entry, so the client
  //    cache lifetime normally follows the server entry's remaining lifetime
  cacheControl: { maxAge: "ttl", scope: "private", staleWhileRevalidate: 30 },
  // → "Cache-Control: private, max-age=<remaining ttl>, stale-while-revalidate=30"
});

app.get("/api/products/:id", (c) =>
  xcache.json(c, {
    key: ["/api/products", { id: c.req.param("id") }],
    fn: () => fetchProduct(c.req.param("id")),
    // 👇 Per call override: false, a string or options
    cacheControl: "public, max-age=60",
  })
);
```

| `cacheControl` | Cache-Control header |
| --- | --- |
| `false` (default) | none |
| `"public, max-age=60"` | sent as-is |
| `{ maxAge: 60 }` | `private, max-age=60` |
| `{ maxAge: "ttl", scope: "public" }` | `public, max-age=<remaining server ttl in seconds>` |
| `{ maxAge: "ttl", staleWhileRevalidate: 30 }` | `private, max-age=<remaining ttl>, stale-while-revalidate=30` |

- `scope` defaults to `private`, shared caches (CDN) only cache when explicitly `public`.
- A `Cache-Control` provided in `headers` always takes precedence.
- Nothing is sent when the cache is bypassed (`enabled: false`). `304` responses keep the header.

### Edge cases

#### ETags and clock changes

The Hono helper assigns each cache entry a weak ETag revision, so a replacement entry gets a different validator even if the system clock moves backward or returns the same timestamp. The same validator is used for compressed and uncompressed responses of one entry. A new process gets a new validator namespace, so clients revalidate after a restart.

#### TTL-based `Cache-Control`

With `maxAge: "ttl"`, the helper derives `max-age` from the server entry's reported expiry. That expiry is converted from the monotonic clock using wall-clock readings, so a pause between those readings or a system-clock adjustment can make the reported remaining ttl inaccurate. In particular, a backward clock adjustment can make a client `max-age` longer than the server entry's remaining lifetime; this is not a strict guarantee across clock changes. Setting `clockCacheMs: false` disables clock-read caching, but does not avoid these cases.

#### Cloudflare

In deployed Cloudflare Workers, `performance.now()` is intentionally reduced in precision and returns the time of the last I/O, just like `Date.now()`. It does not advance during code execution, so it is not an independent monotonic clock there and clock adjustments can affect XCache ttl expiry. See [Cloudflare's documentation](https://developers.cloudflare.com/workers/runtime-apis/web-standards/#performancetimeorigin-and-performancenow).

### Client disconnects and timeouts

Pass the request signal to abort the function when the client disconnects. A `499` response (nobody reads it) is returned instead of throwing. Combine it with a timeout with `AbortSignal.any()`, a timeout error is propagated as usual (see [error handling](#error-handling)).

```typescript
app.get("/api/products/:id", (c) =>
  xcache.json(c, {
    key: ["/api/products", { id: c.req.param("id") }],
    fn: ({ signal }) => fetchProduct(c.req.param("id"), { signal }),
    signal: c.req.raw.signal,
    // or with a timeout
    // signal: AbortSignal.any([c.req.raw.signal, AbortSignal.timeout(5_000)]),
  })
);
```

> [!TIP]
> Not aborting is a valid choice: an expensive execution completed after the client has left still populates the cache for the next requests. With deduplication, a disconnecting client only aborts the execution when all the other waiting clients are gone too.

### Error handling

When `fn` throws, nothing is cached and the error is propagated: the next request will retry, and an existing entry is kept if a revalidation (`forceRevalidate`) fails. Handle errors as usual with hono, ie: with [@httpx/exception](https://github.com/belgattitude/httpx/tree/main/packages/exception):

```typescript
import { HttpNotFound, isHttpException } from "@httpx/exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

const fetchProduct = async (id: string) => {
  const product = await db.products.find(id);
  if (product === undefined) {
    // 👇 Not cached, retried on the next request
    throw new HttpNotFound(`Product ${id} not found`);
  }
  return product;
};

app.get("/api/products/:id", (c) =>
  xcache.json(c, {
    key: ["/api/products", { id: c.req.param("id") }],
    fn: () => fetchProduct(c.req.param("id")),
  })
);

app.onError((err, c) => {
  if (isHttpException(err)) {
    return c.json(
      { error: err.message },
      err.statusCode as ContentfulStatusCode
    );
  }
  return c.json({ error: "Internal Server Error" }, 500);
});
```

> [!TIP]
> To cache "not found" results too (ie: to protect the database), return a value instead of throwing and build the response with the underlying cache:
>
> ```typescript
> app.get("/api/products/:id", async (c) => {
>   const id = c.req.param("id");
>   const { data } = await xcache.cache.runAsync({
>     key: ["/api/products", { id }],
>     fn: async () => (await db.products.find(id)) ?? null,
>   });
>   return data === null ? c.json({ error: "Not found" }, 404) : c.json(data);
> });
> ```

To use compressed entries in other contexts, `XMemCache.runAsyncEntry()` returns the stored entry as-is (`{ entry, cached, bypassed, generatedKey, namespace, expiresIn }`), with `entry.format` being `"compressed"` (`entry.data` is the compressed `Uint8Array`, `entry.meta` the compression meta) or `"native"`. Use `xMemCache.readEntry(entry)` to get the decompressed data.

## Effect

XMemCache can be provided as an [Effect](https://effect.website) v3 service, and called with `Effect.tryPromise`. No extra dependency is needed.

```typescript
import { XMemCache } from "@httpx/xcache";
import { Context, Data, Effect, Layer, ManagedRuntime } from "effect";

class XCache extends Context.Tag("XCache")<XCache, XMemCache>() {
  static readonly Live = Layer.sync(
    XCache,
    () =>
      new XMemCache({
        lru: { maxSize: 500, defaultTTL: 60_000 },
      })
  );
}

class ProductError extends Data.TaggedError("ProductError")<{
  cause: unknown;
}> {}

// Any effect without requirements (ie: an http request)
const fetchProduct = (id: string) =>
  Effect.tryPromise({
    try: (signal) =>
      fetch(`https://example.com/api/products/${id}`, { signal }).then(
        (res) => res.json() as Promise<{ id: string; name: string }>
      ),
    catch: (cause) => new ProductError({ cause }),
  });

const getProduct = (id: string) =>
  Effect.gen(function* () {
    const xcache = yield* XCache;
    const { data } = yield* Effect.tryPromise({
      try: (signal) =>
        xcache.runAsync({
          key: ["/api/products", { id }],
          fn: ({ signal }) => Effect.runPromise(fetchProduct(id), { signal }),
          // 👇 interrupting the fiber aborts the call
          signal,
          ttl: 30_000, // optional
        }),
      catch: (cause) => new ProductError({ cause }),
    });
    return data;
  });

// One cache for the app: the layer is built once by the runtime
const runtime = ManagedRuntime.make(XCache.Live);

const product = await runtime.runPromise(getProduct("1"));
```

- **One instance**: build the layer once (ie: `ManagedRuntime`, or provide it at the app entry point). Providing `XCache.Live` on each call would create a new, empty cache every time.
- **Errors are not cached**: a failed effect rejects the call, and the next call runs it again. The original error is available in `cause`.
- **Interruption**: the `signal` given by `Effect.tryPromise` aborts the call when the fiber is interrupted (ie: `Effect.timeout`), and the result of an aborted execution is never stored (see [abort signal](#abort-signal)).
- **Requirements**: `Effect.runPromise` needs an effect without requirements. For an effect using services, get the current runtime with `Effect.runtime<R>()` and use `Runtime.runPromise(runtime)(effect, { signal })` instead.

## Choosing a serializer

A serializer is only used when compression is enabled. Without a compressor, values are stored as live objects in memory, so no serializer is involved.

### Memory gains

Estimated memory used by one cached entry (~11k rows, Node 26.12.0, V8 heap for live objects, gzip with `encoding: "binary"`):

| Data | No compression (live objects) | json | superjson | superjson+dedupe | devalue | cbor-x ² |
| --- | --: | --: | --: | --: | --: | --: |
| Native types | 2.01 MB | 90 kB (-96%) | 90 kB (-96%) | 90 kB (-96%) | 214 kB (-89%) | 🥇 74 kB (-96%) |
| Extended types (Date, BigInt...) | 3.95 MB | n/a | 322 kB (-92%) | 286 kB (-93%) | 359 kB (-91%) | 🥇 147 kB (-96%) |
| Repeated objects (10 shared refs) | 973 kB | 65 kB (-93%) ¹ | 121 kB (-88%) | 83 kB (-91%) | 136 kB (-86%) | 🥇 41 kB (-96%) |

¹ json does not preserve shared references: each row gets its own copy once deserialized. superjson, superjson+dedupe, devalue and cbor-x restore them.

² cbor-x measured separately on Node 24.21.0 (same data, `CborxSerializer` defaults: records and structuredClone).

Compression trades CPU for memory: each cache hit pays gunzip + deserialize (see below) and returns a new copy of the data. With `encoding: "base64"`, add ~33% to the compressed sizes.

### Performance and size

Measured on Node 26.12.0 with ~11k rows, gzip sizes with `encoding: "binary"`. Bun 1.4.3 shows the same ranking, with faster json and devalue.

> [!NOTE]
> The table was measured with superjson 2.2.6. In the latest [benchmarks](#benchmarks) (Node 26.15.1, superjson 2.2.7), superjson serializes much faster: 3.4 ms on native types (~2.3x slower than json, and faster than devalue) and 32 ms on extended types.

|  | json | superjson | superjson+dedupe | devalue | cbor-x ³ |
| --- | --- | --- | --- | --- | --- |
| **Recommended for** | JSON-safe data (default choice) | Extended types, read-heavy caches | Extended types with repeated objects, using compression | Extended types, write-heavy caches | Extended types, fastest and smallest (binary) |
| Extended types (Date, BigInt, Map...) | ❌ | ✅ | ✅ | ✅ | ✅ |
| Preserves shared references | ❌ (duplicated) | ✅ (duplicated in output) | ✅ | ✅ | ✅ |
| _Native types (974 kB json)_ |  |  |  |  |  |
| Serialize | 🥇 1.6 ms | 12.3 ms (~8x slower) | 12.2 ms (~8x slower) | 9.0 ms (~6x slower) | 2.7 ms |
| Deserialize | 🥇 1.2 ms | 🥇 1.1 ms | 🥇 1.1 ms | 3.0 ms | 1.3 ms |
| Size raw / gzip | 974 kB / 90 kB | 974 kB / 90 kB | 974 kB / 90 kB | 1.19 MB / 214 kB (~2.4x larger) | 🥇 510 kB / 🥇 74 kB |
| _Extended types_ |  |  |  |  |  |
| Serialize | n/a | 78 ms | 67 ms | 21 ms | 🥇 4.7 ms |
| Deserialize | n/a | 32 ms | 24 ms | 9 ms | 🥇 2.0 ms |
| Size raw / gzip | n/a | 3.62 MB / 322 kB | 3.24 MB / 286 kB | 2.47 MB / 359 kB | 🥇 829 kB / 🥇 147 kB |
| _Repeated objects (10 shared refs)_ |  |  |  |  |  |
| Serialize | 8.1 ms | 29.8 ms | 14.8 ms | 7.0 ms | 🥇 2.6 ms |
| Deserialize | 3.6 ms | 14.0 ms | 3.1 ms | 2.3 ms | 🥇 0.9 ms |
| Size raw / gzip | 2.15 MB / 65 kB | 2.82 MB / 121 kB | 754 kB / 83 kB | 688 kB / 136 kB | 🥇 245 kB / 🥇 41 kB |
| **Advantages** | Fastest on native types, readable, no dependency | Fast deserialize, compresses well | Best gzip size of the text serializers with extended types, fast deserialize | Fast serialize with extended types, small raw output | Fastest with extended types, smallest raw and gzip |
| **Drawbacks** | No extended types, shared references are lost | Slowest serialize, large raw output with shared references | Slow serialize | Compresses poorly (~2.4x larger gzip) | Binary (not readable), records only readable by cbor-x, peer dependency |

³ cbor-x measured separately on Node 24.21.0 with the native decoder (`cbor-extract`, optional dependency of cbor-x). For reference, json serialize / deserialize took 1.8 ms / 1.8 ms on native types in the same run. Without the native decoder (browsers, bun...), deserialization is ~30-50% slower.

> [!TIP]
> Dedupe is a superjson option, use a custom serializer to enable it:
>
> ```typescript
> import type { ICacheSerializer } from "@httpx/xcache";
> import { SuperJSON } from "superjson";
>
> const superjson = new SuperJSON({ dedupe: true });
>
> const superjsonDedupeSerializer: ICacheSerializer = {
>   getIdentifier: () => "superjson-dedupe",
>   serialize: (data) => superjson.stringify(data),
>   deserialize: (serialized) => superjson.parse(serialized),
>   toString: () => "superjson-dedupe",
> };
> ```

### CborxSerializer

`CborxSerializer` is a binary serializer based on [cbor-x](https://github.com/kriszyp/cbor-x) (`npm install cbor-x`). It's the fastest and smallest with extended types: Date, BigInt, Map, Set, undefined, NaN, typed arrays, shared and cyclic references are supported.

```typescript
import { CacheCompress } from "@httpx/xcache";
import { CborxSerializer } from "@httpx/xcache/cbor-x";

const compressor = new CacheCompress({
  serializer: new CborxSerializer(),
  algorithm: "gzip",
});
```

By default it uses cbor-x record extensions (`useRecords: true`, object keys are stored once, only readable by cbor-x) and `structuredClone: true` (shared and cyclic references). Other [cbor-x options](https://github.com/kriszyp/cbor-x#options) can be passed to the constructor, ie: `new CborxSerializer({ structuredClone: false })` for a faster serialize when the data has no shared references.

> [!NOTE]
> Binary serializers (`ICacheBinarySerializer`) are only supported by `CacheCompress`, not as the `createHonoXCache` response serializer. A `CborxSerializer` compressor can still be used with [an existing XMemCache instance](#with-an-existing-xmemcache-instance): the entries are decompressed and serialized for the responses. JSON detection doesn't apply to binary serializers.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

Mean times on an Apple M5 Pro, with superjson 2.2.7, devalue 6.0.4 and cbor-x 1.6.9:

|                                       | Node 26.15.1 | Bun 1.5.0 |
| ------------------------------------- | -----------: | --------: |
| Cache hit, no compression             |      0.25 µs |   0.20 µs |
| Cache hit, 974 kB json + deflate      |       2.3 ms |    1.2 ms |
| Cache hit, 974 kB superjson + deflate |       2.1 ms |    1.2 ms |
| Cache hit, 1.19 MB devalue + deflate  |       4.8 ms |    2.2 ms |
| Generate a cache key                  |       1.1 µs |   0.55 µs |

### Node 26.15.1

```
 RUN  v5.1.2 /home/user/github/httpx/packages/xcache

 ✓ |bench| bench/serializer.bench.ts (4 tests) 15004ms
   ✓ Serializer benchmarks with native types (2)
     ✓ serialize native types 4237ms
       name                                             hz     min      max     mean      p75      p99     p995     p999     rme  samples
       json.serialize(974 kB) - native types        677.86  1.3187   2.3110   1.4838   1.5344   1.8357   1.8880   2.2002  ±0.68%      540   fastest
       cbor-x.serialize(510 kB) - native types      489.30  1.8249   4.5596   2.0835   2.0971   3.8397   4.0621   4.4412  ±1.75%      384
       superjson.serialize(974 kB) - native types   297.84  3.0828   4.4882   3.3711   3.4566   4.1015   4.1079   4.3982  ±0.85%      238
       devalue.serialize(1.19 MB) - native types   98.7848  8.1910  22.3926  10.4029  11.2941  17.4733  19.9330  21.9007  ±4.45%       77   slowest
     ✓ deserialize native types 4218ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       json.deserialize(974 kB) - native types       876.49  1.0345  1.6975  1.1472  1.1504  1.5637  1.6336  1.6925  ±0.62%      698   fastest
       superjson.deserialize(974 kB) - native types  872.97  1.0394  1.5323  1.1494  1.1576  1.4647  1.4759  1.5147  ±0.46%      697
       cbor-x.deserialize(510 kB) - native types     638.25  1.4380  1.8996  1.5687  1.5875  1.7493  1.7631  1.8362  ±0.31%      510
       devalue.deserialize(1.19 MB) - native types   331.53  2.7618  7.2070  3.0403  3.0155  3.9494  4.4253  6.5315  ±1.38%      264   slowest
   ✓ Serializer benchmarks with extended types (2)
     ✓ serialize extended types 3292ms
       name                                                hz      min      max     mean      p75      p99     p995     p999     rme  samples
       cbor-x.serialize(829 kB) - extended types       302.54   2.9694  11.1069   3.3691   3.3629   5.8163   7.0732  10.2060  ±2.59%      238   fastest
       devalue.serialize(2.47 MB) - extended types    45.8462  18.9969  38.4718  22.1916  22.3427  37.0038  37.7378  38.3250  ±5.46%       37
       superjson.serialize(3.62 MB) - extended types  31.0897  29.2516  44.8860  32.4330  32.7778  43.6580  44.2720  44.7632  ±4.26%       25   slowest
     ✓ deserialize extended types 3255ms
       name                                                  hz      min      max     mean      p75      p99     p995     p999     rme  samples
       cbor-x.deserialize(829 kB) - extended types       465.80   1.9757   2.6495   2.1538   2.1574   2.5391   2.5854   2.6331  ±0.61%      372   fastest
       devalue.deserialize(2.47 MB) - extended types     137.21   6.7270   8.6214   7.3275   7.7121   8.5711   8.5971   8.6165  ±1.44%      110
       superjson.deserialize(3.62 MB) - extended types  35.3097  25.4075  40.8449  28.5240  29.1297  38.0102  39.4276  40.5614  ±3.67%       29   slowest
 ✓ |bench| bench/x-mem-cache.bench.ts (1 test) 12172ms
   ✓ XMemCache benchmarks with 974 kB (1)
     ✓ XMemCache vs original function 12171ms
       name                                       hz     min      max    mean     p75     p99     p995     p999     rme  samples
       with cache (just lru)           13,294,652.99  0.0000   0.4443  0.0001  0.0001  0.0002   0.0003   0.0006  ±0.44%  9035574   fastest
       with cache                       3,924,526.27  0.0002   0.2429  0.0003  0.0003  0.0004   0.0005   0.0009  ±0.29%  2991023
       cache with superjson + deflate         487.20  1.7318   4.9577  2.1260  2.1255  4.4281   4.8243   4.9109  ±2.47%      377
       cache with json + deflate              442.02  1.8507   7.9439  2.3311  2.3960  4.3206   4.9984   6.9969  ±2.43%      344
       cache with devalue + deflate           215.88  4.0541  12.3064  4.7773  4.6992  9.5186  12.2788  12.3009  ±3.54%      168
       original function                      2.4928  400.53   401.45  401.16  401.32  401.44   401.45   401.45  ±0.05%       10   slowest
 ✓ |bench| bench/superjson-dedupe.bench.ts (2 tests) 4248ms
   ✓ Superjson with/without dedupe compressed in gzip (2)
     ✓ compress (serialize + gzip) 2122ms
       name                                               hz      min      max     mean      p75      p99     p995     p999     rme  samples
       superjson-dedupe.compress(754 kB -> 82.9 kB)   153.51   5.9194   9.1801   6.5388   6.7435   8.0314   8.5476   9.0536  ±1.17%      123   fastest
       superjson.compress(2.82 MB -> 121 kB)         47.4750  19.3801  27.9143  21.1560  21.5662  26.9411  27.4277  27.8169  ±2.39%       38
     ✓ decompress (gunzip + deserialize) 2125ms
       name                                                 hz      min      max     mean      p75      p99     p995     p999     rme  samples
       superjson-dedupe.decompress(754 kB -> 82.9 kB)   314.76   2.8356   6.8278   3.2073   3.2765   4.8136   5.3293   6.4949  ±1.48%      250   fastest
       superjson.decompress(2.82 MB -> 121 kB)         66.2808  12.8925  20.0894  15.3065  16.1290  19.8501  19.9698  20.0655  ±3.53%       53
 ✓ |bench| bench/cache-key.bench.ts (1 test) 1144ms
   ✓ genCacheKey benches (1)
     ✓ genCacheKeyString 1143ms
       name                       hz     min     max    mean     p75     p99    p995    p999     rme  samples
       original function  890,374.06  0.0010  0.1822  0.0011  0.0011  0.0015  0.0016  0.0064  ±0.15%   700696
```

### Bun 1.5.0

```
 RUN  v5.1.2 /home/user/github/httpx/packages/xcache

 ✓ |bench| bench/serializer.bench.ts (4 tests) 14881ms
   ✓ Serializer benchmarks with native types (2)
     ✓ serialize native types 4225ms
       name                                              hz     min      max    mean     p75      p99     p995     p999     rme  samples
       json.serialize(974 kB) - native types       4,089.05  0.2165   1.1692  0.2505  0.2455   0.6931   0.7367   0.8855  ±0.86%     3194   fastest
       cbor-x.serialize(510 kB) - native types       900.32  0.9666   2.2032  1.1179  1.1410   1.4451   1.9467   2.1559  ±0.69%      716
       superjson.serialize(974 kB) - native types    392.83  2.3015   6.5897  2.5750  2.5988   3.6302   4.6193   6.1583  ±1.56%      311
       devalue.serialize(1.19 MB) - native types     221.35  3.6480  12.6536  4.7478  4.7153  11.4426  12.5342  12.6297  ±4.74%      169   slowest
     ✓ deserialize native types 4235ms
       name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       superjson.deserialize(974 kB) - native types  1,252.81  0.7212  1.7774  0.8014  0.8125  0.9489  1.0114  1.6142  ±0.49%      999   fastest
       json.deserialize(974 kB) - native types       1,247.75  0.7073  1.7482  0.8047  0.8170  0.9591  1.0375  1.7014  ±0.50%      995
       cbor-x.deserialize(510 kB) - native types       901.80  1.0158  2.1152  1.1126  1.1293  1.2897  1.5326  1.9412  ±0.49%      720
       devalue.deserialize(1.19 MB) - native types     645.15  1.3874  2.7578  1.5586  1.5852  2.3446  2.5754  2.7054  ±0.76%      514   slowest
   ✓ Serializer benchmarks with extended types (2)
     ✓ serialize extended types 3197ms
       name                                                hz      min      max     mean      p75      p99     p995     p999     rme  samples
       cbor-x.serialize(829 kB) - extended types       444.05   2.0119   4.9373   2.2751   2.3316   3.5201   3.6785   4.4987  ±1.27%      352   fastest
       devalue.serialize(2.47 MB) - extended types     122.90   6.6565  17.3659   8.5169   8.7153  16.1159  16.7409  17.2409  ±5.34%       94
       superjson.serialize(3.62 MB) - extended types  73.1368  11.9169  20.4102  13.8569  14.1197  20.4043  20.4073  20.4097  ±3.41%       58   slowest
     ✓ deserialize extended types 3222ms
       name                                                  hz      min      max     mean      p75      p99     p995     p999     rme  samples
       cbor-x.deserialize(829 kB) - extended types       627.84   1.4155   2.7248   1.6043   1.6345   2.4123   2.5456   2.6881  ±0.85%      499   fastest
       devalue.deserialize(2.47 MB) - extended types     198.38   4.6423   6.7863   5.0621   5.1452   6.5408   6.6917   6.7674  ±1.09%      159
       superjson.deserialize(3.62 MB) - extended types  73.5668  12.5850  16.0317  13.6412  14.1183  15.9261  15.9789  16.0211  ±1.61%       59   slowest
 ✓ |bench| bench/x-mem-cache.bench.ts (1 test) 12171ms
   ✓ XMemCache benchmarks with 974 kB (1)
     ✓ XMemCache vs original function 12170ms
       name                                       hz     min     max    mean     p75     p99    p995    p999     rme   samples
       with cache (just lru)           18,269,238.32  0.0000  0.6650  0.0001  0.0001  0.0002  0.0002  0.0003  ±0.32%  12443565   fastest
       with cache                       4,959,020.29  0.0001  0.7449  0.0002  0.0002  0.0010  0.0013  0.0046  ±0.63%   3432061
       cache with superjson + deflate         857.06  0.9377  4.5475  1.1942  1.2061  2.3042  2.4898  3.3708  ±1.59%       670
       cache with json + deflate              855.31  0.9457  7.1956  1.2130  1.1957  2.4531  3.0570  4.7880  ±2.31%       660
       cache with devalue + deflate           466.32  1.8040  5.7526  2.2025  2.2277  4.2966  5.1947  5.6128  ±2.14%       364
       original function                      2.4913  400.15  402.80  401.39  401.88  402.79  402.80  402.80  ±0.15%        10   slowest
 ✓ |bench| bench/superjson-dedupe.bench.ts (2 tests) 4225ms
   ✓ Superjson with/without dedupe compressed in gzip (2)
     ✓ compress (serialize + gzip) 2111ms
       name                                              hz     min      max    mean     p75      p99     p995     p999     rme  samples
       superjson-dedupe.compress(754 kB -> 54.9 kB)  225.27  4.1147   8.2296  4.4565  4.5521   5.0409   5.4511   7.6739  ±1.12%      180   fastest
       superjson.compress(2.82 MB -> 89.7 kB)        108.69  8.4756  11.3482  9.2291  9.4722  11.0425  11.1953  11.3176  ±1.23%       87
     ✓ decompress (gunzip + deserialize) 2112ms
       name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       superjson-dedupe.decompress(754 kB -> 54.9 kB)  507.08  1.7218  4.0868  1.9987  2.0344  3.1548  3.2776  3.8646  ±1.34%      401   fastest
       superjson.decompress(2.82 MB -> 89.7 kB)        144.49  6.2898  8.7000  6.9564  7.1476  8.5383  8.6219  8.6844  ±1.37%      116
 ✓ |bench| bench/cache-key.bench.ts (1 test) 1204ms
   ✓ genCacheKey benches (1)
     ✓ genCacheKeyString 1203ms
       name                         hz     min     max    mean     p75     p99    p995    p999     rme  samples
       original function  1,816,919.15  0.0004  0.5949  0.0006  0.0005  0.0023  0.0040  0.0047  ±0.29%  1346863
```

> See [benchmark file](https://github.com/belgattitude/httpx/blob/main/packages/xcache/bench) for details.

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/xcache/.size-limit.ts)

| Scenario (esm)                                         | Size (compressed) |
| ------------------------------------------------------ | ----------------: |
| `import { XMemCache } from '@httpx/xcache`             |          ~ 4.93kB |
| `import { createHonoXCache } from '@httpx/xcache/hono` |          ~ 8.42kB |

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | Node 22.15+. CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 91%](https://browserslist.dev/?q=PiAwLjE1JSwgbGFzdCAyIHZlcnNpb25zLCBmaXJlZm94ID4gMTIxLCBub3QgZGVhZCwgbm90IGlvcyA8IDE2LjQsIG5vdCBjaHJvbWUgPCAxMTE%3D) on 12/2026. [> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111](https://github.com/belgattitude/httpx/blob/main/packages/xcache/.browserslistrc) |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2023 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

> For _older_ browsers: most frontend frameworks can transpile the library (ie: [nextjs](https://nextjs.org/docs/app/api-reference/next-config-js/transpilePackages)...)

## Contributors

Contributions are welcome. Have a look to the [CONTRIBUTING](https://github.com/belgattitude/httpx/blob/main/CONTRIBUTING.md) document.

## Sponsors

If my OSS work brightens your day, let's take it to new heights together! [Sponsor](<[sponsorship](https://github.com/sponsors/belgattitude)>), [coffee](<(https://ko-fi.com/belgattitude)>), or star – any gesture of support fuels my passion to improve. Thanks for being awesome! 🙏❤️

### Special thanks to

<table>
  <tr>
    <td>
      <a href="https://www.jetbrains.com/?ref=belgattitude" target="_blank">
         <img width="65" src="https://asset.brandfetch.io/idarKiKkI-/id53SttZhi.jpeg" alt="Jetbrains logo" />
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://www.jetbrains.com/?ref=belgattitude" target="_blank">JetBrains</a>
    </td>
   </tr>
</table>

## License

MIT © [Sébastien Vanvelthem](https://github.com/belgattitude) and contributors.
