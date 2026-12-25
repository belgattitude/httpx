# @httpx/sieve

[![npm](https://img.shields.io/npm/v/@httpx/sieve?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/sieve) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/sieve/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-sieve-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fsieve) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/sieve/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#support) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E91%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#support) [![downloads](https://img.shields.io/npm/dm/@httpx/sieve?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/sieve) [![license](https://img.shields.io/npm/l/@httpx/sieve?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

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
| `clockCacheMs` | `TimeSieveCache` | How long the time is reused, in whole ms from 1 to 10, or `false` (default) to read the clock on every access. Much faster when reused, but the expiry is less exact. Ignored on Cloudflare Workers |

The ttl relies on a monotonic clock, `performance.now()`: adjustments of the system clock neither expire items early nor keep them longer. `expiresAt()` is converted to a date when you call it, and can differ by a millisecond between calls.

Iterating a cache (`for (const [key, value] of cache)`) yields items from the oldest to the newest.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

Same scenarios as [@httpx/lru](https://github.com/belgattitude/httpx/tree/main/packages/lru#benchmarks) (`compare/lru-cache`), plus a direct comparison with `@httpx/lru` (`compare/httpx-lru`).

### Node 26.15

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4524ms
   ✓ SieveCache.set() 1000 items / maxSize: 500 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 500 4523ms
       name                                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                        37,453.56  0.0224  1.3710  0.0274  0.0273  0.0456  0.0471  0.0590  ±1.10%    18239   fastest
       quick-lru@8.0.0.set()                     32,905.59  0.0282  0.2066  0.0308  0.0309  0.0418  0.0541  0.1229  ±0.29%    16254
       lru-cache@11.6.6.set(/with ttl/)          19,980.77  0.0444  1.1721  0.0507  0.0513  0.0646  0.0732  0.1897  ±0.79%     9860
       lru-cache@11.6.6.set()                    19,916.03  0.0447  1.1585  0.0508  0.0513  0.0645  0.0722  0.0823  ±0.78%     9843
       @httpx/time-sieve(clockCacheMs: 1).set()  16,650.72  0.0540  1.2108  0.0608  0.0612  0.0845  0.0920  0.1524  ±0.68%     8226
       @httpx/time-sieve.set()                   16,570.93  0.0538  1.2486  0.0614  0.0617  0.0858  0.0939  0.1747  ±0.83%     8148   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3815ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3815ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                       295,857.83  0.0030  0.0953  0.0034  0.0035  0.0041  0.0043  0.0129  ±0.09%   146850   fastest
       TimeSieveCache(clockCacheMs: 1)  217,891.96  0.0042  0.0564  0.0046  0.0047  0.0058  0.0060  0.0167  ±0.10%   108094
       LruCache                         114,075.56  0.0082  0.1486  0.0088  0.0090  0.0113  0.0123  0.0255  ±0.10%    56726
       TimeSieveCache                    43,077.00  0.0220  0.0578  0.0233  0.0240  0.0294  0.0322  0.0455  ±0.09%    21466
       TimeLruCache                      41,854.03  0.0227  0.0613  0.0240  0.0245  0.0322  0.0364  0.0461  ±0.10%    20846   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3814ms
   ✓ SieveCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.get() - 1000 items / maxSize: 1000 3813ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                        280,732.73  0.0032  0.0585  0.0036  0.0037  0.0044  0.0046  0.0122  ±0.08%   139303   fastest
       @httpx/time-sieve(clockCacheMs: 1).get()  215,954.99  0.0043  0.0463  0.0047  0.0047  0.0058  0.0060  0.0158  ±0.09%   107224
       lru-cache@11.6.6.get()                    130,864.99  0.0068  0.0373  0.0077  0.0079  0.0089  0.0099  0.0223  ±0.08%    65123
       @httpx/time-sieve.get()                    42,057.62  0.0220  0.0526  0.0239  0.0242  0.0330  0.0363  0.0456  ±0.12%    20910
       quick-lru@8.0.0.get()                      24,001.18  0.0385  0.1454  0.0420  0.0424  0.0544  0.0678  0.1178  ±0.21%    11918   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3773ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3772ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                       34,594.03  0.0241  1.4286  0.0296  0.0296  0.0491  0.0512  0.0609  ±1.11%    16872   fastest
       TimeLruCache                     18,681.90  0.0485  1.1444  0.0540  0.0548  0.0671  0.0743  0.0791  ±0.63%     9268
       TimeSieveCache(clockCacheMs: 1)  18,305.18  0.0489  1.1612  0.0552  0.0558  0.0696  0.0759  0.0857  ±0.77%     9053
       TimeSieveCache                   17,669.53  0.0495  1.4111  0.0573  0.0580  0.0752  0.0869  0.1136  ±0.86%     8719
       LruCache                         21,496.47  0.0387  3.1395  0.0587  0.0471  0.0916  1.4411  2.3319  ±5.79%     8515   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3778ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3778ms
       name                                   hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                       7,746.86  0.1091  1.5016  0.1307  0.1337  0.1735  0.1843  0.2937  ±0.82%     3825   fastest
       TimeSieveCache(clockCacheMs: 1)  5,280.85  0.1642  1.4400  0.1910  0.1943  0.2477  0.2813  0.3668  ±0.60%     2619
       TimeSieveCache                   3,302.39  0.2810  1.4645  0.3039  0.3084  0.3386  0.3449  0.4304  ±0.50%     1646
       LruCache                         3,593.37  0.2435  3.9390  0.3172  0.2774  3.2133  3.3477  3.4927  ±5.37%     1577
       TimeLruCache                     2,546.69  0.3520  1.6133  0.3952  0.4006  0.5327  0.5679  0.6799  ±0.63%     1266   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2301ms
   ✓ SieveCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.peek() - 1000 items / maxSize: 1000 2301ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      318,422.49  0.0028  0.0968  0.0032  0.0032  0.0040  0.0059  0.0186  ±0.15%   156667   fastest
       lru-cache@11.6.6.peek()  153,116.24  0.0060  0.0687  0.0066  0.0066  0.0083  0.0100  0.0198  ±0.09%    76070
       quick-lru@8.0.0.peek()    39,996.79  0.0232  0.1781  0.0252  0.0256  0.0349  0.0376  0.0505  ±0.18%    19856   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2282ms
   ✓ SieveCache.set() 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 1000 2281ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      147,514.65  0.0057  0.0950  0.0068  0.0070  0.0089  0.0133  0.0218  ±0.13%    73011   fastest
       quick-lru@8.0.0.set()   100,336.83  0.0090  0.1635  0.0102  0.0102  0.0157  0.0212  0.0762  ±0.32%    49048
       lru-cache@11.6.6.set()   37,010.76  0.0245  0.0943  0.0271  0.0277  0.0365  0.0395  0.0499  ±0.11%    18425   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2268ms
   ✓ SieveCache iterator - 1000 items (1)
     ✓ SieveCache iterator - 1000 items 2267ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      57,464.78  0.0155  0.2529  0.0179  0.0176  0.0346  0.0629  0.0773  ±0.37%    27981   fastest
       lru-cache@11.6.6 - forEach  23,362.07  0.0375  0.1412  0.0431  0.0439  0.0629  0.0903  0.0997  ±0.21%    11593
       quick-lru@8.0.0 - forEach   20,509.73  0.0437  0.1292  0.0491  0.0498  0.0720  0.0987  0.1101  ±0.21%    10185   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4525ms
   ✓ SieveCache.set() 1000 items / maxSize: 500 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 500 4524ms
       name                                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                        41,585.41  0.0195  2.3377  0.0254  0.0248  0.0355  0.0394  0.4801  ±2.18%    19698   fastest
       quick-lru@8.0.0.set()                     39,714.09  0.0234  2.3239  0.0261  0.0255  0.0347  0.0413  0.1750  ±1.52%    19126
       @httpx/time-sieve.set()                   24,142.77  0.0359  2.2742  0.0427  0.0426  0.0559  0.0666  0.1917  ±1.55%    11697
       @httpx/time-sieve(clockCacheMs: 1).set()  24,227.05  0.0359  2.3251  0.0428  0.0424  0.0568  0.0666  0.5077  ±1.73%    11692
       lru-cache@11.6.6.set()                    22,403.16  0.0393  3.6729  0.0461  0.0458  0.0610  0.0693  0.1995  ±1.84%    10853
       lru-cache@11.6.6.set(/with ttl/)          21,591.21  0.0412  2.1910  0.0482  0.0475  0.0647  0.0723  0.5889  ±1.87%    10381   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3803ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3802ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                       321,455.93  0.0026  0.0716  0.0032  0.0032  0.0042  0.0065  0.0120  ±0.11%   158405   fastest
       TimeSieveCache(clockCacheMs: 1)  197,830.72  0.0046  0.0319  0.0051  0.0052  0.0062  0.0066  0.0140  ±0.08%    98395
       LruCache                         128,390.48  0.0070  0.0591  0.0078  0.0080  0.0099  0.0113  0.0212  ±0.09%    63788
       TimeSieveCache                    41,345.43  0.0229  0.0505  0.0243  0.0243  0.0341  0.0378  0.0449  ±0.11%    20579
       TimeLruCache                      39,739.84  0.0242  0.0711  0.0252  0.0252  0.0330  0.0346  0.0479  ±0.10%    19808   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3802ms
   ✓ SieveCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.get() - 1000 items / maxSize: 1000 3801ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                        307,456.85  0.0027  0.1240  0.0033  0.0034  0.0040  0.0043  0.0102  ±0.09%   152451   fastest
       @httpx/time-sieve(clockCacheMs: 1).get()  184,873.76  0.0050  0.0901  0.0054  0.0055  0.0067  0.0070  0.0159  ±0.09%    91924
       lru-cache@11.6.6.get()                     81,120.79  0.0114  0.0392  0.0124  0.0127  0.0147  0.0174  0.0302  ±0.08%    40405
       @httpx/time-sieve.get()                    41,553.31  0.0229  0.0708  0.0242  0.0242  0.0318  0.0341  0.0457  ±0.10%    20702
       quick-lru@8.0.0.get()                      31,532.67  0.0287  1.0285  0.0325  0.0325  0.0429  0.0488  0.1518  ±1.13%    15374   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3767ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3766ms
       name                                   hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                       6,747.89  0.1330  2.5898  0.1505  0.1510  0.2635  0.2756  0.7140  ±1.16%     3323   fastest
       TimeSieveCache(clockCacheMs: 1)  5,358.51  0.1736  1.1896  0.1880  0.1900  0.2746  0.3227  0.3445  ±0.56%     2660
       LruCache                         4,595.59  0.1853  2.5565  0.2330  0.2237  0.5132  0.7908  2.2994  ±2.18%     2146
       TimeSieveCache                   3,304.66  0.2829  2.6098  0.3065  0.3036  0.4296  0.4569  1.2996  ±1.16%     1632
       TimeLruCache                     2,800.46  0.3308  3.0108  0.3622  0.3608  0.4982  0.5122  1.8363  ±1.41%     1381   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3774ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3773ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                       42,883.62  0.0191  2.5035  0.0247  0.0238  0.0339  0.0388  0.1763  ±2.47%    20217   fastest
       LruCache                         36,211.66  0.0218  2.5210  0.0328  0.0266  0.1133  0.1411  0.7208  ±2.74%    15223
       TimeSieveCache(clockCacheMs: 1)  24,623.12  0.0350  2.5253  0.0421  0.0418  0.0554  0.0659  0.5148  ±1.74%    11866
       TimeSieveCache                   24,300.12  0.0347  3.1060  0.0428  0.0426  0.0644  0.0959  0.1982  ±1.93%    11677
       TimeLruCache                     21,242.45  0.0403  2.9210  0.0493  0.0485  0.0756  0.0998  0.2684  ±2.10%    10174   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2287ms
   ✓ SieveCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.peek() - 1000 items / maxSize: 1000 2286ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      334,473.43  0.0025  0.0855  0.0030  0.0031  0.0042  0.0057  0.0139  ±0.13%   164692   fastest
       lru-cache@11.6.6.peek()   82,394.46  0.0105  0.7406  0.0124  0.0124  0.0157  0.0182  0.0341  ±0.73%    40404
       quick-lru@8.0.0.peek()    54,536.77  0.0178  0.0441  0.0184  0.0181  0.0244  0.0265  0.0388  ±0.09%    27158   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2279ms
   ✓ SieveCache.set() 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 1000 2278ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      163,776.42  0.0054  0.0563  0.0061  0.0063  0.0071  0.0079  0.0152  ±0.08%    81481   fastest
       quick-lru@8.0.0.set()    84,073.72  0.0104  0.9660  0.0125  0.0121  0.0190  0.0230  0.0602  ±1.36%    40151
       lru-cache@11.6.6.set()   35,713.02  0.0262  0.2173  0.0282  0.0287  0.0399  0.0470  0.0706  ±0.18%    17721   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2275ms
   ✓ SieveCache iterator - 1000 items (1)
     ✓ SieveCache iterator - 1000 items 2274ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      124,468.43  0.0068  0.7165  0.0083  0.0083  0.0115  0.0138  0.0230  ±0.98%    60221   fastest
       lru-cache@11.6.6 - forEach   46,642.26  0.0193  0.5465  0.0218  0.0219  0.0273  0.0306  0.0478  ±0.64%    22982
       quick-lru@8.0.0 - forEach    34,901.17  0.0265  0.6395  0.0291  0.0291  0.0384  0.0423  0.0586  ±0.66%    17186   slowest
```

> See [benchmark file](https://github.com/belgattitude/httpx/blob/main/packages/sieve/bench) for details.

### Hit ratio

Synthetic Zipf workload (2M operations, 200k keys, get then set on miss), versus `@httpx/lru` at the same `maxSize`. Indicative only, real traces may differ.

| Workload (maxSize)           | LruCache hit | SieveCache hit |
| ---------------------------- | -----------: | -------------: |
| Zipf 1.0 (1k)                |        47.0% |          56.6% |
| Zipf 1.0 (10k)               |        68.2% |          73.7% |
| Zipf 1.0 + 30% one-hit (10k) |        43.4% |          50.4% |

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/sieve/.size-limit.ts)

| Scenario (esm)                                  | Size (brotli) |
| ----------------------------------------------- | ------------: |
| `import { SieveCache } from '@httpx/sieve'`     |        ~ 841B |
| `import { TimeSieveCache } from '@httpx/sieve'` |      ~ 1.21KB |

## Support

Node 22.15+, Bun, Deno, Cloudflare Workers and modern browsers (ES2023). ESM only.

## License

MIT
