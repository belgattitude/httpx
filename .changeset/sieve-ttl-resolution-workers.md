---
"@httpx/sieve": patch
---

Fix `TimeSieveCache` on Cloudflare Workers with the `ttlResolution` option:

- Entries could never expire in a cache shared between requests. The time is reused until a timer clears it, but Workers cancels the timers at the end of the request that created them.
- Using the cache in the global scope, i.e. to fill it at startup, threw an error as timers aren't allowed there.

The clock is now always exact on Workers. Nothing changes without `ttlResolution`, and on the other runtimes.
