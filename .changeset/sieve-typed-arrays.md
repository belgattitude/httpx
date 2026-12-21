---
"@httpx/sieve": patch
---

Index based `SieveCache` and `TimeSieveCache`: entries are stored in parallel arrays (typed arrays for the queue links, visited bit and expiry) addressed by a slot index instead of one linked node object per entry. About 34% (`SieveCache`) to 40% (`TimeSieveCache`) less memory per entry and 27 to 50% faster `set()` when the cache is evicting. The public API and behaviour are unchanged, except that `maxSize` must now fit in a signed 32-bit integer.
