# @httpx/md5

[![npm](https://img.shields.io/npm/v/@httpx/md5?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/md5) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/md5/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-md5-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fmd5) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/md5/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E91%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/md5?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/md5) [![license](https://img.shields.io/npm/l/@httpx/md5?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

One of the fastest md5 hash function, for short and long strings, files and streams. ~1.3Kb in browser usage.

Automatically uses the native crypto module on node, bun for the best performance.

## Install

```bash
npm install @httpx/md5
yarn add @httpx/md5
pnpm add @httpx/md5
```

## Features

- 🖖&nbsp; RFC1321 / NodeJs compatible md5 hashes with unicode support.
- 🚀&nbsp; [Fast](#benchmarks) pure js hash (1.4x-3.6x faster than [spark-md5](https://www.npmjs.com/package/spark-md5), 3.5x-5x faster than [md5](https://www.npmjs.com/package/md5)).
- ✨&nbsp; Use native crypto module on nodejs and bun (ultra fast).
- 🧩&nbsp; [Chunked hashing](#chunked-hashing) for files and streams, with a [resumable](#resumable-hashing) variant.
- 📐&nbsp; Lightweight for browsers usage ([~1.3Kb](#bundle-size))
- 🛡️&nbsp; Tested on [node 20-25, bun, browser, cloudflare workers and runtime/edge](#compatibility).

## Documentation

```ts
import { md5 } from "@httpx/md5";

const hash = md5("Hello: 🌍🚀✨🦄");

// Hexadecimal RFC1321 / NodeJs string
// '8f11a08695d43b4f737a9706dffbf208'
```

### Chunked hashing

To hash bytes received in chunks (files, uploads, streams), create a hasher and feed it `Uint8Array` chunks. The hash is the same as hashing all the bytes at once. On node and bun, the native `node:crypto` module is used.

```ts
import { createMd5Hasher } from "@httpx/md5";

const hasher = createMd5Hasher();
hasher.update(new Uint8Array([1, 2])).update(new Uint8Array([3]));

hasher.digest(); // '5289df737df57326fcdd22597afb1fac'
```

- `digest()` doesn't reset the hasher: more bytes can be added afterwards.
- `update()` only accepts a `Uint8Array` (or a node `Buffer`). To hash text, encode it first: `new TextEncoder().encode(text)`, or pipe a stream through a `TextEncoderStream`.

`md5FromChunks` hashes every chunk of an array, a (async) generator, a node stream or a web `ReadableStream`:

```ts
import { md5FromChunks } from "@httpx/md5";

const hash = await md5FromChunks(file.stream()); // browser File or Blob
const hash2 = await md5FromChunks((await fetch(url)).body!);
const hash3 = await md5FromChunks(createReadStream("file.bin")); // node
```

### Resumable hashing

`createResumableMd5Hasher` can save its progress, to continue later in another request, worker or process. Useful for chunked or resumable uploads.

```ts
import { createResumableMd5Hasher } from "@httpx/md5";

const hasher = createResumableMd5Hasher();
hasher.update(firstPart);
const state = hasher.exportState(); // Uint8Array of 24 to 87 bytes

// later, maybe elsewhere
const resumed = createResumableMd5Hasher(state);
resumed.update(secondPart);
resumed.digest(); // same as the md5 of firstPart + secondPart
```

- The state format is stable across versions and runtimes. Store it as is, or encode it, ie: in base64.
- An invalid state throws a `TypeError`.
- It's pure javascript on all runtimes: `node:crypto` can't export its state. Prefer `createMd5Hasher` when you don't need to resume.

## Considerations

MD5 is a non-cryptographic hash function that produces a 128-bit (16-byte) value. More modern hash function exists nowadays and should be preferred (xxhash, rapidhash...). However, I (the author) had a requirement to use it in many runtimes (edge, cloudflare, node and the browser) to compute hashes for millions of relatively small strings. This library is aimed at this use case. Please check alternatives if it doesn't fit your scenario.

## Comparison with other libraries

[spark-md5](https://www.npmjs.com/package/spark-md5) implementation, but relies on some deprecated APIs (such as [unescape](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/unescape)).

The pure js version of this library is 1.4x (ascii) to 3.6x (unicode) faster on 690 chars strings. On node, bun and edge runtimes, the native crypto is transparently used thanks to a more modern packaging, which gives another speed boost.

[npm:md5](https://www.npmjs.com/package/md5) is the most popular library (3.5x-5x slower than this one) and also much bigger.

[hash-wasm](https://www.npmjs.com/package/hash-wasm) is asynchronous and uses WebAssembly which defeats a bit the performance for small strings. Working with edge, cloudflare workers, bun and runtime/edge is not always easy to set up.

## Benchmarks

Measured on an Apple M5 Pro, with 10,000 strings of 690 characters (`pnpm bench`).

Compared to v1.2, the pure js `md5()` hashes ascii strings up to 64 characters at about the same speed. Longer or unicode strings are encoded to utf-8 bytes first, which is up to 15x faster (the longer, the faster).

### Node 26.15

```plain
 ✓ |bench| bench/compare-md5-unicode.bench.ts > @httpx/md5 compared > md5 - 690 chars x 10000 6833ms
   name                                             hz      min      max     mean      p75      p99     p995     p999     rme  samples
   httpx/md5     - 690 chars x 10000 - nodejs  59.7705  15.8002  24.4792  16.8960  16.6758  24.2880  24.3836  24.4600  ±2.97%       60   fastest
   npm:hash-wasm - 690 chars x 10000           49.2954  19.8880  21.7912  20.2951  20.3444  21.7504  21.7708  21.7871  ±0.63%       50
   httpx/md5     - 690 chars x 10000 - purejs  40.1971  24.2326  31.2973  24.9194  24.9045  29.3678  30.3325  31.1043  ±1.44%       41
   npm:spark-md5 - 690 chars x 10000           11.1305  85.3232   103.70  90.1270  93.0888   102.67   103.18   103.60  ±3.85%       12
   npm:md5       - 690 chars x 10000            8.0026   123.77   125.80   124.96   125.33   125.77   125.78   125.79  ±0.36%        9   slowest
 ✓ |bench| bench/compare-md5-ascii.bench.ts > @httpx/md5 compared > md5 - 690 ascii chars x 10000 6547ms
   name                                                   hz      min      max     mean      p75      p99     p995     p999     rme  samples
   httpx/md5     - 690 ascii chars x 10000 - nodejs  85.1704  10.9991  26.5453  12.0610  11.6277  22.7333  24.6393  26.1641  ±4.78%       83   fastest
   npm:hash-wasm - 690 ascii chars x 10000           68.2148  14.3915  15.4550  14.6629  14.7258  15.3398  15.3974  15.4435  ±0.37%       69
   httpx/md5     - 690 ascii chars x 10000 - purejs  54.5325  17.9808  19.2413  18.3407  18.4484  19.0830  19.1621  19.2255  ±0.35%       55
   npm:spark-md5 - 690 ascii chars x 10000           39.2020  24.5946  28.0149  25.5283  25.6953  27.6484  27.8317  27.9783  ±0.91%       40
   npm:md5       - 690 ascii chars x 10000           11.9945  82.5643  84.3034  83.3740  83.6000  84.2503  84.2768  84.2981  ±0.36%       12   slowest
```

### Bun 1.5

```plain
 ✓ |bench| bench/compare-md5-unicode.bench.ts > @httpx/md5 compared > md5 - 690 chars x 10000 6763ms
   name                                             hz      min      max     mean      p75      p99     p995     p999     rme  samples
   httpx/md5     - 690 chars x 10000 - bun     69.8690  13.8908  19.6818  14.3379  14.3723  16.5708  18.1263  19.3707  ±1.16%       70   fastest
   npm:hash-wasm - 690 chars x 10000           44.8731  21.2178  29.4225  22.3696  22.4361  28.3055  28.8640  29.3108  ±2.06%       45
   httpx/md5     - 690 chars x 10000 - purejs  38.3574  25.5438  27.0748  26.0780  26.3586  27.0671  27.0709  27.0740  ±0.56%       39
   npm:spark-md5 - 690 chars x 10000           11.7089  81.5925  98.0857  85.6492  86.2565  97.4060  97.7458  98.0177  ±3.69%       12
   npm:md5       - 690 chars x 10000           10.3341  93.9439   103.48  96.8351  97.6045   103.08   103.28   103.44  ±1.90%       11   slowest
 ✓ |bench| bench/compare-md5-ascii.bench.ts > @httpx/md5 compared > md5 - 690 ascii chars x 10000 6575ms
   name                                                   hz      min      max     mean      p75      p99     p995     p999     rme  samples
   httpx/md5     - 690 ascii chars x 10000 - bun      100.26   9.6188  12.1581   9.9830  10.1016  10.7702  11.4642  12.0193  ±0.62%      101   fastest
   npm:hash-wasm - 690 ascii chars x 10000           59.9936  15.6775  19.5074  16.7097  16.9213  19.0945  19.3010  19.4661  ±1.34%       60
   httpx/md5     - 690 ascii chars x 10000 - purejs  52.1864  18.6655  20.4101  19.1709  19.4142  20.1989  20.3045  20.3890  ±0.60%       53
   npm:spark-md5 - 690 ascii chars x 10000           23.1567  40.8192  45.6228  43.2053  43.8153  45.2776  45.4502  45.5883  ±0.96%       24
   npm:md5       - 690 ascii chars x 10000           14.7869  65.8438  69.9228  67.6478  68.5340  69.7947  69.8588  69.9100  ±0.99%       15   slowest
```

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/md5/.size-limit.ts)

| Scenario (esm)                                          | Size (brotli) |
| ------------------------------------------------------- | ------------: |
| `import { md5 } from '@httpx/md5'`                      |       ~ 1270B |
| `import { createMd5Hasher } from '@httpx/md5'`          |       ~ 1500B |
| `import { md5FromChunks } from '@httpx/md5'`            |       ~ 1600B |
| `import { createResumableMd5Hasher } from '@httpx/md5'` |       ~ 1500B |
| `import { md5 } from '@httpx/md5/nodejs'`               |        ~ 115B |
| `import { createMd5Hasher } from '@httpx/md5/nodejs'`   |        ~ 150B |

On node, bun and deno, `@httpx/md5` resolves to `@httpx/md5/nodejs`.

## Upgrade

> Refer to the [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/md5/UPGRADE.md) for detailed information.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | Node 22.15+. CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 91%](https://browserslist.dev/?q=PiAwLjE1JSwgbGFzdCAyIHZlcnNpb25zLCBmaXJlZm94ID4gMTIxLCBub3QgZGVhZCwgbm90IGlvcyA8IDE2LjQsIG5vdCBjaHJvbWUgPCAxMTE%3D) on 12/2026. [> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111](https://github.com/belgattitude/httpx/blob/main/packages/md5/.browserslistrc) |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2023 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

## Credits

- The [spark-md5](https://github.com/satazor/js-spark-md5) on which most functions have been ported from.
- Joseph Myers for the [underlying approach](http://www.myersdaily.org/joseph/javascript/md5-text.html).

## Contributors

Contributions are welcome. Have a look to the [CONTRIBUTING](https://github.com/belgattitude/httpx/blob/main/CONTRIBUTING.md) document.

## Sponsors

[Sponsorship](https://github.com/sponsors/belgattitude) or a [coffee](https://ko-fi.com/belgattitude) highly appreciated.

### Special thanks to

<table>
  <tr>
    <td>
      <a href="https://www.jetbrains.com/?ref=belgattitude" target="_blank">
         <img width="65" src="https://asset.brandfetch.io/idarKiKkI-/id53SttZhi.jpeg" alt="Jetbrains logo" />
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://www.jetbrains.com/?ref=belgattitude" target="_blank">JetBrains</a>
    </td>
   </tr>
</table>

## License

MIT © [Sébastien Vanvelthem](https://github.com/belgattitude) and contributors.
