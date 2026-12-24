# @httpx/sieve

[![npm](https://img.shields.io/npm/v/@httpx/sieve?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/sieve) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/sieve/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-sieve-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fsieve) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/sieve/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#support) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E96%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#support) [![downloads](https://img.shields.io/npm/dm/@httpx/sieve?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/sieve) [![license](https://img.shields.io/npm/l/@httpx/sieve?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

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
| `ttlResolution` | `TimeSieveCache` | Clock resolution in ms, or `false` (default) for an exact clock. With a resolution the clock is read once per resolution: much faster, but the expiry is only accurate to it. Ignored on Cloudflare Workers |

Iterating a cache (`for (const [key, value] of cache)`) yields items from the oldest to the newest.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

Same scenarios as [@httpx/lru](https://github.com/belgattitude/httpx/tree/main/packages/lru#benchmarks) (`compare/lru-cache`), plus a direct comparison with `@httpx/lru` (`compare/httpx-lru`).

### Node 26.15

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4527ms
   ✓ SieveCache.set() 1000 items / maxSize: 500 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 500 4526ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                         34,444.48  0.0244  1.5366  0.0297  0.0294  0.0480  0.0506  0.0800  ±1.08%    16816   fastest
       quick-lru@8.0.0.set()                      31,812.68  0.0298  0.2477  0.0319  0.0316  0.0418  0.0534  0.1640  ±0.38%    15687
       @httpx/time-sieve(ttlResolution: 1).set()  24,918.05  0.0337  1.7518  0.0410  0.0408  0.0585  0.0659  0.2098  ±1.03%    12196
       lru-cache@11.6.3.set()                     18,460.28  0.0496  1.6975  0.0549  0.0545  0.0690  0.0777  0.1020  ±0.95%     9116
       lru-cache@11.6.3.set(/with ttl/)           18,290.46  0.0495  1.3548  0.0556  0.0548  0.0911  0.1035  0.2100  ±0.79%     8993
       @httpx/time-sieve.set()                    18,195.00  0.0497  1.3385  0.0558  0.0552  0.0715  0.0800  0.2129  ±0.89%     8965   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3818ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3817ms
       name                                      hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        251,466.94  0.0037  0.0821  0.0040  0.0040  0.0045  0.0049  0.0116  ±0.09%   125058   fastest
       TimeSieveCache(ttlResolution: 1)  200,301.27  0.0047  0.1016  0.0050  0.0050  0.0056  0.0058  0.0130  ±0.08%    99744
       LruCache                           97,620.58  0.0095  0.0939  0.0104  0.0103  0.0157  0.0189  0.0362  ±0.16%    48233
       TimeSieveCache                     35,914.90  0.0268  0.1805  0.0280  0.0280  0.0358  0.0403  0.0564  ±0.19%    17861
       TimeLruCache                       34,761.67  0.0273  9.5795  0.0300  0.0290  0.0392  0.0463  0.0847  ±4.19%    16659   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3811ms
   ✓ SieveCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.get() - 1000 items / maxSize: 1000 3811ms
       name                                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                         276,307.34  0.0033  0.0811  0.0036  0.0037  0.0040  0.0042  0.0091  ±0.08%   137479   fastest
       @httpx/time-sieve(ttlResolution: 1).get()  219,093.90  0.0042  0.0817  0.0046  0.0047  0.0052  0.0078  0.0132  ±0.10%   108859
       lru-cache@11.6.3.get()                      91,083.52  0.0099  0.0850  0.0110  0.0111  0.0125  0.0163  0.0247  ±0.09%    45365
       @httpx/time-sieve.get()                     39,737.39  0.0242  0.1906  0.0253  0.0251  0.0322  0.0372  0.0715  ±0.21%    19750
       quick-lru@8.0.0.get()                       22,609.53  0.0413  0.2364  0.0447  0.0443  0.0649  0.0935  0.1617  ±0.32%    11185   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3772ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3771ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        31,414.01  0.0266  1.4152  0.0327  0.0327  0.0504  0.0516  0.0681  ±1.17%    15314   fastest
       TimeSieveCache(ttlResolution: 1)  23,692.53  0.0354  1.2311  0.0429  0.0434  0.0594  0.0632  0.2167  ±0.85%    11648
       TimeSieveCache                    16,574.73  0.0549  1.4950  0.0612  0.0607  0.0762  0.0866  0.2155  ±0.96%     8166
       LruCache                          20,265.52  0.0431  2.7540  0.0621  0.0493  0.0947  1.5452  2.4907  ±5.87%     8054
       TimeLruCache                      15,681.95  0.0590  1.2786  0.0643  0.0643  0.0779  0.0833  0.1187  ±0.71%     7777   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3767ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3767ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        7,318.04  0.1157  1.6160  0.1386  0.1428  0.1835  0.1897  0.3356  ±0.86%     3608   fastest
       TimeSieveCache(ttlResolution: 1)  6,261.59  0.1384  1.3328  0.1616  0.1625  0.2438  0.2817  0.3278  ±0.74%     3095
       TimeSieveCache                    3,164.95  0.3029  3.6766  0.3194  0.3171  0.4201  0.4634  0.9491  ±1.43%     1566
       LruCache                          3,419.71  0.2715  4.0273  0.3394  0.2907  3.4590  3.6716  3.9444  ±6.04%     1474
       TimeLruCache                      2,537.46  0.3813  1.5337  0.3954  0.3946  0.4660  0.5407  0.6036  ±0.51%     1265   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2297ms
   ✓ SieveCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.peek() - 1000 items / maxSize: 1000 2297ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      301,091.13  0.0030  0.1097  0.0033  0.0034  0.0037  0.0040  0.0080  ±0.08%   149833   fastest
       lru-cache@11.6.3.peek()  154,203.45  0.0062  0.0506  0.0065  0.0065  0.0072  0.0073  0.0143  ±0.06%    76924
       quick-lru@8.0.0.peek()    39,124.66  0.0248  0.2439  0.0257  0.0256  0.0302  0.0334  0.0443  ±0.17%    19493   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2285ms
   ✓ SieveCache.set() 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 1000 2285ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      141,163.10  0.0057  0.1436  0.0071  0.0071  0.0079  0.0090  0.0157  ±0.10%    70336   fastest
       quick-lru@8.0.0.set()    95,292.90  0.0097  0.2182  0.0107  0.0106  0.0139  0.0173  0.0889  ±0.35%    46675
       lru-cache@11.6.3.set()   35,981.42  0.0266  0.0851  0.0278  0.0280  0.0315  0.0350  0.0453  ±0.07%    17964   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2269ms
   ✓ SieveCache iterator - 1000 items (1)
     ✓ SieveCache iterator - 1000 items 2269ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      54,290.73  0.0168  0.5575  0.0191  0.0184  0.0436  0.0671  0.1302  ±0.53%    26159   fastest
       lru-cache@11.6.3 - forEach  22,485.68  0.0408  0.1690  0.0448  0.0450  0.0598  0.0893  0.1369  ±0.24%    11163
       quick-lru@8.0.0 - forEach   20,458.97  0.0456  0.2083  0.0493  0.0490  0.0671  0.1138  0.1461  ±0.28%    10139   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4538ms
   ✓ SieveCache.set() 1000 items / maxSize: 500 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 500 4537ms
       name                                              hz     min      max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                         40,635.09  0.0209   2.6390  0.0258  0.0253  0.0346  0.0384  0.1547  ±2.29%    19372   fastest
       quick-lru@8.0.0.set()                      36,849.87  0.0248   2.9317  0.0281  0.0279  0.0409  0.0447  0.0944  ±1.78%    17780
       @httpx/time-sieve(ttlResolution: 1).set()  31,125.07  0.0249  23.1735  0.0352  0.0341  0.0506  0.0593  0.1025  ±9.48%    14221
       @httpx/time-sieve.set()                    24,225.24  0.0342  23.3305  0.0441  0.0423  0.0592  0.0677  0.1222  ±9.12%    11413
       lru-cache@11.6.3.set(/with ttl/)           21,302.72  0.0423   2.8055  0.0486  0.0483  0.0619  0.0680  0.5843  ±1.98%    10282
       lru-cache@11.6.3.set()                     21,114.86  0.0410   3.1866  0.0486  0.0485  0.0610  0.0672  0.1943  ±1.61%    10279   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3806ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3805ms
       name                                      hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        321,476.03  0.0028  0.0712  0.0031  0.0032  0.0038  0.0039  0.0079  ±0.07%   159947   fastest
       TimeSieveCache(ttlResolution: 1)  194,329.52  0.0048  0.0988  0.0052  0.0052  0.0057  0.0060  0.0094  ±0.06%    96956
       LruCache                          120,872.86  0.0075  0.1030  0.0083  0.0085  0.0090  0.0092  0.0159  ±0.08%    60281
       TimeSieveCache                     49,646.79  0.0197  0.0717  0.0202  0.0200  0.0236  0.0254  0.0330  ±0.07%    24770
       TimeLruCache                       48,178.85  0.0203  0.1145  0.0208  0.0207  0.0243  0.0262  0.0332  ±0.07%    24050   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3804ms
   ✓ SieveCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.get() - 1000 items / maxSize: 1000 3803ms
       name                                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                         292,481.71  0.0029  0.0614  0.0034  0.0035  0.0040  0.0050  0.0087  ±0.07%   145147   fastest
       @httpx/time-sieve(ttlResolution: 1).get()  183,062.44  0.0051  0.0654  0.0055  0.0055  0.0062  0.0070  0.0111  ±0.07%    91232
       lru-cache@11.6.3.get()                      70,338.32  0.0133  0.1118  0.0143  0.0143  0.0182  0.0188  0.0243  ±0.08%    35073
       @httpx/time-sieve.get()                     49,303.29  0.0197  0.0828  0.0203  0.0201  0.0248  0.0258  0.0331  ±0.08%    24588
       quick-lru@8.0.0.get()                       30,057.22  0.0307  1.7236  0.0342  0.0335  0.0421  0.0445  0.0859  ±1.48%    14618   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3777ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3773ms
       name                                     hz     min      max    mean     p75     p99    p995    p999      rme  samples
       TimeSieveCache(ttlResolution: 1)  35,759.30  0.0222   2.3258  0.0292  0.0295  0.0410  0.0480  0.1765   ±1.47%    17138   fastest
       SieveCache                        37,731.89  0.0210  40.0376  0.0301  0.0284  0.0430  0.0525  0.1463  ±15.77%    16619
       LruCache                          33,883.40  0.0242   2.4165  0.0355  0.0297  0.1540  0.1913  0.8272   ±2.82%    14073
       TimeSieveCache                    27,749.62  0.0320   2.5122  0.0374  0.0377  0.0486  0.0554  0.5064   ±1.87%    13358
       TimeLruCache                      20,432.49  0.0416  10.7398  0.0520  0.0518  0.0900  0.1624  0.2771   ±4.67%     9614   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3769ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3768ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        6,477.26  0.1409  2.4700  0.1562  0.1573  0.1885  0.2715  0.6594  ±1.07%     3201   fastest
       TimeSieveCache(ttlResolution: 1)  5,698.41  0.1642  2.9207  0.1788  0.1784  0.2123  0.3019  1.1352  ±1.61%     2797
       LruCache                          4,407.00  0.1985  3.1600  0.2462  0.2320  0.7046  1.1183  2.1869  ±2.53%     2031
       TimeSieveCache                    3,709.46  0.2561  1.2985  0.2714  0.2703  0.3911  0.4203  0.7601  ±0.59%     1843
       TimeLruCache                      2,890.04  0.3264  2.6498  0.3496  0.3486  0.4750  0.4959  1.3983  ±1.13%     1431   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2289ms
   ✓ SieveCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.peek() - 1000 items / maxSize: 1000 2288ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      327,736.37  0.0026  0.0691  0.0031  0.0032  0.0035  0.0036  0.0079  ±0.07%   162617   fastest
       lru-cache@11.6.3.peek()   82,334.09  0.0112  0.6519  0.0124  0.0123  0.0153  0.0176  0.0270  ±0.85%    40323
       quick-lru@8.0.0.peek()    51,283.60  0.0191  0.1302  0.0195  0.0193  0.0229  0.0255  0.0328  ±0.08%    25586   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2281ms
   ✓ SieveCache.set() 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 1000 2280ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      160,455.11  0.0058  0.0495  0.0062  0.0063  0.0069  0.0073  0.0142  ±0.06%    80002   fastest
       quick-lru@8.0.0.set()    81,918.87  0.0111  1.0383  0.0128  0.0122  0.0174  0.0196  0.0458  ±1.48%    39190
       lru-cache@11.6.3.set()   33,506.60  0.0285  0.2020  0.0299  0.0298  0.0357  0.0411  0.0649  ±0.14%    16703   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2276ms
   ✓ SieveCache iterator - 1000 items (1)
     ✓ SieveCache iterator - 1000 items 2275ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      121,974.57  0.0072  0.6174  0.0085  0.0084  0.0110  0.0120  0.0235  ±1.05%    59002   fastest
       lru-cache@11.6.3 - forEach   45,338.57  0.0204  0.7109  0.0224  0.0223  0.0268  0.0290  0.0441  ±0.80%    22307
       quick-lru@8.0.0 - forEach    33,097.21  0.0282  0.7687  0.0306  0.0305  0.0365  0.0400  0.0609  ±0.76%    16318   slowest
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
| `import { TimeSieveCache } from '@httpx/sieve'` |      ~ 1.14KB |

## Support

Node 22.15+, Bun, Deno, Cloudflare Workers and modern browsers (ES2024). ESM only.

## License

MIT
