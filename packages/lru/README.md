# @httpx/lru

[![npm](https://img.shields.io/npm/v/@httpx/lru?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/lru) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/lru/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-lru-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Flru) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/lru/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E91%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/lru?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/lru) [![license](https://img.shields.io/npm/l/@httpx/lru?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

LRU cache optimized for performance and low memory usage. At least 2x faster on `get()` than [quick-lru](https://github.com/sindresorhus/quick-lru) (without a TTL), with no [memory overhead](https://github.com/sindresorhus/quick-lru?tab=readme-ov-file#trade-offs) and 5x to 9x smaller than [lru-cache](https://github.com/isaacs/node-lru-cache). `LruCache` is about 600 B, `TimeLruCache` 1.2 KB.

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

### TimeLruCache clockCacheMs

With the default `false`, the clock is read on every expiry check: `get()`, `has()` and `peek()` don't return expired values. `get()` and `has()` remove an expired entry and call `onEviction`; `peek()` returns `undefined` but leaves the entry in the cache. With `clockCacheMs` enabled, these methods can treat an expired entry as live until the cached time is refreshed, or longer while the event loop is blocked. Iteration doesn't check expiry and may still yield expired entries until a lookup evicts them. Reading the clock costs more than the rest of a `get()`, so you can reuse the time for a few milliseconds (a whole number from `1` to `10`):

```typescript
import { TimeLruCache } from "@httpx/lru";

const lru = new TimeLruCache({
  maxSize: 1000,
  defaultTTL: 60_000,
  clockCacheMs: 1, // get() is about 3x faster
});
```

An expired entry can then be returned about that much too long, or longer while the event loop is blocked. `set()` always reads the clock.

The option has no effect on Cloudflare Workers, where a timer is lost at the end of the request. They get a dedicated build that always reads the clock, selected by the `workerd` export condition. Wrangler uses it. If your app is bundled by another tool before deployment, configure the `workerd` export condition too; without it, the timer can be lost and the cached clock can stay stale, so don't set `clockCacheMs`.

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
| Clock | `performance.now()` on every access, or cached for `clockCacheMs` | `performance.now()`, cached in 1 ms intervals by default ([configuration](https://isaacs.github.io/node-lru-cache/interfaces/LRUCache.OptionsBase.html)) | `Date.now()` per item with an expiry |
| Restart the ttl on read | no, [on purpose](#why-there-is-no-updateageonget) | `updateAgeOnGet` option | no |
| Size (gzip) | ~0.7 KB, 1.3 KB for `TimeLruCache` | [~6.5 KB](#comparison-with-other-libraries) | [~1.3 KB](#comparison-with-other-libraries) |
| Extras | `getOrSet`, `touchOnHas`, helpers | size limits, stale reads, async `fetch`, status... | `onEviction`, `peek`, `resize` |

### About the TTL accuracy

Reading the clock is not free: `performance.now()` costs about 20 ns here, more than the rest of a `get()`. With the default `clockCacheMs: false`, `get()`, `has()` and `peek()` check expiry on every call; only `get()` and `has()` remove expired entries, while `peek()` returns `undefined` without removing the entry. Iteration doesn't check expiry. With clock caching enabled, an expiry check can use a stale clock until its timer runs.

`lru-cache` avoids most of that cost by reading it once and reusing the value until a 1 ms timer clears it by default ([clock configuration](https://isaacs.github.io/node-lru-cache/interfaces/LRUCache.OptionsBase.html)). `TimeLruCache` does the same when you set [`clockCacheMs`](#timelrucache-clockcachems). It leaves a small gap:

- an entry can still be served for up to about that time after its ttl has elapsed;
- the cached time is only refreshed when the event loop gets to run the timer, so inside a long synchronous burst (a tight loop, a micro benchmark) or chained promises, the clock can stay frozen and entries do not expire during it;
- it relies on timers (`setTimeout`, unref'd when the platform supports it).

For caches with ttls of seconds or minutes this is irrelevant, and `clockCacheMs: 1` is a good choice when they are read a lot. It gives `TimeLruCache` a clock refresh interval similar to `lru-cache`'s 1 ms default; see [its clock configuration](https://isaacs.github.io/node-lru-cache/interfaces/LRUCache.OptionsBase.html) to adjust that library's behavior.

### Which clock is used

JavaScript has two clocks, and `TimeLruCache` uses `performance.now()` to check expiry when available:

|  | `Date.now()` | `performance.now()` |
| --- | --- | --- |
| Returns | milliseconds since 1970 | milliseconds since the process or the page started |
| Precision | whole milliseconds | fractions of a millisecond |
| When the system clock is adjusted | jumps forward or backward | not affected when the runtime provides an independent monotonic clock |
| Can be stored, or compared with another process | yes | no |
| Cost of a read | about 20 ns on Node, 19 ns on Bun | about 20 ns on Node, 24 ns on Bun |

When the runtime provides an independent monotonic clock, `performance.now()` only moves forward, at a steady pace. `Date.now()` follows the clock of the system, which can be corrected at any time by the network time (NTP) or by hand. A ttl is a duration, so a correction makes it wrong:

| With a ttl of 60 s, 10 s after `set()` | `Date.now()` | `performance.now()` |
| --- | --- | --- |
| the clock is moved 2 minutes forward | expires now, 50 s too early | expires in 50 s |
| the clock is moved 2 minutes backward | expires in 170 s, 2 minutes too late | expires in 50 s |

The choice is about correctness, not speed: the cost is the same on Node, and slightly higher on Bun. Two consequences:

- `expiresAt()` still returns a date (epoch milliseconds), to be stored or sent in a header. It's converted using the current system time and the clock used for expiry when you call it.
- On some platforms, i.e. Linux, the monotonic clock stops while the system is suspended: the time asleep doesn't count in the ttl.

If the runtime doesn't provide `performance.now()` (or its `now` method isn't a function), `TimeLruCache` falls back to `Date.now()`. In that case, ttl expiry follows system-clock adjustments as shown in the `Date.now()` column instead of having the monotonic-clock behavior described above.

In deployed Cloudflare Workers, `performance.now()` isn't an independent monotonic clock and can be affected by system-clock adjustments; see the [Cloudflare clock edge case](https://belgattitude.github.io/httpx/xcache#cloudflare).

### Why there is no updateAgeOnGet

`lru-cache` has an `updateAgeOnGet` option (off by default) that restarts the ttl every time an entry is read. The entry expires after a time **without use**, rather than a time after it was written.

`TimeLruCache` doesn't have it on purpose. A ttl is mostly there to limit how old a value can be, and this option removes that limit: an entry read more often than its ttl never expires. The most used entries become the ones that are never refreshed, be it an API response, a database row, a feature flag or a revoked permission. It isn't needed to keep the popular entries either, as the LRU order already does it.

When an idle time is what you want, call `set()` again after a `get()`. The intent is visible, and limited to the cache that needs it.

#### Sessions

Expire after 30 minutes without use and track a 12-hour max age with an elapsed-time clock:

```typescript
import { TimeLruCache } from "@httpx/lru";

type Session = { userId: string; createdAtMonotonic: number };

const sessionClockNow = (): number =>
  (typeof performance === "object" && typeof performance?.now === "function"
    ? performance
    : Date
  ).now();

const IDLE_TTL = 30 * 60_000; // 30 minutes without use
const MAX_AGE = 12 * 3_600_000; // 12 hours of elapsed time

const sessions = new TimeLruCache<Session>({
  maxSize: 10_000,
  defaultTTL: IDLE_TTL,
});

const getSession = (id: string): Session | undefined => {
  const session = sessions.get(id);
  if (session === undefined) {
    return undefined;
  }
  const remaining = MAX_AGE - (sessionClockNow() - session.createdAtMonotonic);
  if (remaining <= 0) {
    sessions.delete(id);
    return undefined;
  }
  sessions.set(id, session, Math.min(IDLE_TTL, remaining)); // restart the ttl
  return session;
};
```

Record `createdAtMonotonic: sessionClockNow()` when creating each session. The `Date.now()` fallback follows system-clock adjustments; some monotonic clocks pause during system suspend (including on Linux), and deployed Cloudflare Workers don't provide an independent `performance.now()`. This is not a strict wall-clock or security deadline on every runtime.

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

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4527ms
   ✓ @httpx/lru.set() 1000 items / maxSize: 500 (1)
     ✓ @httpx/lru.set() 1000 items / maxSize: 500 4526ms
       name                                           hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()                   33,248.36  0.0278  0.2241  0.0304  0.0307  0.0376  0.0519  0.1042  ±0.26%    16465   fastest
       lru-cache@11.6.6.set(/with ttl/)        19,330.08  0.0463  1.1525  0.0523  0.0531  0.0658  0.0733  0.1943  ±0.65%     9569
       lru-cache@11.6.6.set()                  19,304.09  0.0464  1.2889  0.0524  0.0532  0.0652  0.0719  0.0803  ±0.81%     9544
       @httpx/time-lru.set()                   18,904.76  0.0480  1.2199  0.0533  0.0542  0.0673  0.0723  0.0795  ±0.67%     9374
       @httpx/time-lru(clockCacheMs: 1).set()  18,793.57  0.0482  1.1633  0.0538  0.0544  0.0684  0.0755  0.0822  ±0.77%     9292
       @httpx/lru.set()                        21,924.88  0.0381  2.6322  0.0580  0.0462  0.0918  1.4846  2.4111  ±5.84%     8648   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3792ms
   ✓ @httpx/lru.get() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/lru.get() - 1000 items / maxSize: 1000 3791ms
       name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/time-lru(clockCacheMs: 1).get()  121,804.42  0.0067  0.1166  0.0083  0.0084  0.0105  0.0135  0.0238  ±0.11%    60409   fastest
       @httpx/lru.get()                        111,515.65  0.0083  0.0370  0.0090  0.0092  0.0114  0.0134  0.0240  ±0.09%    55457
       lru-cache@11.6.6.get()                   90,392.98  0.0099  0.0493  0.0111  0.0113  0.0140  0.0178  0.0276  ±0.09%    44960
       @httpx/time-lru.get()                    41,251.66  0.0229  0.0831  0.0243  0.0248  0.0309  0.0353  0.0466  ±0.10%    20550
       quick-lru@8.0.0.get()                    23,783.04  0.0387  0.1648  0.0424  0.0429  0.0565  0.0676  0.1237  ±0.24%    11795   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2300ms
   ✓ @httpx/lru.peek() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/lru.peek() - 1000 items / maxSize: 1000 2299ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.peek()        321,147.66  0.0028  0.0810  0.0031  0.0032  0.0036  0.0040  0.0118  ±0.10%   159235   fastest
       lru-cache@11.6.6.peek()  160,903.77  0.0057  0.0375  0.0062  0.0063  0.0072  0.0080  0.0202  ±0.09%    80014
       quick-lru@8.0.0.peek()    40,886.85  0.0228  0.1702  0.0246  0.0250  0.0342  0.0374  0.0491  ±0.17%    20303   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2282ms
   ✓ @httpx/lru.set() 1000 items / maxSize: 1000 (1)
     ✓ @httpx/lru.set() 1000 items / maxSize: 1000 2281ms
       name                           hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.set()        93,379.17  0.0100  0.0406  0.0108  0.0110  0.0138  0.0162  0.0282  ±0.09%    46454   fastest
       quick-lru@8.0.0.set()   87,274.53  0.0095  1.6638  0.0127  0.0117  0.0372  0.0623  0.1270  ±1.69%    39334
       lru-cache@11.6.6.set()  37,335.67  0.0246  0.0712  0.0269  0.0275  0.0348  0.0381  0.0496  ±0.10%    18600   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2269ms
   ✓ @httpx/lru iterator - 1000 items (1)
     ✓ @httpx/lru iterator - 1000 items 2269ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru - forEach        60,868.63  0.0143  0.1837  0.0168  0.0169  0.0255  0.0425  0.0827  ±0.30%    29784   fastest
       lru-cache@11.6.6 - forEach  23,837.20  0.0365  0.1796  0.0423  0.0430  0.0614  0.0880  0.1022  ±0.22%    11816
       quick-lru@8.0.0 - forEach   21,094.89  0.0436  0.1785  0.0478  0.0483  0.0693  0.0972  0.1084  ±0.22%    10466   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/lru

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4527ms
   ✓ @httpx/lru.set() 1000 items / maxSize: 500 (1)
     ✓ @httpx/lru.set() 1000 items / maxSize: 500 4526ms
       name                                           hz     min     max    mean     p75     p99    p995    p999     rme  samples
       quick-lru@8.0.0.set()                   39,655.77  0.0231  0.8957  0.0262  0.0257  0.0377  0.0415  0.1804  ±1.30%    19101   fastest
       @httpx/lru.set()                        36,014.20  0.0222  2.3153  0.0326  0.0270  0.1087  0.1353  0.7112  ±2.71%    15318
       lru-cache@11.6.6.set()                  22,477.87  0.0385  2.1677  0.0459  0.0460  0.0630  0.0734  0.1957  ±1.50%    10902
       @httpx/time-lru.set()                   22,394.38  0.0388  2.5151  0.0461  0.0457  0.0687  0.0841  0.4824  ±1.52%    10839
       @httpx/time-lru(clockCacheMs: 1).set()  22,264.45  0.0390  2.3675  0.0464  0.0462  0.0608  0.0718  0.5117  ±1.68%    10767
       lru-cache@11.6.6.set(/with ttl/)        21,899.57  0.0398  2.5526  0.0477  0.0467  0.0668  0.0765  0.6228  ±2.08%    10475   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3789ms
   ✓ @httpx/lru.get() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/lru.get() - 1000 items / maxSize: 1000 3788ms
       name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.get()                        128,725.13  0.0070  0.1212  0.0078  0.0080  0.0099  0.0115  0.0214  ±0.10%    63964   fastest
       @httpx/time-lru(clockCacheMs: 1).get()  121,655.45  0.0076  0.0340  0.0083  0.0085  0.0105  0.0132  0.0226  ±0.09%    60466
       lru-cache@11.6.6.get()                   72,269.23  0.0124  0.0412  0.0139  0.0141  0.0178  0.0225  0.0320  ±0.09%    35955
       @httpx/time-lru.get()                    39,333.46  0.0241  0.0643  0.0255  0.0254  0.0341  0.0367  0.0480  ±0.11%    19587
       quick-lru@8.0.0.get()                    31,273.40  0.0285  1.0804  0.0328  0.0329  0.0442  0.0501  0.1414  ±1.16%    15229   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2286ms
   ✓ @httpx/lru.peek() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/lru.peek() - 1000 items / maxSize: 1000 2286ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.peek()        311,668.91  0.0026  0.0515  0.0032  0.0034  0.0041  0.0046  0.0126  ±0.10%   153856   fastest
       lru-cache@11.6.6.peek()   84,265.28  0.0104  0.6760  0.0121  0.0122  0.0165  0.0190  0.0340  ±0.78%    41196
       quick-lru@8.0.0.peek()    54,331.04  0.0178  0.1899  0.0185  0.0182  0.0259  0.0287  0.0388  ±0.13%    27018   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2277ms
   ✓ @httpx/lru.set() 1000 items / maxSize: 1000 (1)
     ✓ @httpx/lru.set() 1000 items / maxSize: 1000 2276ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru.set()        128,487.56  0.0070  0.1678  0.0078  0.0080  0.0097  0.0107  0.0230  ±0.11%    63865   fastest
       quick-lru@8.0.0.set()    84,919.57  0.0104  0.9092  0.0123  0.0120  0.0178  0.0206  0.0386  ±1.34%    40665
       lru-cache@11.6.6.set()   37,161.31  0.0255  0.0667  0.0270  0.0275  0.0348  0.0381  0.0514  ±0.10%    18515   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2274ms
   ✓ @httpx/lru iterator - 1000 items (1)
     ✓ @httpx/lru iterator - 1000 items 2273ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/lru - forEach        118,599.45  0.0072  0.5855  0.0087  0.0087  0.0108  0.0119  0.0282  ±0.94%    57568   fastest
       lru-cache@11.6.6 - forEach   47,184.24  0.0192  0.5693  0.0215  0.0217  0.0250  0.0265  0.0452  ±0.71%    23234
       quick-lru@8.0.0 - forEach    35,224.65  0.0260  0.5852  0.0288  0.0290  0.0355  0.0374  0.0553  ±0.64%    17373   slowest
```

### Without a ttl

`lru-cache` always has a ttl in the benchmarks above, and `quick-lru` too except in the `set()` of 1000 items / maxSize 1000. Compare them with `@httpx/time-lru` when it's listed, as `@httpx/lru` has no expiry to check. `lru-cache` reuses the time for 1 ms, like `clockCacheMs: 1`, and `quick-lru` reads the clock every time, like the default. Without a ttl, a separate run gives:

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
| `import { TimeLruCache } from '@httpx/lru`            |      ~ 1.16KB |
| `import { getOrCreateLruCache } from '@httpx/lru`     |        ~ 660B |
| `import { getOrCreateTimeLruCache } from '@httpx/lru` |      ~ 1.26KB |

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
| @httpx/lru | `{ TimeLruCache }` | 3.15 KB | 1.32 KB | [![size](https://deno.bundlejs.com/badge?q=@httpx/lru&treeshake=[{+TimeLruCache+}])](https://bundlejs.com/?q=%40httpx%2Flru&treeshake=%5B%7B+TimeLruCache+%7D%5D) |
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
