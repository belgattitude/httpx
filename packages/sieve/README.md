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

With the default `clockCacheMs: false`, `get()` and `has()` remove expired items and call `onEviction`; `peek()` returns `undefined` but leaves an expired item in the cache. `expiresIn()` also returns `undefined` without removing it. Iteration doesn't check expiry and may still yield expired items. With clock caching enabled, expiry checks can use a stale time until the timer runs, or longer while the event loop is blocked.

### Options

| Option | Cache | Description |
| --- | --- | --- |
| `maxSize` | both | Maximum number of items (positive integer) |
| `touchOnHas` | both | Mark items as visited on `has()` (default `false`) |
| `onEviction` | both | `(key, value) => void`, evicted or expired items |
| `defaultTTL` | `TimeSieveCache` | Default time to live in ms |
| `maxTTL` | `TimeSieveCache` | Upper bound for any ttl |
| `clockCacheMs` | `TimeSieveCache` | How long the time is reused, in whole ms from 1 to 10, or `false` (default) to read the clock on every expiry check. Faster when reused, but expired items can be returned until the timer runs. Ignored in the Cloudflare Workers build |

The ttl clock is `performance.now()` when available, otherwise `Date.now()`. System clock adjustments don't change expiry when the runtime provides an independent performance clock; the `Date.now()` fallback follows those adjustments, which can expire items early or keep them longer. Some performance clocks, including Node's on Linux, stop while the system is suspended, so suspended time may not count toward the ttl. `expiresAt()` converts the stored expiry to epoch time when called, so it can differ by a millisecond between calls and is subject to wall-clock adjustments.

