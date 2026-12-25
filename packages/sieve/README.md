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

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4524ms
   ✓ SieveCache.set() 1000 items / maxSize: 500 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 500 4524ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                         34,794.69  0.0233  1.5857  0.0296  0.0295  0.0477  0.0495  0.0589  ±1.22%    16920   fastest
       quick-lru@8.0.0.set()                      32,325.31  0.0286  0.1992  0.0313  0.0316  0.0409  0.0539  0.1296  ±0.30%    15972
       lru-cache@11.6.6.set()                     19,197.87  0.0459  1.2307  0.0528  0.0534  0.0687  0.0755  0.1043  ±0.81%     9479
       lru-cache@11.6.6.set(/with ttl/)           19,161.06  0.0461  1.2712  0.0529  0.0533  0.0689  0.0786  0.2056  ±0.84%     9448
       @httpx/time-sieve.set()                    18,394.01  0.0476  1.1857  0.0551  0.0557  0.0715  0.0777  0.1102  ±0.79%     9074
       @httpx/time-sieve(ttlResolution: 1).set()  18,301.77  0.0481  1.1664  0.0554  0.0557  0.0759  0.0819  0.1991  ±0.69%     9025   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3764ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3763ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        7,459.78  0.1120  1.4103  0.1358  0.1386  0.1852  0.1944  0.3064  ±0.76%     3683   fastest
       TimeSieveCache(ttlResolution: 1)  5,328.47  0.1700  1.3664  0.1889  0.1912  0.2527  0.2750  0.3517  ±0.55%     2647
       TimeLruCache                      3,298.77  0.2782  1.5482  0.3051  0.3077  0.3685  0.3832  0.9043  ±0.72%     1639
       TimeSieveCache                    3,268.35  0.2851  3.0477  0.3100  0.3106  0.3757  0.4397  1.8079  ±1.43%     1613
       LruCache                          3,493.87  0.2544  4.2826  0.3299  0.2862  3.3129  3.4776  3.7178  ±5.72%     1516   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3774ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3773ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        33,302.15  0.0254  1.4078  0.0308  0.0306  0.0506  0.0524  0.0624  ±1.11%    16224   fastest
       TimeLruCache                      18,094.95  0.0489  1.4740  0.0558  0.0562  0.0712  0.0790  0.0895  ±0.74%     8959
       TimeSieveCache(ttlResolution: 1)  17,282.60  0.0494  1.3849  0.0588  0.0589  0.0816  0.0961  0.1904  ±0.89%     8498
       TimeSieveCache                    17,130.33  0.0506  1.4367  0.0597  0.0597  0.0921  0.1019  0.2329  ±0.99%     8380
       LruCache                          20,565.10  0.0405  2.7998  0.0609  0.0490  0.0937  1.4732  2.5038  ±5.73%     8217   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3814ms
   ✓ SieveCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.get() - 1000 items / maxSize: 1000 3813ms
       name                                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                         278,831.25  0.0032  0.0471  0.0036  0.0037  0.0045  0.0047  0.0120  ±0.08%   138461   fastest
       @httpx/time-sieve(ttlResolution: 1).get()  193,811.51  0.0047  0.0936  0.0052  0.0053  0.0065  0.0068  0.0457  ±0.21%    95473
       lru-cache@11.6.6.get()                     128,171.38  0.0069  0.0383  0.0078  0.0080  0.0098  0.0112  0.0198  ±0.08%    63758
       @httpx/time-sieve.get()                     39,679.94  0.0237  0.1278  0.0254  0.0258  0.0333  0.0378  0.0744  ±0.17%    19708
       quick-lru@8.0.0.get()                       23,736.35  0.0383  0.1670  0.0425  0.0430  0.0563  0.0696  0.1233  ±0.23%    11775   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3819ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3818ms
       name                                      hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        250,798.90  0.0036  0.0478  0.0040  0.0041  0.0049  0.0052  0.0124  ±0.08%   124592   fastest
       TimeSieveCache(ttlResolution: 1)  178,713.33  0.0050  0.0730  0.0057  0.0057  0.0070  0.0076  0.0465  ±0.20%    88104
       TimeLruCache                      111,379.71  0.0082  0.0385  0.0090  0.0092  0.0115  0.0139  0.0242  ±0.09%    55339
       LruCache                          102,678.66  0.0088  0.1049  0.0098  0.0100  0.0124  0.0146  0.0273  ±0.11%    51022
       TimeSieveCache                     37,983.20  0.0242  0.1878  0.0265  0.0270  0.0355  0.0411  0.0809  ±0.20%    18849   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2268ms
   ✓ SieveCache iterator - 1000 items (1)
     ✓ SieveCache iterator - 1000 items 2268ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      57,952.34  0.0157  0.0964  0.0176  0.0175  0.0268  0.0623  0.0713  ±0.29%    28437   fastest
       lru-cache@11.6.6 - forEach  24,153.60  0.0371  0.1531  0.0418  0.0423  0.0611  0.0908  0.1083  ±0.23%    11972
       quick-lru@8.0.0 - forEach   20,803.84  0.0440  0.2662  0.0485  0.0488  0.0703  0.1007  0.1128  ±0.24%    10320   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2282ms
   ✓ SieveCache.set() 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 1000 2281ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      146,994.84  0.0058  0.0365  0.0068  0.0070  0.0085  0.0090  0.0174  ±0.08%    73110   fastest
       quick-lru@8.0.0.set()    97,627.29  0.0091  0.1280  0.0105  0.0105  0.0134  0.0190  0.0766  ±0.31%    47826
       lru-cache@11.6.6.set()   36,465.74  0.0251  0.0783  0.0275  0.0282  0.0353  0.0382  0.0500  ±0.11%    18153   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2301ms
   ✓ SieveCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.peek() - 1000 items / maxSize: 1000 2301ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      300,627.70  0.0028  0.0453  0.0033  0.0034  0.0041  0.0043  0.0109  ±0.08%   149296   fastest
       lru-cache@11.6.6.peek()  149,428.64  0.0062  0.0410  0.0067  0.0068  0.0083  0.0088  0.0180  ±0.08%    74332
       quick-lru@8.0.0.peek()    39,795.12  0.0233  0.1440  0.0253  0.0258  0.0330  0.0356  0.0510  ±0.15%    19789   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4526ms
   ✓ SieveCache.set() 1000 items / maxSize: 500 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 500 4525ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                         41,562.73  0.0198  2.5350  0.0255  0.0246  0.0355  0.0423  0.4822  ±2.38%    19628   fastest
       quick-lru@8.0.0.set()                      39,804.09  0.0232  2.3514  0.0261  0.0258  0.0343  0.0389  0.1760  ±1.59%    19138
       @httpx/time-sieve(ttlResolution: 1).set()  24,216.16  0.0355  2.7274  0.0430  0.0428  0.0564  0.0660  0.4892  ±1.94%    11640
       @httpx/time-sieve.set()                    24,005.23  0.0353  2.5123  0.0432  0.0433  0.0558  0.0647  0.1986  ±1.74%    11601
       lru-cache@11.6.6.set()                     22,349.63  0.0387  2.4010  0.0463  0.0464  0.0627  0.0724  0.4840  ±1.64%    10800
       lru-cache@11.6.6.set(/with ttl/)           21,588.33  0.0405  2.3529  0.0482  0.0477  0.0656  0.0734  0.6206  ±1.92%    10368   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3808ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3807ms
       name                                      hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        318,450.89  0.0026  0.0288  0.0032  0.0035  0.0040  0.0045  0.0104  ±0.09%   156893   fastest
       TimeSieveCache(ttlResolution: 1)  200,991.70  0.0045  0.0311  0.0050  0.0051  0.0062  0.0064  0.0135  ±0.07%    99963
       LruCache                          136,799.03  0.0067  0.0579  0.0073  0.0075  0.0093  0.0097  0.0196  ±0.08%    68041
       TimeLruCache                      125,008.14  0.0072  0.0384  0.0080  0.0082  0.0101  0.0117  0.0212  ±0.08%    62174
       TimeSieveCache                     52,788.96  0.0183  0.0635  0.0190  0.0186  0.0261  0.0279  0.0392  ±0.10%    26259   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3804ms
   ✓ SieveCache.get() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.get() - 1000 items / maxSize: 1000 3803ms
       name                                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                         304,424.38  0.0026  0.0299  0.0033  0.0035  0.0041  0.0045  0.0110  ±0.08%   150533   fastest
       @httpx/time-sieve(ttlResolution: 1).get()  184,938.75  0.0048  0.1430  0.0054  0.0056  0.0066  0.0071  0.0145  ±0.10%    91869
       lru-cache@11.6.6.get()                      73,842.73  0.0123  0.1022  0.0136  0.0138  0.0197  0.0221  0.0347  ±0.11%    36698
       @httpx/time-sieve.get()                     52,885.27  0.0183  0.0462  0.0190  0.0186  0.0264  0.0290  0.0386  ±0.11%    26306
       quick-lru@8.0.0.get()                       31,164.85  0.0288  1.0765  0.0329  0.0327  0.0441  0.0507  0.1620  ±1.11%    15206   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3774ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3773ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        41,900.46  0.0197  2.5055  0.0252  0.0243  0.0344  0.0393  0.4911  ±2.32%    19814   fastest
       LruCache                          35,917.29  0.0217  2.5844  0.0331  0.0268  0.1138  0.1350  0.6897  ±2.75%    15124
       TimeSieveCache                    24,066.75  0.0357  2.2695  0.0431  0.0429  0.0570  0.0672  0.1961  ±1.75%    11608
       TimeSieveCache(ttlResolution: 1)  23,932.69  0.0357  2.5894  0.0431  0.0432  0.0556  0.0663  0.2910  ±1.58%    11593
       TimeLruCache                      22,225.73  0.0389  2.4903  0.0466  0.0465  0.0606  0.0697  0.2184  ±1.87%    10723   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3768ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3767ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       SieveCache                        6,622.85  0.1334  2.3303  0.1537  0.1539  0.2744  0.2939  0.7988  ±1.14%     3253   fastest
       TimeSieveCache(ttlResolution: 1)  5,480.62  0.1653  2.3496  0.1851  0.1855  0.3074  0.3287  0.8686  ±1.09%     2701
       LruCache                          4,521.88  0.1845  2.7254  0.2363  0.2275  0.5462  0.7990  2.3011  ±2.19%     2117
       TimeSieveCache                    3,836.64  0.2395  2.6276  0.2640  0.2646  0.3875  0.4137  0.8307  ±1.08%     1895
       TimeLruCache                      3,519.10  0.2559  2.4841  0.2888  0.2890  0.4238  0.4460  1.3072  ±1.22%     1732   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2287ms
   ✓ SieveCache.peek() - 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.peek() - 1000 items / maxSize: 1000 2286ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      330,129.69  0.0025  0.0308  0.0031  0.0031  0.0038  0.0040  0.0104  ±0.08%   163873   fastest
       lru-cache@11.6.6.peek()   82,172.95  0.0105  0.7190  0.0124  0.0125  0.0160  0.0186  0.0332  ±0.80%    40204
       quick-lru@8.0.0.peek()    54,332.29  0.0177  0.0615  0.0185  0.0181  0.0255  0.0273  0.0378  ±0.11%    27026   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2280ms
   ✓ SieveCache.set() 1000 items / maxSize: 1000 (1)
     ✓ SieveCache.set() 1000 items / maxSize: 1000 2279ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      165,920.97  0.0054  0.0447  0.0061  0.0062  0.0075  0.0079  0.0161  ±0.08%    82495   fastest
       quick-lru@8.0.0.set()    83,767.29  0.0105  0.8753  0.0124  0.0121  0.0175  0.0200  0.0394  ±1.27%    40276
       lru-cache@11.6.6.set()   34,939.35  0.0267  0.0799  0.0287  0.0294  0.0365  0.0389  0.0511  ±0.10%    17407   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2276ms
   ✓ SieveCache iterator - 1000 items (1)
     ✓ SieveCache iterator - 1000 items 2275ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      125,865.23  0.0067  0.5987  0.0082  0.0082  0.0110  0.0134  0.0217  ±0.94%    61010   fastest
       lru-cache@11.6.6 - forEach   45,983.60  0.0190  0.7587  0.0222  0.0220  0.0313  0.0360  0.0540  ±0.82%    22511
       quick-lru@8.0.0 - forEach    34,637.79  0.0265  0.5796  0.0293  0.0295  0.0376  0.0409  0.0585  ±0.66%    17065   slowest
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

Node 22.15+, Bun, Deno, Cloudflare Workers and modern browsers (ES2023). ESM only.

## License

MIT
