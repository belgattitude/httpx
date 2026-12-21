## @httpx/sieve

Benchmarks to measure [@httpx/sieve](../README.md) performance over popular libraries.

- `compare/lru-cache`: versus [lru-cache](https://github.com/isaacs/node-lru-cache) and [quick-lru](https://github.com/sindresorhus/quick-lru).
- `compare/httpx-lru`: versus [@httpx/lru](../../lru/README.md) (`SieveCache` / `LruCache`, `TimeSieveCache` / `TimeLruCache`).

### Run

Both packages are measured from their built files:

```bash
pnpm install
cd packages/lru && pnpm build && cd -
cd packages/sieve
pnpm build
pnpm bench
```
