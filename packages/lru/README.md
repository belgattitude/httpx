# @httpx/lru

[![npm](https://img.shields.io/npm/v/@httpx/lru?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/lru) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/lru/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-lru-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Flru) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/lru/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E91%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/lru?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/lru) [![license](https://img.shields.io/npm/l/@httpx/lru?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

LRU cache optimized for performance and low memory usage. 2x to 5x faster on `get()` than [quick-lru](https://github.com/sindresorhus/quick-lru) without [memory overhead](https://github.com/sindresorhus/quick-lru?tab=readme-ov-file#trade-offs) and 5x to 9x smaller than [lru-cache](https://github.com/isaacs/node-lru-cache). `LruCache` is about 600 B, `TimeLruCache` 1.2 KB.

## Install

```bash
$ npm install @httpx/lru
$ yarn add @httpx/lru
$ pnpm add @httpx/lru
```

## Features

- 🖖&nbsp; Provides [LruCache](#lrucache) and [TimeLruCache](#timelrucache).
- 🚀&nbsp; [Fast](#benchmarks) `cache.get()` in O(1) thx to [doubly linked list](https://en.wikipedia.org/wiki/Doubly_linked_list).
- 🦆&nbsp; Expose `getOrSet()` method to simplify cache usage patterns.
- ✨&nbsp; Provides convenience [helpers](#helpers) to preserve single instance across your app.
- 📐&nbsp; Lightweight (starts at [~600B](#bundle-size))
- 🛡️&nbsp; Tested on [node 22-26, browser, bun, cloudflare, deno and runtime/edge](#compatibility).
- 🗝️&nbsp; Available in ESM.

## Documentation

## TimeLruCache

TimeLruCache allows to work with expiry time (TTL). Time-to-live are expressed in milliseconds. The API is similar to LruCache.

| Method | Description |
| --- | --- |
| `set(key, value, ttl?): boolean` | Add a new entry and return true if entry was overwritten |
| `get(key): TValue \| undefined` | Retrieve an entry if exists and hasn't expired. |
| `has(key): boolean` | Check if an entry exist and hasn't expired |
| `delete(key): boolean` | Remove an entry, returns bool indicating if the entry was existing |
| `getOrSet(key, valueOrFn, options?): TValue` | Return the entry if exists otherwise save a new entry (value or callback) |
| `clear(): number` | Clear the cache and return the actual number of deleted entries |

### TimeLruCache maxTTL

The optional `maxTTL` param caps the `defaultTTL` and any `ttl` given to `set()` or `getOrSet()` (shorter ones are kept). Ie: keep the cache running but very short lived in development.

```typescript
import { TimeLruCache } from "@httpx/lru";

const lru = new TimeLruCache({
  maxSize: 1000,
  defaultTTL: 60_000,
  maxTTL: process.env.NODE_ENV === "development" ? 50 : undefined,
});

lru.set("key1", "value1", 600_000); // 👈 expires after 50ms in development
lru.params; // 👈 { maxSize: 1000, defaultTTL: 60000, maxTTL: 50, clockCacheMs: 1 }
```

### TimeLruCache clockCacheMs

The time is read once and reused for `clockCacheMs` milliseconds (`1` by default, `10` at most), as reading the clock costs more than the rest of a `get()`. An expired entry can be returned about that much too long, or longer while the event loop is blocked. Set it to `false` to read the clock on every access:

```typescript
import { TimeLruCache } from "@httpx/lru";

const lru = new TimeLruCache({
  maxSize: 1000,
  defaultTTL: 60_000,
  clockCacheMs: false, // an expired entry is never returned
});
```

`set()` always reads the clock. The option has no effect on Cloudflare Workers, where the clock is read on every access.

### TimeLruCache.getOrSet()

Get an item from the cache, if the item doesn't exist or has expired it will create a new entry with the provided value or function and returns it.

In case of a new entry (key either doesn't exist or has expired):

- the provided value or the result of the function will be used as value.
- it will be marked as most recently used.
- an eviction will be triggered if the maximum capacity is reached

In case the item exists and hasn't expired:

- the existing value will be returned.
- it will be marked as most recently used.
- the provider function is ignored and won't be executed

```typescript
const lru = new TimeLruCache({ maxSize: 2, defaultTTL: 30_000 });

// The key exists and hasn't expired
lru.set("key1", "value1");
lru.getOrSet("key1", () => "value2"); // 👈 returns 'value1' (entry exists)

// The key doesn't exist, a new entry will be created from the function return value
lru.getOrSet("key2", () => "value2", {
  ttl: 2_000,
  forceRevalidate: false, // default
}); // 👈 returns 'value2'
lru.has("key2"); // 👈 true (it was added)
lru.get("key1"); // 👈 'value1'

// Will trigger an eviction as maxSize capacity (2) is reached.
lru.getOrSet("key3", () => "value3"); // 👈 returns 'value3'

lru.get("key1"); // 👈 undefined (first entry was evicted)
```

### TimeLruCache.has()

Checks whether an entry exist and hasn't expired. If the entry exists but has expired, it will be removed automatically and trigger the `onEviction` callback if present.

```typescript
import { TimeLruCache } from "@httpx/lru";

const oneSecondInMillis = 1000;

// 👉 As an alternative to constructor, consider using the helper
//    `getOrCreateTimeLruCache` to ensure only one instance is created

const lru = new TimeLruCache({
  maxSize: 1,
  defaultTTL: oneSecondInMillis,
  onEviction: () => {
    console.log("evicted");
  },
});

lru.set("key0", "value0", 2 * oneSecondInMillis);

// 👇 Will evict key0 as maxSize is 1
lru.set("key1", "value1", 2 * oneSecondInMillis);

lru.has("key0"); // 👈 false (item does not exists)
lru.has("key1"); // 👈 true  (item is present and is not expired)

const value = lru.get("key1"); // 👈 'value1' (item is present and is not expired)

// 🕛 wait 3 seconds, time for the item to expire

lru.has("key1"); // 👈 false (item is present but expired - 👋 onEviction will be called)
```

### TimeLruCache.expiresAt()

Returns the expiry time of an entry (epoch milliseconds), or `undefined` if the entry doesn't exist. It's also returned for expired entries that are still present (ie: to know when an entry expired). It doesn't mark the entry as recently used and doesn't evict expired entries. It's computed from the current system time, as the ttl relies on a monotonic clock (`performance.now()`): it can differ by a millisecond between calls.

```typescript
import { TimeLruCache } from "@httpx/lru";

const lru = new TimeLruCache({ maxSize: 10, defaultTTL: 1000 });

lru.set("key1", "value1", 500);

lru.expiresAt("key1"); // 👈 Date.now() + 500
lru.expiresAt("unknown"); // 👈 undefined (item does not exist)

// 🕛 wait 1 second, time for the item to expire

lru.expiresAt("key1"); // 👈 still the expiry time (item is present but expired)
```

## LruCache

LruCache provides a base LRU implementation. It is a simple cache with a fixed capacity. When the cache is full, the least recently used item is removed. Under the hood it uses a doubly linked list implementation to allow `get()` in O(1). If you're looking for a cache with expiry time (TTL) consider using [TimeLruCache](#timelrucache) instead.

### API

| Method | Description |
| --- | --- |
| `set(key, value): boolean` | Add a new entry and return true if entry was overwritten |
| `get(key): TValue \| undefined` | Retrieve a cache entry by key |
| `has(key): boolean` | Check if an entry exist |
| `delete(key): boolean` | Remove an entry, returns bool indicating if the entry was existing |
| `getOrSet(key, valueOrFn): TValue` | Return the entry if exists otherwise save a new entry |
| `clear(): number` | Clear the cache and return the actual number of deleted entries |

### Usage

```typescript
// bundle size: ~580B
import { LruCache } from "@httpx/lru";

// 👉 As an alternative to constructor, consider using the helper
//    `getOrCreateLruCache` to ensure only one instance is created
const lru = new LruCache({ maxSize: 1000 });

lru.set("🦆", ["cool", "stuff"]);

if (lru.has("🦆")) {
  console.log(lru.get("🦆"));
  // ['cool', 'stuff']
}

lru.delete("🦆");
lru.clear();
```

## Helpers

As an alternative to using the constructors directly, the package provides helpers to ensure only one instance of `LruCache` or `TimeLruCache` is created for a given name. This is particularly useful for hybrid application such as NextJs that might loose their references due to their specific module loading strategy. Under the hood instances are preserved on `globalThis`.

### getOrCreateLruCache

```typescript
import { getOrCreateLruCache } from "@httpx/lru";

const ttlLru = getOrCreateLruCache("main-cache", { maxSize: 500 });
```

### getOrCreateTimeLruCache

```typescript
import { getOrCreateTimeLruCache } from "@httpx/lru";

const ttlLru = getOrCreateTimeLruCache("main-cache", {
  maxSize: 500,
  defaultTTL: 60000,
});
```

## API

### Iterable

```typescript
import { LruCache } from "@httpx/lru";

const lru = new LruCache({ maxSize: 2 });

// 👇 Fill the cache with 3 entries
lru.set("key1", "value1");
lru.set("key2", "value2");
lru.set("key3", "value3"); // 👈 Will evict key1 as maxSize is 2

lru.get("key2"); // 👈 Trigger a get to move key2 to the head

const results = [];

// 🖖 Iterate over the cache entries
for (const [key, value] of lru) {
  results.push([key, value]);
}

expect(results).toStrictEqual([
  ["key3", "value3"], // 👈  Least recently used first
  ["key2", "value2"], // 👈  Most recently used last
]);
```

### Callbacks

#### onEviction callback

Can be useful to clean up resources or trigger side effects. The onEviction callback is called when an entry is evicted, not by `delete()` and `clear()`.

The entry is already removed when it's called, so the callback can use the cache, to add the entry again for example. If it throws, the error goes to the caller, and the cache stays valid.

```typescript
const fn = vi.fn();

const lru = new LruCache({
  maxSize: 2,
  onEviction: (key, value) => {
    fn(key, value);
  },
});
lru.set("key1", "value1");
lru.set("key2", "value2");
lru.set("key3", "value3"); // 👈 Will evict key1 due to capacity
expect(fn).toHaveBeenCalledExactlyOnceWith("key1", "value1");
```

## How does it compare

All of them are in-memory caches evicting the least recently used entries. They differ in how they store entries and how they handle time.

### How they work

**@httpx/lru** (`LruCache`, `TimeLruCache`): a `Map` for the lookup and a recency list to find the entry to evict. A `get()` moves the entry to the head of the list, the tail is evicted. `TimeLruCache` keeps the recency links and expiry times in typed arrays (indexes instead of node objects), which keeps the memory per entry low.

```text
Map: key ──▶ entry
head (most recent) ⇄ ⇄ ⇄ ⇄ tail (least recent)
get(k)   → move k to the head
set(new) → add at the head, evict the tail when full
```

**lru-cache**: a `Map` from key to an index, then parallel arrays (values, keys, typed arrays for next/prev links and for ttl start times) allocated for `max` entries. It is the most complete (size based limits, stale reads, async `fetch`, status tracking...) and the largest.

```text
Map: key ──▶ index      values[]  keys[]  next[]  prev[]  starts[]  ttls[]
                            │       │       │       │        │         │
                            └───────┴───────┴───────┴────────┴─────────┘  one slot per entry
```

**quick-lru**: two `Map` generations. New entries go to the current one. When it holds `maxSize` entries, it becomes the "old" generation and a new one starts, the previous old generation is dropped. A hit in the old generation promotes the entry to the current one. There is no list to maintain, but up to `2 × maxSize` entries can be alive and eviction is only approximately LRU.

```text
cache    { newest entries ... }          ← filled first, up to maxSize
oldCache { previous generation ... }     ← hit here = promote to cache, dropped on rollover
```

|  | @httpx/lru | lru-cache | quick-lru |
| --- | --- | --- | --- |
| Eviction | exact LRU | exact LRU | approximate (two generations) |
| Entries held | `maxSize` | `max` | up to `2 × maxSize` |
| TTL | `TimeLruCache` (`defaultTTL`, `maxTTL`, per item) | `ttl` option, per item | `maxAge` option, per item |
| Clock | `performance.now()`, cached for `clockCacheMs` (1 ms) | `performance.now()`, cached for `ttlResolution` (1 ms) | `Date.now()` per item with an expiry |
| Restart the ttl on read | no, [on purpose](#why-there-is-no-updateageonget) | `updateAgeOnGet` option | no |
| Size (gzip) | ~0.7 KB, 1.3 KB for `TimeLruCache` | [~6.5 KB](#comparison-with-other-libraries) | [~1.3 KB](#comparison-with-other-libraries) |
| Extras | `getOrSet`, `touchOnHas`, helpers | size limits, stale reads, async `fetch`, status... | `onEviction`, `peek`, `resize` |

### About the TTL accuracy

Reading the clock is not free: `performance.now()` costs about 20 ns here, more than the rest of a `get()`. Both `TimeLruCache` and `lru-cache` avoid most of that cost by reading it once and reusing the value until a 1 ms timer clears it (`clockCacheMs` here, `ttlResolution` in `lru-cache`). It leaves a small gap:

- an entry can still be served for up to about that time (1 ms by default) after its ttl has elapsed;
- the cached time is only refreshed when the event loop gets to run the timer, so inside a long synchronous burst (a tight loop, a micro benchmark) or chained promises, the clock can stay frozen and entries do not expire during it;
- it relies on timers (`setTimeout`, unref'd when the platform supports it).

For caches with ttls of seconds or minutes this is irrelevant. When strict expiry matters, set `clockCacheMs: false` in `TimeLruCache` (`ttlResolution: 0` in `lru-cache`): the clock is read on every access and an expired entry is never returned. `TimeLruCache` always does it on Cloudflare Workers, where a timer is lost at the end of the request.

### Which clock is used

JavaScript has two clocks, and `TimeLruCache` uses `performance.now()` to check the expiry:

|  | `Date.now()` | `performance.now()` |
| --- | --- | --- |
| Returns | milliseconds since 1970 | milliseconds since the process or the page started |
| Precision | whole milliseconds | fractions of a millisecond |
| When the system clock is adjusted | jumps forward or backward | not affected |
| Can be stored, or compared with another process | yes | no |
| Cost of a read | about 20 ns here | about 20 ns here |

`performance.now()` is **monotonic**: it only moves forward, at a steady pace. `Date.now()` follows the clock of the system, which can be corrected at any time by the network time (NTP) or by hand. A ttl is a duration, so a correction makes it wrong:

| With a ttl of 60 s, 10 s after `set()` | `Date.now()` | `performance.now()` |
| --- | --- | --- |
| the clock is moved 2 minutes forward | expires now, 50 s too early | expires in 50 s |
| the clock is moved 2 minutes backward | expires in 170 s, 2 minutes too late | expires in 50 s |

Both cost the same to read: the choice is about correctness, not speed. Two consequences:

- `expiresAt()` still returns a date (epoch milliseconds), to be stored or sent in a header. It's converted from the monotonic clock when you call it.
- On some platforms, i.e. Linux, the monotonic clock stops while the system is suspended: the time asleep doesn't count in the ttl.

### Why there is no updateAgeOnGet

`lru-cache` has an `updateAgeOnGet` option (off by default) that restarts the ttl every time an entry is read. The entry expires after a time **without use**, rather than a time after it was written.

`TimeLruCache` doesn't have it on purpose. A ttl is mostly there to limit how old a value can be, and this option removes that limit: an entry read more often than its ttl never expires. The most used entries become the ones that are never refreshed, be it an API response, a database row, a feature flag or a revoked permission. It isn't needed to keep the popular entries either, as the LRU order already does it.

When an idle time is what you want, call `set()` again after a `get()`. The intent is visible, and limited to the cache that needs it.

#### Sessions

Expire after 30 minutes without use, but never live more than 12 hours:

```typescript
import { TimeLruCache } from "@httpx/lru";

type Session = { userId: string; createdAt: number };

const IDLE_TTL = 30 * 60_000; // 30 minutes without use
const MAX_AGE = 12 * 3_600_000; // 12 hours at most

const sessions = new TimeLruCache<Session>({
  maxSize: 10_000,
  defaultTTL: IDLE_TTL,
});

const getSession = (id: string): Session | undefined => {
  const session = sessions.get(id);
  if (session === undefined) {
    return undefined;
  }
  const remaining = session.createdAt + MAX_AGE - Date.now();
  if (remaining <= 0) {
    sessions.delete(id);
    return undefined;
  }
  sessions.set(id, session, Math.min(IDLE_TTL, remaining)); // restart the ttl
  return session;
};
```

#### Clients or connections per tenant

Close the ones that aren't used anymore. Expired entries are only removed when they are accessed, so a timer has to look for them:

```typescript
import { TimeLruCache } from "@httpx/lru";

const clients = new TimeLruCache<Client>({
  maxSize: 100,
  defaultTTL: 5 * 60_000, // 5 minutes without use
  onEviction: (_tenantId, client) => {
    void client.close();
  },
});

const getClient = (tenantId: string): Client => {
  const client = clients.get(tenantId) ?? createClient(tenantId);
  clients.set(tenantId, client); // restart the ttl
  return client;
};

// has() removes the expired entries and calls onEviction
setInterval(() => {
  for (const [tenantId] of clients) {
    clients.has(tenantId);
  }
}, 60_000);
```

`onEviction` is also called when the cache is full: choose a `maxSize` above the number of clients used at the same time, or one still in use can be closed. It isn't called by `delete()` and `clear()`.

#### Results that never change

Compiled templates or parsed schemas can't be out of date, so they don't need a ttl. Use `LruCache`, the least used ones are evicted when it's full:

```typescript
import { LruCache } from "@httpx/lru";

type Template = (data: Record<string, string>) => string;

const templates = new LruCache<Template>({ maxSize: 500 });

const getTemplate = (source: string): Template =>
  templates.getOrSet(source, () => compile(source));
```

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

### Node 26.15

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/lru

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 3771ms
   ✓ LruCache.set() 1000 items / maxSize: 500 (1)
     ✓ LruCache.set() 1000 items / maxSize: 500 3770ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()             32,018.07  0.0287  0.2035  0.0317  0.0316  0.0438  0.0571  0.1378  ±0.33%    15782   fastest
       lru-cache@11.6.6.set()            19,340.82  0.0461  1.1649  0.0523  0.0528  0.0681  0.0748  0.0886  ±0.78%     9553
       lru-cache@11.6.6.set(/with ttl/)  19,213.17  0.0457  1.3600  0.0527  0.0534  0.0691  0.0771  0.2124  ±0.73%     9487
       @httpx/time-lru.set()             18,703.19  0.0478  1.3350  0.0542  0.0547  0.0696  0.0772  0.0864  ±0.84%     9234
       @httpx/lru.set()                  22,021.96  0.0377  3.1103  0.0580  0.0459  0.0932  1.5802  2.4955  ±5.96%     8620   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3043ms
   ✓ LruCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.get() - 1000 items / maxSize: 1000 3042ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/time-lru.get()   127,906.62  0.0064  0.0484  0.0079  0.0080  0.0100  0.0103  0.0192  ±0.08%    63599   fastest
       lru-cache@11.6.6.get()  127,689.65  0.0069  0.0859  0.0079  0.0080  0.0100  0.0118  0.0213  ±0.10%    63453
       @httpx/lru.get()        112,449.02  0.0082  0.0796  0.0089  0.0091  0.0116  0.0144  0.0238  ±0.10%    55876
       quick-lru@8.0.0.get()    23,911.96  0.0384  0.1911  0.0422  0.0426  0.0567  0.0703  0.1408  ±0.27%    11843   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2301ms
   ✓ LruCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.peek() - 1000 items / maxSize: 1000 2300ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.peek()        325,164.68  0.0027  0.0280  0.0031  0.0032  0.0040  0.0041  0.0113  ±0.08%   161299   fastest
       lru-cache@11.6.6.peek()  158,508.31  0.0058  0.0468  0.0063  0.0064  0.0079  0.0083  0.0203  ±0.10%    78752
       quick-lru@8.0.0.peek()    39,851.51  0.0230  0.1448  0.0252  0.0253  0.0338  0.0363  0.0496  ±0.15%    19812   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2277ms
   ✓ LruCache.set() 1000 items / maxSize: 1000 (1)
     ✓ LruCache.set() 1000 items / maxSize: 1000 2277ms
       name                           hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()   99,106.75  0.0090  0.1493  0.0103  0.0104  0.0136  0.0191  0.0758  ±0.31%    48527   fastest
       @httpx/lru.set()        92,778.38  0.0100  0.1547  0.0109  0.0110  0.0147  0.0197  0.0296  ±0.13%    46025
       lru-cache@11.6.6.set()  36,239.95  0.0250  0.1100  0.0277  0.0283  0.0358  0.0384  0.0487  ±0.11%    18043   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2269ms
   ✓ LruCache iterator - 1000 items (1)
     ✓ LruCache iterator - 1000 items 2268ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru - forEach        63,241.48  0.0141  0.1083  0.0160  0.0162  0.0202  0.0356  0.0707  ±0.24%    31174   fastest
       lru-cache@11.6.6 - forEach  23,880.05  0.0374  0.1544  0.0422  0.0428  0.0606  0.0904  0.1077  ±0.23%    11844
       quick-lru@8.0.0 - forEach   20,973.47  0.0431  0.1613  0.0481  0.0487  0.0678  0.1008  0.1278  ±0.25%    10395   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/lru

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 3772ms
   ✓ LruCache.set() 1000 items / maxSize: 500 (1)
     ✓ LruCache.set() 1000 items / maxSize: 500 3771ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()             39,616.03  0.0232  2.4790  0.0263  0.0260  0.0351  0.0391  0.1652  ±1.69%    19005   fastest
       @httpx/lru.set()                  35,948.52  0.0219  2.9459  0.0332  0.0271  0.1158  0.1443  0.7353  ±2.89%    15082
       lru-cache@11.6.6.set()            22,616.93  0.0384  2.3876  0.0458  0.0460  0.0612  0.0709  0.2221  ±1.67%    10922
       lru-cache@11.6.6.set(/with ttl/)  22,034.70  0.0400  2.4750  0.0471  0.0463  0.0622  0.0698  0.5782  ±1.81%    10614
       @httpx/time-lru.set()             21,741.29  0.0405  2.3174  0.0475  0.0472  0.0673  0.0760  0.4461  ±1.51%    10530   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3036ms
   ✓ LruCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.get() - 1000 items / maxSize: 1000 3035ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.get()        128,740.58  0.0071  0.0538  0.0078  0.0080  0.0100  0.0111  0.0200  ±0.09%    64002   fastest
       @httpx/time-lru.get()   126,409.66  0.0073  0.0335  0.0080  0.0081  0.0102  0.0113  0.0198  ±0.08%    62851
       lru-cache@11.6.6.get()   73,373.48  0.0125  0.0863  0.0137  0.0139  0.0202  0.0224  0.0343  ±0.12%    36440
       quick-lru@8.0.0.get()    31,941.34  0.0287  1.5972  0.0322  0.0319  0.0420  0.0471  0.0724  ±1.30%    15550   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2287ms
   ✓ LruCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.peek() - 1000 items / maxSize: 1000 2286ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.peek()        322,099.53  0.0026  0.0274  0.0031  0.0032  0.0040  0.0042  0.0110  ±0.08%   159685   fastest
       lru-cache@11.6.6.peek()   83,132.26  0.0108  0.6167  0.0123  0.0123  0.0166  0.0195  0.0341  ±0.80%    40623
       quick-lru@8.0.0.peek()    53,749.43  0.0177  0.1682  0.0187  0.0187  0.0254  0.0270  0.0359  ±0.12%    26725   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2278ms
   ✓ LruCache.set() 1000 items / maxSize: 1000 (1)
     ✓ LruCache.set() 1000 items / maxSize: 1000 2277ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.set()        130,452.06  0.0069  0.0420  0.0077  0.0078  0.0098  0.0105  0.0197  ±0.08%    64854   fastest
       quick-lru@8.0.0.set()    84,648.67  0.0105  0.9733  0.0123  0.0120  0.0180  0.0206  0.0399  ±1.34%    40513
       lru-cache@11.6.6.set()   36,824.36  0.0259  0.0717  0.0273  0.0277  0.0353  0.0382  0.0516  ±0.10%    18345   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2274ms
   ✓ LruCache iterator - 1000 items (1)
     ✓ LruCache iterator - 1000 items 2273ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru - forEach        114,352.41  0.0076  0.6480  0.0090  0.0090  0.0123  0.0150  0.0315  ±0.84%    55590   fastest
       lru-cache@11.6.6 - forEach   45,630.77  0.0198  0.6197  0.0223  0.0223  0.0294  0.0321  0.0507  ±0.69%    22431
       quick-lru@8.0.0 - forEach    34,426.38  0.0268  0.5775  0.0295  0.0294  0.0381  0.0411  0.0607  ±0.66%    16959   slowest
```

### Without a ttl

`lru-cache` always has a ttl in the benchmarks above, and `quick-lru` too except in the `set()` of 1000 items / maxSize 1000. Compare them with `@httpx/time-lru` when it's listed: `@httpx/lru` has no expiry to check. Without a ttl, a separate run gives:

| `get()`, no ttl | @httpx/lru | lru-cache 11.6.6 | quick-lru 8.0.0 |
| --------------- | ---------: | ---------------: | --------------: |
| Node 26.15      |    11.4 ns |           8.5 ns |         23.2 ns |
| Bun 1.5.0       |     8.9 ns |           9.1 ns |         24.0 ns |

> See [benchmark file](https://github.com/belgattitude/httpx/blob/main/packages/lru/bench) for details.

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/lru/.size-limit.ts)

| Scenario (esm)                                        | Size (brotli) |
| ----------------------------------------------------- | ------------: |
| `import { LruCache } from '@httpx/lru`                |        ~ 590B |
| `import { TimeLruCache } from '@httpx/lru`            |      ~ 1.18KB |
| `import { getOrCreateLruCache } from '@httpx/lru`     |        ~ 660B |
| `import { getOrCreateTimeLruCache } from '@httpx/lru` |      ~ 1.25KB |

## Upgrade

> Refer to the [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/lru/UPGRADE.md) for detailed information.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | Node 22.15+. CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 91%](https://browserslist.dev/?q=PiAwLjE1JSwgbGFzdCAyIHZlcnNpb25zLCBmaXJlZm94ID4gMTIxLCBub3QgZGVhZCwgbm90IGlvcyA8IDE2LjQsIG5vdCBjaHJvbWUgPCAxMTE%3D) on 12/2026. [> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111](https://github.com/belgattitude/httpx/blob/main/packages/lru/.browserslistrc) |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Deno | ✅ | Tested with latest lts |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2023 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

> For _older_ browsers: most frontend frameworks can transpile the library (ie: [nextjs](https://nextjs.org/docs/app/api-reference/next-config-js/transpilePackages)...)

## Comparison with other libraries

| Name | Import | Size | (gzip) | BundleJs |
| --- | --- | --: | --: | --- |
| @httpx/lru | `{ LruCache }` | 1.55 KB | 0.68 KB | [![size](https://deno.bundlejs.com/badge?q=@httpx/lru&treeshake=[{+LruCache+}])](https://bundlejs.com/?q=%40httpx%2Flru&treeshake=%5B%7B+LruCache+%7D%5D) |
| @httpx/lru | `{ TimeLruCache }` | 3.17 KB | 1.34 KB | [![size](https://deno.bundlejs.com/badge?q=@httpx/lru&treeshake=[{+TimeLruCache+}])](https://bundlejs.com/?q=%40httpx%2Flru&treeshake=%5B%7B+TimeLruCache+%7D%5D) |
| lru-cache | `{ LRUCache }` | 20.84 KB | 6.47 KB | [![size](https://deno.bundlejs.com/badge?q=lru-cache@11.6.6&treeshake=[{+LRUCache+}])](https://bundlejs.com/?q=lru-cache%4011.6.6&treeshake=%5B%7B+LRUCache+%7D%5D) |
| quick-lru | `{ default }` | 3.40 KB | 1.32 KB | [![size](https://deno.bundlejs.com/badge?q=quick-lru@8.0.0&treeshake=[{+default+}])](https://bundlejs.com/?q=quick-lru%408.0.0&treeshake=%5B%7B+default+%7D%5D) |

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