The Cloudflare Workers build reads the clock on every expiry check because a timer is lost at the end of the request that created it. Wrangler selects this build through the `workerd` export condition; if another tool bundles your Worker, configure that condition too. In deployed Workers, `performance.now()` is not independent of `Date.now()`, so system clock adjustments can affect ttl expiry. See [Cloudflare's documentation](https://developers.cloudflare.com/workers/runtime-apis/web-standards/#performancetimeorigin-and-performancenow).

Iterating a cache (`for (const [key, value] of cache)`) yields items from the oldest to the newest.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

Same scenarios as [@httpx/lru](https://github.com/belgattitude/httpx/tree/main/packages/lru#benchmarks) (`compare/lru-cache`), plus a direct comparison with `@httpx/lru` (`compare/httpx-lru`).

`@httpx/time-sieve` and `@httpx/time-lru` are benchmark labels for TTL-enabled caches, not separate package import paths.

### Node 26.15.1

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4525ms
   ✓ @httpx/sieve.set() 1000 items / maxSize: 500 (1)
     ✓ @httpx/sieve.set() 1000 items / maxSize: 500 4524ms
       name                                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                        35,026.24  0.0230  1.6105  0.0295  0.0291  0.0515  0.0613  0.1079  ±1.31%    16923   fastest
       quick-lru@8.0.0.set()                     30,688.91  0.0286  0.2026  0.0330  0.0330  0.0426  0.0502  0.1291  ±0.31%    15152
       lru-cache@11.6.6.set(/with ttl/)          17,815.86  0.0490  1.2733  0.0569  0.0569  0.0711  0.0777  0.2309  ±0.86%     8787
       lru-cache@11.6.6.set()                    17,603.11  0.0476  1.1990  0.0574  0.0587  0.0717  0.0768  0.1093  ±0.67%     8710
       @httpx/time-sieve.set()                   12,084.35  0.0680  1.3804  0.0837  0.0860  0.1032  0.1094  0.1353  ±0.73%     5977
       @httpx/time-sieve(clockCacheMs: 1).set()  11,879.14  0.0733  1.2924  0.0848  0.0856  0.1007  0.1048  0.1190  ±0.68%     5894   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3814ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3813ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve                       254,781.26  0.0035  0.1218  0.0040  0.0040  0.0054  0.0086  0.0098  ±0.10%   126116   fastest
       @httpx/time-sieve(clockCacheMs: 1)  183,427.22  0.0047  3.4153  0.0058  0.0054  0.0133  0.0194  0.0447  ±1.53%    86195
       @httpx/lru                         100,702.57  0.0090  0.0468  0.0100  0.0101  0.0144  0.0153  0.0248  ±0.09%    50059
       @httpx/time-sieve                   28,143.11  0.0325  0.0850  0.0356  0.0364  0.0429  0.0461  0.0558  ±0.10%    14028
       @httpx/time-lru                     27,264.58  0.0325  0.1661  0.0369  0.0373  0.0473  0.0519  0.0661  ±0.16%   13553   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3809ms
   ✓ @httpx/sieve.get() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/sieve.get() - 1000 items / maxSize: 1000 3809ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                        269,063.14  0.0032  0.0671  0.0038  0.0039  0.0049  0.0080  0.0098  ±0.09%   132978   fastest
       @httpx/time-sieve(clockCacheMs: 1).get()  211,782.17  0.0042  0.0464  0.0048  0.0048  0.0086  0.0096  0.0113  ±0.08%   104952
       lru-cache@11.6.6.get()                     92,753.33  0.0096  0.0695  0.0108  0.0110  0.0134  0.0139  0.0241  ±0.07%    46225
       @httpx/time-sieve.get()                    28,199.68  0.0322  0.0681  0.0356  0.0360  0.0448  0.0478  0.0549  ±0.11%   14044
       quick-lru@8.0.0.get()                      23,661.17  0.0385  0.1833  0.0426  0.0430  0.0541  0.0640  0.1490  ±0.26%    11736   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3778ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3777ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve                        32,688.16  0.0253  1.5164  0.0313  0.0313  0.0497  0.0530  0.0744  ±1.02%    15994   fastest
       @httpx/lru                          20,469.35  0.0408  2.7031  0.0608  0.0491  0.0924  1.3800  2.4726  ±5.73%     8221
       @httpx/time-lru                     14,981.03  0.0589  1.2033  0.0673  0.0682  0.0801  0.0865  0.0930  ±0.66%     7434
       @httpx/time-sieve(clockCacheMs: 1)  13,233.60  0.0644  1.3031  0.0764  0.0802  0.0953  0.0992  0.1240  ±0.71%     6542
       @httpx/time-sieve                   13,094.58  0.0640  1.4288  0.0774  0.0804  0.0968  0.1054  0.2233  ±0.75%   6462   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3766ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3765ms
       name                                   hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve                       6,716.09  0.1257  1.4343  0.1503  0.1549  0.1981  0.2084  0.3070  ±0.60%     3327   fastest
       @httpx/time-sieve(clockCacheMs: 1)  4,467.48  0.1958  1.4505  0.2258  0.2305  0.2863  0.3062  0.5356  ±0.63%     2215
       @httpx/lru                         2,935.40  0.2825  4.5706  0.3901  0.3465  3.5967  3.7952  4.2426  ±5.76%     1285
       @httpx/time-sieve                   2,105.04  0.4183  1.8828  0.4829  0.4823  0.9903  1.2216  1.7354  ±1.23%    1036
       @httpx/time-lru                     1,837.53  0.4977  1.7946  0.5460  0.5555  0.5996  0.6270  0.9433  ±0.56%    916   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2298ms
   ✓ @httpx/sieve.peek() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/sieve.peek() - 1000 items / maxSize: 1000 2298ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      316,178.04  0.0027  0.0643  0.0032  0.0033  0.0042  0.0073  0.0087  ±0.08%   156356   fastest
       lru-cache@11.6.6.peek()  153,028.11  0.0059  0.0597  0.0066  0.0066  0.0114  0.0119  0.0158  ±0.10%    75708
       quick-lru@8.0.0.peek()    39,135.09  0.0229  0.1833  0.0258  0.0259  0.0333  0.0356  0.0479  ±0.19%    19406   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2280ms
   ✓ @httpx/sieve.set() 1000 items / maxSize: 1000 (1)
     ✓ @httpx/sieve.set() 1000 items / maxSize: 1000 2280ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      141,882.63  0.0059  0.0668  0.0071  0.0071  0.0118  0.0123  0.0155  ±0.10%    70257   fastest
       quick-lru@8.0.0.set()    94,680.18  0.0092  0.2150  0.0108  0.0107  0.0159  0.0182  0.0845  ±0.34%    46235
       lru-cache@11.6.6.set()   36,030.74  0.0248  0.0679  0.0279  0.0283  0.0348  0.0364  0.0479  ±0.11%    17931   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2269ms
   ✓ @httpx/sieve iterator - 1000 items (1)
     ✓ @httpx/sieve iterator - 1000 items 2268ms
       name                               hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      56,695.05  0.0157  0.1156  0.0180  0.0177  0.0263  0.0624  0.0733  ±0.29%    27784   fastest
       lru-cache@11.6.6 - forEach  23,577.89  0.0362  0.1730  0.0428  0.0439  0.0611  0.0946  0.1211  ±0.24%    11687
       quick-lru@8.0.0 - forEach   20,332.66  0.0443  0.1701  0.0496  0.0498  0.0696  0.1044  0.1288  ±0.25%    10082   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/sieve

 ✓ |bench| bench/compare/lru-cache/eviction.bench.ts (1 test) 4527ms
   ✓ @httpx/sieve.set() 1000 items / maxSize: 500 (1)
     ✓ @httpx/sieve.set() 1000 items / maxSize: 500 4525ms
       name                                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()                        39,974.22  0.0201  2.4662  0.0266  0.0267  0.0371  0.0435  0.4173  ±2.42%    18789   fastest
       quick-lru@8.0.0.set()                     38,386.42  0.0234  2.4645  0.0272  0.0270  0.0370  0.0435  0.1801  ±1.69%    18370
       @httpx/time-sieve.set()                   21,184.72  0.0395  2.8042  0.0490  0.0495  0.0644  0.0750  0.1990  ±1.79%    10213
       @httpx/time-sieve(clockCacheMs: 1).set()  21,061.81  0.0399  2.4125  0.0491  0.0497  0.0642  0.0753  0.4600  ±1.54%    10189
       lru-cache@11.6.6.set()                    21,450.60  0.0384  4.1824  0.0486  0.0494  0.0681  0.0871  0.4048  ±2.05%    10296
       lru-cache@11.6.6.set(/with ttl/)          20,905.89  0.0396  2.4662  0.0498  0.0502  0.0668  0.0784  0.6035  ±1.86%    10035   slowest
 ✓ |bench| bench/compare/httpx-lru/get.bench.ts (1 test) 3805ms
   ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 (1)
     ✓ @httpx/sieve vs @httpx/lru: get() 1000 hits / maxSize 1000 3804ms
       name                                     hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve                       328,819.50  0.0026  0.0409  0.0031  0.0031  0.0041  0.0071  0.0087  ±0.09%   162281   fastest
       @httpx/time-sieve(clockCacheMs: 1)  194,560.92  0.0045  0.0714  0.0052  0.0052  0.0085  0.0093  0.0116  ±0.08%    96555
       @httpx/lru                         128,123.49  0.0068  0.1570  0.0079  0.0079  0.0116  0.0120  0.0167  ±0.11%    63594
       @httpx/time-sieve                   38,345.40  0.0231  0.0754  0.0262  0.0265  0.0329  0.0350  0.0409  ±0.11%   19089
       @httpx/time-lru                     36,348.76  0.0245  0.0848  0.0276  0.0278  0.0344  0.0366  0.0435  ±0.11%   18092   slowest
 ✓ |bench| bench/compare/lru-cache/get.bench.ts (1 test) 3803ms
   ✓ @httpx/sieve.get() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/sieve.get() - 1000 items / maxSize: 1000 3802ms
       name                                              hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.get()                        275,421.38  0.0030  0.1350  0.0037  0.0038  0.0048  0.0049  0.0079  ±0.09%   136572   fastest
       @httpx/time-sieve(clockCacheMs: 1).get()  188,004.51  0.0047  0.0490  0.0053  0.0055  0.0068  0.0071  0.0109  ±0.07%    93507
       lru-cache@11.6.6.get()                     79,836.94  0.0115  0.0343  0.0126  0.0126  0.0156  0.0164  0.0265  ±0.07%    39804
       @httpx/time-sieve.get()                    40,800.61  0.0229  0.0581  0.0246  0.0250  0.0314  0.0327  0.0434  ±0.10%   20316
       quick-lru@8.0.0.get()                      31,107.26  0.0286  1.2871  0.0330  0.0327  0.0425  0.0493  0.1338  ±1.21%    15157   slowest
 ✓ |bench| bench/compare/httpx-lru/mixed.bench.ts (1 test) 3769ms
   ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 (1)
     ✓ @httpx/sieve vs @httpx/lru: get(), set() on miss: 10000 skewed accesses over 2000 keys / maxSize 500 3768ms
       name                                   hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve                       6,610.14  0.1329  3.3863  0.1555  0.1546  0.2548  0.2831  1.4043  ±2.02%     3215   fastest
       @httpx/time-sieve(clockCacheMs: 1)  5,146.46  0.1716  2.3535  0.1969  0.1976  0.3024  0.3265  0.9188  ±1.06%     2540
       @httpx/lru                         4,343.07  0.1848  2.9142  0.2482  0.2406  0.6082  0.8583  2.7017  ±2.36%     2015
       @httpx/time-sieve                   3,123.65  0.2860  1.4633  0.3225  0.3256  0.4494  0.4672  0.8264  ±0.68%     1551
       @httpx/time-lru                     2,682.08  0.3342  2.9840  0.3773  0.3782  0.5095  0.5357  1.3199  ±1.23%   1326   slowest
 ✓ |bench| bench/compare/httpx-lru/eviction.bench.ts (1 test) 3773ms
   ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) (1)
     ✓ @httpx/sieve vs @httpx/lru: set() 1000 items / maxSize 500 (evicting) 3772ms
       name                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve                       41,118.22  0.0192  3.8877  0.0258  0.0251  0.0348  0.0408  0.1736  ±2.54%    19412   fastest
       @httpx/lru                         35,608.25  0.0219  2.7537  0.0335  0.0275  0.1172  0.1505  0.8698  ±3.01%    14943
       @httpx/time-sieve                   23,915.84  0.0350  2.4534  0.0433  0.0440  0.0581  0.0667  0.1966  ±1.62%    11558
       @httpx/time-sieve(clockCacheMs: 1)  23,905.45  0.0350  2.7238  0.0435  0.0440  0.0570  0.0646  0.4933  ±1.90%    11501
       @httpx/time-lru                     21,679.93  0.0384  2.3320  0.0476  0.0483  0.0626  0.0900  0.2080  ±1.50%   10496   slowest
 ✓ |bench| bench/compare/lru-cache/peek.bench.ts (1 test) 2288ms
   ✓ @httpx/sieve.peek() - 1000 items / maxSize: 1000 (1)
     ✓ @httpx/sieve.peek() - 1000 items / maxSize: 1000 2287ms
       name                             hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.peek()      330,439.50  0.0025  0.0242  0.0030  0.0031  0.0038  0.0039  0.0069  ±0.06%   164401   fastest
       lru-cache@11.6.6.peek()   81,489.76  0.0108  0.7151  0.0126  0.0125  0.0168  0.0180  0.0322  ±0.83%    39777
       quick-lru@8.0.0.peek()    53,247.68  0.0179  0.0550  0.0189  0.0195  0.0249  0.0262  0.0357  ±0.10%    26472   slowest
 ✓ |bench| bench/compare/lru-cache/set.bench.ts (1 test) 2279ms
   ✓ @httpx/sieve.set() 1000 items / maxSize: 1000 (1)
     ✓ @httpx/sieve.set() 1000 items / maxSize: 1000 2278ms
       name                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve.set()      165,925.49  0.0053  0.0515  0.0061  0.0062  0.0077  0.0097  0.0134  ±0.07%    82516   fastest
       quick-lru@8.0.0.set()    83,160.66  0.0106  1.0891  0.0125  0.0122  0.0161  0.0179  0.0366  ±1.43%    39904
       lru-cache@11.6.6.set()   35,690.64  0.0251  0.1055  0.0281  0.0285  0.0351  0.0365  0.0483  ±0.11%    17773   slowest
 ✓ |bench| bench/compare/lru-cache/iterate.bench.ts (1 test) 2275ms
   ✓ @httpx/sieve iterator - 1000 items (1)
     ✓ @httpx/sieve iterator - 1000 items 2274ms
       name                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
       @httpx/sieve - forEach      122,665.85  0.0068  0.6370  0.0085  0.0084  0.0130  0.0138  0.0225  ±1.03%    59002   fastest
       lru-cache@11.6.6 - forEach   46,286.11  0.0190  0.7354  0.0220  0.0219  0.0273  0.0295  0.0458  ±0.78%    22729
       quick-lru@8.0.0 - forEach    33,740.30  0.0263  0.6085  0.0301  0.0303  0.0378  0.0408  0.0603  ±0.67%    16607   slowest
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
