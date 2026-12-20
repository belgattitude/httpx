# @httpx/lru

[![npm](https://img.shields.io/npm/v/@httpx/lru?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/lru) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/lru/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-lru-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Flru) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/lru/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E96%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/lru?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/lru) [![license](https://img.shields.io/npm/l/@httpx/lru?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

LRU cache optimized for performance and low memory usage. 2x-4x times faster on `get()` than [quick-lru](https://github.com/sindresorhus/quick-lru) without [memory overhead](https://github.com/sindresorhus/quick-lru?tab=readme-ov-file#trade-offs) and 6 times smaller than [lru-cache](https://github.com/isaacs/node-lru-cache). TimeLru is about 1 KB. Lru less than 600b.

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
lru.params; // 👈 { maxSize: 1000, defaultTTL: 60000, maxTTL: 50 }
```

### TimeLruCache clock

By default the expiry is checked against `Date.now()` on every access (about 20 ns). The optional `clock` param lets you provide your own time source (epoch milliseconds): a cheaper clock makes `get()` about twice as fast, or a controlled clock simplifies tests.

```typescript
import { TimeLruCache } from "@httpx/lru";

// 👉 Cached clock: refreshed at most once per millisecond (like lru-cache's ttlResolution)
let cachedNow = Date.now();
const refresh = () => {
  cachedNow = Date.now();
};
const timer = setInterval(refresh, 1);
timer.unref?.(); // don't keep node alive

const lru = new TimeLruCache({
  maxSize: 1000,
  defaultTTL: 60_000,
  clock: () => cachedNow,
});

// 👉 Controlled clock in tests
let now = 0;
const testLru = new TimeLruCache({
  maxSize: 10,
  defaultTTL: 100,
  clock: () => now,
});
testLru.set("key", "value");
now = 101;
testLru.get("key"); // undefined
```

> The clock must return epoch milliseconds and never go backward. With a cached clock, an entry can be served after its ttl until the refresh callback actually runs (including during synchronous work that blocks the event loop), so the refresh period is not an upper bound. See [how it compares](#how-does-it-compare).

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

### TimeLruCache.expiresIn()

> [!WARNING]
> Deprecated, use [`expiresAt()`](#timelrucacheexpiresat) instead (see [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/lru/UPGRADE.md)).

Returns the remaining time to live of an entry in milliseconds, or `undefined` if the entry doesn't exist or has expired. Like `peek()`, it doesn't mark the entry as recently used and doesn't evict expired entries.

```typescript
import { TimeLruCache } from "@httpx/lru";

const lru = new TimeLruCache({ maxSize: 10, defaultTTL: 1000 });

lru.set("key1", "value1", 500);

lru.expiresIn("key1"); // 👈 500 (or slightly less as time passes)
lru.expiresIn("unknown"); // 👈 undefined (item does not exist)

// 🕛 wait 1 second, time for the item to expire

lru.expiresIn("key1"); // 👈 undefined (item is present but expired)
```

### TimeLruCache.expiresAt()

Returns the expiry time of an entry (epoch milliseconds), or `undefined` if the entry doesn't exist. Unlike `expiresIn()`, it's also returned for expired entries that are still present (ie: to know when an entry expired). It doesn't mark the entry as recently used and doesn't evict expired entries.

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
// bundle size: ~550B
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

Can be useful to clean up resources or trigger side effects. onEviction callback is called right before an entry is evicted.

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
| Clock | `Date.now()` on every access | `performance.now()`, cached for `ttlResolution` (1 ms) | `Date.now()` per item with an expiry |
| Size | [~0.6 to 1 KB brotli](#bundle-size) | [~5.7 KB gzip](#comparison-with-other-libraries) | [~1.2 KB gzip](#comparison-with-other-libraries) |
| Extras | `getOrSet`, `touchOnHas`, helpers | size limits, stale reads, async `fetch`, status... | `onEviction`, `peek`, `resize` |

### About the TTL accuracy in lru-cache

Reading the clock is not free: `Date.now()` costs about 20 ns here, more than the rest of a `get()`. `TimeLruCache` pays it on every access, so an expired entry is never returned.

`lru-cache` avoids most of that cost by reading `performance.now()` once and reusing the value until a 1 ms timer (`ttlResolution`) clears it. This makes `get()` with a ttl nearly as cheap as without, but it leaves a small gap:

- an entry can still be served for up to about `ttlResolution` (1 ms by default) after its ttl has elapsed;
- the cached time is only refreshed when the event loop gets to run the timer, so inside a long synchronous burst (a tight loop, a micro benchmark) the clock can stay frozen and entries do not expire during it;
- it relies on timers (`setTimeout`, unref'd when the platform supports it).

For caches with ttls of seconds or minutes this is irrelevant, which is why the trade-off is reasonable for `lru-cache`. It is also why `lru-cache` ttl `get()` benchmarks are a bit more favorable than `TimeLruCache`: when strict expiry (or timer free code, tests with fake clocks...) matters, `TimeLruCache` trades about 20 ns per `get()` for exact expiry. Setting `ttlResolution: 0` in `lru-cache` gives the same exactness at a similar cost.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

### Node 26.15

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/lru

 ✓  bench  bench/compare/lru-cache/eviction.bench.ts (1 test) 3774ms
   ✓ LruCache.set() 1000 items / maxSize: 500 (1)
     ✓ LruCache.set() 1000 items / maxSize: 500 3774ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()             31,989.22  0.0284  0.2818  0.0318  0.0318  0.0430  0.0556  0.1579  ±0.38%    15733   fastest
       @httpx/time-lru.set()             19,729.04  0.0439  1.4352  0.0515  0.0517  0.0728  0.0828  0.1320  ±0.89%     9701
       lru-cache@11.6.3.set()            19,594.44  0.0450  1.2755  0.0516  0.0521  0.0643  0.0716  0.0800  ±0.81%     9683
       lru-cache@11.6.3.set(/with ttl/)  19,571.14  0.0452  1.2296  0.0518  0.0521  0.0657  0.0747  0.1898  ±0.83%     9658
       @httpx/lru.set()                  22,105.45  0.0371  3.1407  0.0582  0.0455  0.1023  1.6530  2.4504  ±6.05%     8618   slowest
 ✓  bench  bench/compare/lru-cache/get.bench.ts (1 test) 3033ms
   ✓ LruCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.get() - 1000 items / maxSize: 1000 3033ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.get()        111,501.50  0.0081  0.1597  0.0090  0.0092  0.0115  0.0153  0.0254  ±0.13%    55332   fastest
       lru-cache@11.6.3.get()   91,668.41  0.0096  0.0407  0.0110  0.0112  0.0137  0.0163  0.0259  ±0.09%    45616
       @httpx/time-lru.get()    39,963.71  0.0232  0.1468  0.0252  0.0255  0.0330  0.0372  0.0485  ±0.17%    19853
       quick-lru@8.0.0.get()    23,731.32  0.0383  0.1649  0.0425  0.0427  0.0567  0.0694  0.1244  ±0.25%    11761   slowest
 ✓  bench  bench/compare/lru-cache/peek.bench.ts (1 test) 2305ms
   ✓ LruCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.peek() - 1000 items / maxSize: 1000 2305ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.peek()        319,771.45  0.0027  0.0551  0.0032  0.0032  0.0039  0.0040  0.0110  ±0.08%   158685   fastest
       lru-cache@11.6.3.peek()  154,972.37  0.0059  0.0445  0.0065  0.0065  0.0081  0.0084  0.0189  ±0.08%    77087
       quick-lru@8.0.0.peek()    39,122.27  0.0235  0.1698  0.0257  0.0261  0.0331  0.0366  0.0486  ±0.17%    19443   slowest
 ✓  bench  bench/compare/lru-cache/set.bench.ts (1 test) 2279ms
   ✓ LruCache.set() 1000 items / maxSize: 1000 (1)
     ✓ LruCache.set() 1000 items / maxSize: 1000 2278ms
       name                           hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()   93,249.72  0.0094  0.1939  0.0109  0.0109  0.0152  0.0205  0.0689  ±0.29%    45764   fastest
       @httpx/lru.set()        84,617.01  0.0109  0.0781  0.0119  0.0121  0.0147  0.0154  0.0287  ±0.08%    42137
       lru-cache@11.6.3.set()  34,692.00  0.0258  0.1451  0.0291  0.0291  0.0449  0.0523  0.0739  ±0.21%    17160   slowest
 ✓  bench  bench/compare/lru-cache/iterate.bench.ts (1 test) 2269ms
   ✓ LruCache iterator - 1000 items (1)
     ✓ LruCache iterator - 1000 items 2269ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru - forEach        60,519.66  0.0142  0.1088  0.0168  0.0171  0.0278  0.0362  0.0696  ±0.25%    29781   fastest
       lru-cache@11.6.3 - forEach  23,707.63  0.0375  0.1490  0.0425  0.0430  0.0589  0.0896  0.1071  ±0.22%    11765
       quick-lru@8.0.0 - forEach   20,445.71  0.0433  0.2400  0.0495  0.0495  0.0760  0.1095  0.1336  ±0.31%    10101   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/lru

 ✓  bench  bench/compare/lru-cache/eviction.bench.ts (1 test) 3782ms
   ✓ LruCache.set() 1000 items / maxSize: 500 (1)
     ✓ LruCache.set() 1000 items / maxSize: 500 3779ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()             37,393.79  0.0237  2.6093  0.0279  0.0268  0.0430  0.0529  0.1703  ±1.69%    17903   fastest
       @httpx/lru.set()                  33,610.36  0.0237  3.2824  0.0361  0.0293  0.1473  0.1878  0.8547  ±3.06%    13842
       @httpx/time-lru.set()             24,102.04  0.0350  2.8627  0.0431  0.0431  0.0613  0.0731  0.4565  ±1.89%    11612
       lru-cache@11.6.3.set()            21,008.82  0.0408  2.6811  0.0493  0.0494  0.0636  0.0699  0.4972  ±1.84%    10145
       lru-cache@11.6.3.set(/with ttl/)  21,018.16  0.0428  2.4040  0.0493  0.0489  0.0629  0.0689  0.6002  ±1.83%    10143   slowest
 ✓  bench  bench/compare/lru-cache/get.bench.ts (1 test) 3030ms
   ✓ LruCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.get() - 1000 items / maxSize: 1000 3029ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.get()        113,723.50  0.0076  0.0450  0.0088  0.0090  0.0107  0.0115  0.0232  ±0.08%    56570   fastest
       lru-cache@11.6.3.get()   82,156.40  0.0111  0.0685  0.0122  0.0124  0.0153  0.0158  0.0288  ±0.09%    40901
       @httpx/time-lru.get()    50,514.42  0.0191  0.0679  0.0199  0.0195  0.0272  0.0307  0.0407  ±0.11%    25127
       quick-lru@8.0.0.get()    31,346.84  0.0286  1.3989  0.0328  0.0326  0.0438  0.0524  0.0907  ±1.29%    15241   slowest
 ✓  bench  bench/compare/lru-cache/peek.bench.ts (1 test) 2288ms
   ✓ LruCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ LruCache.peek() - 1000 items / maxSize: 1000 2287ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.peek()        329,059.18  0.0026  0.0443  0.0031  0.0031  0.0037  0.0039  0.0094  ±0.08%   163432   fastest
       lru-cache@11.6.3.peek()   83,981.43  0.0103  0.6242  0.0122  0.0122  0.0157  0.0192  0.0328  ±0.73%    41115
       quick-lru@8.0.0.peek()    54,370.12  0.0178  0.0462  0.0185  0.0180  0.0257  0.0288  0.0366  ±0.11%    27035   slowest
 ✓  bench  bench/compare/lru-cache/set.bench.ts (1 test) 2277ms
   ✓ LruCache.set() 1000 items / maxSize: 1000 (1)
     ✓ LruCache.set() 1000 items / maxSize: 1000 2277ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.set()        126,984.26  0.0070  0.0337  0.0079  0.0080  0.0102  0.0130  0.0222  ±0.09%    63053   fastest
       quick-lru@8.0.0.set()    83,380.58  0.0105  1.1000  0.0126  0.0122  0.0192  0.0224  0.0402  ±1.41%    39800
       lru-cache@11.6.3.set()   35,214.07  0.0266  0.0994  0.0285  0.0290  0.0382  0.0412  0.0499  ±0.12%    17522   slowest
 ✓  bench  bench/compare/lru-cache/iterate.bench.ts (1 test) 2276ms
   ✓ LruCache iterator - 1000 items (1)
     ✓ LruCache iterator - 1000 items 2275ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru - forEach        113,909.55  0.0072  0.9174  0.0092  0.0090  0.0151  0.0181  0.0413  ±1.09%    54508   fastest
       lru-cache@11.6.3 - forEach   46,786.85  0.0189  0.6227  0.0218  0.0217  0.0302  0.0337  0.0493  ±0.70%    22972
       quick-lru@8.0.0 - forEach    33,258.07  0.0266  0.7338  0.0307  0.0310  0.0430  0.0497  0.0768  ±0.74%    16297   slowest

```

> See [benchmark file](https://github.com/belgattitude/httpx/blob/main/packages/lru/bench) for details.

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/lru/.size-limit.ts)

| Scenario (esm)                                        | Size (brotli) |
| ----------------------------------------------------- | ------------: |
| `import { LruCache } from '@httpx/lru`                |        ~ 570B |
| `import { TimeLruCache } from '@httpx/lru`            |       ~ 1.0KB |
| `import { getOrCreateLruCache } from '@httpx/lru`     |        ~ 695B |
| `import { getOrCreateTimeLruCache } from '@httpx/lru` |       ~ 1.1KB |

## Upgrade

> Refer to the [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/lru/UPGRADE.md) for detailed information.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [defaults, > 0.26%, last 2 versions, Firefox ESR, not dead](https://github.com/belgattitude/httpx/blob/main/packages/lru/.browserslistrc) |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Deno | ✅ | Tested with latest lts |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2022 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

> For _older_ browsers: most frontend frameworks can transpile the library (ie: [nextjs](https://nextjs.org/docs/app/api-reference/next-config-js/transpilePackages)...)

## Comparison with other libraries

| Name | Import | Size | (gzip) | BundleJs |
| --- | --- | --: | --: | --- |
| @httpx/lru | `{ LruCache }` | 1.49 KB | 0.65 KB | [![size](https://deno.bundlejs.com/badge?q=@httpx/lru@0.12.5&treeshake=[{+LruCache+}])](https://bundlejs.com/?q=%40httpx%2Flru%400.12.5&treeshake=%5B%7B+LruCache+%7D%5D) |
| @httpx/lru | `{ TimeLruCache }` | 1.91 KB | 0.78 KB | [![size](https://deno.bundlejs.com/badge?q=@httpx/lru@0.12.5&treeshake=[{+TimeLruCache+}])](https://bundlejs.com/?q=%40httpx%2Flru%400.12.5&treeshake=%5B%7B+TimeLruCache+%7D%5D) |
| lru-cache | `{ LruCache }` | 17.30 KB | 5.71 KB | [![size](https://deno.bundlejs.com/badge?q=lru-cache@11.2.4&treeshake=[{+LRUCache+}])](https://bundlejs.com/?q=lru-cache%4011.2.4&treeshake=%5B%7B+LRUCache+%7D%5D) |
| quick-lru | `{ default }` | 3.36 KB | 1.17 KB | [![size](https://deno.bundlejs.com/badge?q=quick-lru@7.3.0&treeshake=[{+default+}])](https://bundlejs.com/?q=quick-lru%407.3.0&treeshake=%5B%7B+default+%7D%5D) |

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
