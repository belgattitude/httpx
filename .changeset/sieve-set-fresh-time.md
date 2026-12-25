---
"@httpx/sieve": patch
---

Fix items of `TimeSieveCache` that expired too early with a `ttlResolution`. `set()` and `getOrSet()` computed the expiry from the reused time, which is late when the event loop is blocked: after a synchronous function of 50 ms in `getOrSet()`, the item lost 50 ms of its ttl.

They now always read the clock, so `set()` is a bit slower with a `ttlResolution`. `get()`, `has()` and `peek()` still reuse the time.
