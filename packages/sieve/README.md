# @httpx/sieve

[SIEVE](https://yazhuozhang.com/assets/pdf/nsdi24-sieve.pdf) cache implementations (NSDI'24) with O(1) operations and an optional TTL.

The API mirrors [@httpx/lru](https://github.com/belgattitude/httpx/tree/main/packages/lru#readme) so both can be swapped.

## Why SIEVE

SIEVE is a FIFO queue where a hit only sets a "visited" bit: nothing is reordered on `get()`. When the cache is full, a moving "hand" scans from the oldest item, clears the bit of visited items (second chance) and evicts the first unvisited one.

- **Higher hit ratio than LRU** on skewed workloads: one-hit items are demoted quickly, popular items stay.
- **Cheaper hits**: `get()` is a map lookup and a bit check, nothing is relinked.
- **Compact storage**: entries live in typed arrays addressed by a slot index, no object per entry.

Unlike LRU, eviction is not "least recently used": a recently read item is not guaranteed to outlive an unread, more recent one. If you need strict LRU semantics, use `@httpx/lru`.

## Install

```bash
$ npm install @httpx/sieve
$ yarn add @httpx/sieve
$ pnpm add @httpx/sieve
```

## Usage

```typescript
import { SieveCache } from "@httpx/sieve";

const cache = new SieveCache<string>({ maxSize: 1000 });

cache.set("🦄", "cool"); // true (created), false when overwritten
cache.get("🦄"); // "cool", marks the item as visited
cache.has("🦄"); // true, does not mark as visited (see `touchOnHas`)
cache.peek("🦄"); // "cool", does not mark as visited
cache.getOrSet("key", () => compute());
cache.delete("🦄");
cache.clear();
```

### With a TTL

```typescript
import { TimeSieveCache } from "@httpx/sieve";

const cache = new TimeSieveCache<string>({
  maxSize: 1000,
  defaultTTL: 60_000, // ms
  maxTTL: 3_600_000, // optional upper bound
  onEviction: (key, value) => {
    // evicted or expired items (not called on delete / clear)
  },
});

cache.set("key", "value"); // default ttl
cache.set("short", "lived", 1000); // per item ttl
cache.getOrSet("key2", () => "v", { ttl: 5000 });
cache.expiresAt("short"); // epoch ms
```

Expired items are removed lazily on `get` / `has`, or when evicted.

### Options

| Option | Cache | Description |
| --- | --- | --- |
| `maxSize` | both | Maximum number of items (positive integer) |
| `touchOnHas` | both | Mark items as visited on `has()` (default `false`) |
| `onEviction` | both | `(key, value) => void`, evicted or expired items |
| `defaultTTL` | `TimeSieveCache` | Default time to live in ms |
| `maxTTL` | `TimeSieveCache` | Upper bound for any ttl |
| `ttlResolution` | `TimeSieveCache` | Clock resolution in ms, or `false` (default) for an exact clock. With a resolution the clock is read once per resolution: much faster, but the expiry is only accurate to it |

Iterating a cache (`for (const [key, value] of cache)`) yields items from the oldest to the newest.

## Benchmarks

Synthetic Zipf workload (2M operations, 200k keys, get then set on miss), Node 26 / Apple Silicon, versus `@httpx/lru` at the same `maxSize`. One machine, indicative only.

| Workload (maxSize) | LruCache hit | SieveCache hit | LruCache Mops/s | SieveCache Mops/s |
| --- | --- | --- | --- | --- |
| Zipf 1.0 (1k) | 47.0% | 56.6% | 19.1 | 31.7 |
| Zipf 1.0 (10k) | 68.2% | 73.7% | 17.9 | 32.5 |
| Zipf 1.0 + 30% one-hit (10k) | 43.4% | 50.4% | 10.3 | 20.0 |

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/sieve/.size-limit.ts)

| Scenario (esm)                                  | Size (brotli) |
| ----------------------------------------------- | ------------: |
| `import { SieveCache } from '@httpx/sieve'`     |        ~ 841B |
| `import { TimeSieveCache } from '@httpx/sieve'` |      ~ 1.14KB |

## Support

Node 22+, Bun, Deno, Cloudflare Workers and modern browsers (ES2022). ESM only.

## License

MIT
