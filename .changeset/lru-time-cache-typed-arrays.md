---
"@httpx/lru": minor
---

    `TimeLruCache` is about 45% smaller in memory per entry on Node (35% on Bun), and on Node about 10 to 15% faster on `get` and 17% faster on `set` with eviction (on Bun `get` is level and `set` with eviction about 20% faster). It now stores its entries in typed arrays (`Int32Array` links, `Float64Array` expiry) instead of a linked node object and an entry object per item. The typed arrays start small and grow on demand, so a large `maxSize` does not allocate up front. LRU semantics and the `onEviction` timing are unchanged, and the public API too, except for the removal of the deprecated `expiresIn()` (see below). `LruCache` is untouched.

**Memory** (per entry, 1M entries, heap plus typed-array buffers after GC)

| Runtime | Before | After                  |
| ------- | ------ | ---------------------- |
| Node 26 | 166 B  | 90 B (about 45% less)  |
| Bun 1.5 | 162 B  | 105 B (about 35% less) |

**Speed** (Mops/s, 2M operations on a Zipf workload, get then set on miss; hit ratios are identical)

| Workload | Node before | Node after | Bun before | Bun after |
| --- | --- | --- | --- | --- |
| Zipf 1.0, 1k entries | 15.3 | 18.9 (1.24x) | 21.3 | 22.4 (1.05x) |
| Zipf 1.0, 10k entries | 13.7 | 18.3 (1.34x) | 22.0 | 20.7 (0.94x) |
| Zipf 0.8, 10k entries | 8.3 | 14.1 (1.70x) | 16.1 | 15.4 (0.96x) |
| Zipf 1.0 + 30% scan, 10k | 10.5 | 15.0 (1.43x) | 19.4 | 18.2 (0.94x) |
| Zipf 1.0, 1M entries | 9.0 | 20.2 (2.24x) | 16.9 | 20.5 (1.21x) |

The gain is mostly on Node. On Bun, speed is level (0.94x to 1.05x) except at 1M entries.

Numbers come from one machine (Apple Silicon), a synthetic workload and the median of 3 processes, so treat them as indicative.

**Breaking-ish changes**

- `TimeLruCache.expiresIn()`, deprecated since v0.17, is removed (also on `NullTimeLruCache` and `ITimeLruCache`). Use `expiresAt()`, see UPGRADE.md.
- Iterating while mutating: when the entry following the current one is deleted and its slot is reused by a new entry (`delete` of the next entries, then `set`), the iterator can skip the remaining entries instead of following them. Deleting or re-setting the current entry is handled. Iterating while mutating the cache is not supported by most LRU implementations.
- `maxSize` must now fit in a signed 32-bit integer (below 2^31 - 1), otherwise the constructor throws `Invalid maxSize`.
- Bundle size grew: `TimeLruCache` 787 B to about 1.07 kB and `getOrCreateTimeLruCache` 870 B to about 1.15 kB (minified and brotlied).
