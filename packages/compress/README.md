# @httpx/compress

Lightweight compression helpers based on widely available [Compression Streams API](https://developer.mozilla.org/en-US/docs/Web/API/Compression_Streams_API). Works in node, bun, edge, cloudflare and browsers. Provides support for string encoding (base64 and base64-urlsafe).

[![npm](https://img.shields.io/npm/v/@httpx/compress?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/compress) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/compress/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-compress-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fcompress) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/compress/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=20%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browser&message=%3E96%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![size](https://img.shields.io/bundlephobia/minzip/@httpx/compress@latest?label=Max&style=for-the-badge&labelColor=444&color=informational)](https://bundlephobia.com/package/@httpx/compress@latest) [![downloads](https://img.shields.io/npm/dm/@httpx/compress?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/compress) [![license](https://img.shields.io/npm/l/@httpx/compress?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

## Install

```bash
$ npm install @httpx/compress
$ yarn add @httpx/compress
$ pnpm add @httpx/compress
```

## Features

- 👉&nbsp; Compress and decompress strings or Uint8Array.
- 🦄&nbsp; Support base64 encoding for strings (and base64-urlsafe).
- 📐&nbsp; Lightweight (starts at [~570B](#bundle-size))
- 🛡️&nbsp; Tested on [node 22-26, browser, bun, cloudflare workers and runtime/edge](#compatibility).
- 🙏&nbsp; Works cross-realms (workers, browser, bun, edge, node, cloudflare...)
- 🗝️&nbsp; Available in ESM.

## Documentation

👉 [Official website](https://belgattitude.github.io/httpx/compress) or [GitHub Readme](https://github.com/belgattitude/httpx/tree/main/packages/compress#readme)

## Quickstart

```typescript
import { Compressor, Decompressor } from "@httpx/compress";

const compressor = new Compressor("gzip");
const gzippedStr = await compressor.toEncodedString("Hello, World! 🦆", {
  encoding: "base64", // optional, 'base64' by default
});

const decompressor = new Decompressor("gzip");
const originalStr = await decompressor.fromEncodedString(gzippedStr);
```

## Api

### Compressor

| Method | Description |
| --- | --- |
| `toUint8Array()` | Compress a string or a Uint8Array to a binary [Uint8Array](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array). |
| `toEncodedString()` | Compress a string or a Uint8Array to a encoded string. |

### Decompressor

| Method | Description |
| --- | --- |
| `fromUint8Array()` | Decompresses a compressed Uint8Array to its original binary form. |
| `fromEncodedString()` | Compress a string or a Uint8Array to a encoded string. |

## Usage

### Compressor

#### toUint8Array

```typescript
import { Compressor } from "@httpx/compress";

const compressor = new Compressor("gzip"); // or 'deflate'
const longString = "Hello, World! 🦆".repeat(500_000);
const compressedUInt8 = await compressor.toUint8Array(longString);
```

#### toEncodedString

```typescript
import { Compressor } from "@httpx/compress";

const compressor = new Compressor("gzip"); // or 'deflate'
const longString = "Hello, World! 🦆".repeat(500_000);
const compressedString = await compressor.toEncodedString(longString, {
  // Optional.
  // Supported values: 'base64' (default), 'base64_urlsafe'
  encoding: "base64",
});
```

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:b97cb8f48cda8b4ef5dcf77076ae148d5226fc1540ffc321292640288dac5e88 -->

### Decompressor

All decompressors limit expanded output to **64 MiB per call** and reject results that exceed the limit. The limit counts bytes before text decoding, so it applies to both binary and encoded string inputs. Set a positive integer `maxOutputLength` (up to 2,147,483,647 bytes) in the constructor to use a different limit:

```typescript
const decompressor = new Decompressor("gzip", {
  maxOutputLength: 8 * 1024 * 1024,
});
```

`BrotliDecompressor` and `ZstdDecompressor` take the same options object as their first argument.

#### fromUint8Array

<!-- /coderabbit-ai-generated:v1 -->

```typescript
import { Decompressor } from "@httpx/compress";

const decompressor = new Decompressor("gzip"); // or 'deflate'
const decompressedUInt8 = await decompressor.fromUint8Array(compressedUInt8);
```

#### fromEncodedString

```typescript
import { Decompressor } from "@httpx/compress";

const decompressor = new Decompressor("gzip"); // or 'deflate'
const decompressedString =
  await decompressor.fromEncodedString(compressedString);
```

## Zstandard (opt-in)

`zstd` is **not** part of the main entry, which stays browser-safe. It lives in a separate subpath, `@httpx/compress/zstd`, and uses `CompressionStream('zstd')` when the runtime supports it (bun), otherwise `node:zlib` (node). When neither is available it throws `zstd is not supported in this runtime`.

The subpath is only exported for the `node`, `bun` and `deno` [conditions](https://nodejs.org/api/packages.html#conditional-exports), with no `default`. Bundling it for browsers, edge or workers therefore fails at resolve time instead of shipping code that breaks at runtime.

| Runtime | zstd |
| --- | --- |
| Node (with `node:zlib` zstd) | ✅ via `node:zlib` |
| Bun | ✅ via `CompressionStream` |
| Browsers, edge, cloudflare | ❌ cannot import this subpath (no `default` export condition), even if the runtime exposes `CompressionStream('zstd')` |

```typescript
import {
  isZstdSupported,
  ZstdCompressor,
  ZstdDecompressor,
} from "@httpx/compress/zstd";

if (await isZstdSupported()) {
  const compressed = await new ZstdCompressor().toEncodedString("Hello 🦆");
  const original = await new ZstdDecompressor().fromEncodedString(compressed);
}
```

`ZstdCompressor` accepts an optional compression level (integer, zstd default is 3, up to 22; out-of-range values are clamped to -131072..22). Setting it uses `node:zlib`, since `CompressionStream` has no options.

```typescript
const compressor = new ZstdCompressor({ level: 19 }); // smaller output, slower
```

`ZstdCompressor` and `ZstdDecompressor` expose the same methods as `Compressor` and `Decompressor`. Zstd payloads can only be decoded where zstd is supported, so use `isZstdSupported()` to fall back to `gzip` when the data must be portable.

## Brotli (opt-in)

`brotli` is **not** part of the main entry either. It lives in `@httpx/compress/brotli` and uses `CompressionStream('brotli')` when the runtime supports it (Node 24.7+, Bun, Deno), otherwise `node:zlib` (any supported Node version). Like zstd, the subpath is only exported for the `node`, `bun` and `deno` conditions, so bundling it for browsers, edge or workers fails at resolve time. Browsers other than Chromium-based ones support `CompressionStream('brotli')`, but cannot import this subpath.

```typescript
import {
  BrotliCompressor,
  BrotliDecompressor,
  isBrotliSupported,
} from "@httpx/compress/brotli";

if (await isBrotliSupported()) {
  const compressed = await new BrotliCompressor({ quality: 6 }).toEncodedString(
    "Hello 🦆"
  );
  const original = await new BrotliDecompressor().fromEncodedString(compressed);
}
```

`BrotliCompressor` accepts an optional `quality` (integer from 0 to 11, out-of-range values are clamped). Setting it uses `node:zlib`, since `CompressionStream` has no options.

> [!WARNING]
> Brotli's default quality is 11, which is very slow on Node (about 7 s for 9 MB, see the [benchmarks](./docs/benchmarks.md)). Set `quality` to 6 (a good general choice) unless the data is compressed once and read many times.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

### Node 26.15.1

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/compress

 ✓  bench  bench/compress-string.bench.ts (1 test) 8944ms
   ✓ Compressor (1)
     ✓ Compressor.toEncodedString 8943ms
       name                                                                                                 hz      min      max     mean      p75      p99     p995     p999     rme  samples
       Compressor('gzip').toEncodedString/base64 (original: 3.31 MB / compressed: 1.07 MB)             12.9856  75.0738  79.2510  77.0298  77.2841  79.2289  79.2399  79.2487  ±1.05%       13   fastest
       Compressor('gzip').toEncodedString/base64_urlsafe (original: 3.31 MB / compressed: 1.07 MB)     12.7577  75.9784  80.3606  78.4144  79.5110  80.3347  80.3477  80.3580  ±1.23%       13
       Compressor('deflate').toEncodedString/base64_urlsafe (original: 3.31 MB / compressed: 1.07 MB)  12.7217  75.6291  80.7430  78.6309  79.4720  80.6200  80.6815  80.7307  ±1.11%       13
       Compressor('deflate').toEncodedString/base64 (original: 3.31 MB / compressed: 1.07 MB)          12.6125  76.3373  82.6381  79.3212  79.6105  82.6007  82.6194  82.6343  ±1.33%       13   slowest
 ✓  bench  bench/decompress-string.bench.ts (1 test) 5063ms
   ✓ Decompressor (1)
     ✓ Decompressor.fromEncodedString 5063ms
       name                                                                                                     hz      min      max     mean      p75      p99     p995     p999     rme  samples
       Decompressor('gzip').fromEncodedString/base64 (compressed: 1.07 MB / original: 3.31 MB)             92.0752   9.5093  13.3304  10.9344  11.6167  12.7047  13.0176  13.2678  ±1.72%       92   fastest
       Decompressor('deflate').fromEncodedString/base64 (compressed: 1.07 MB / original: 3.31 MB)          89.5914   9.4245  13.2817  11.2002  11.5129  13.0637  13.1727  13.2599  ±1.23%       90
       Decompressor('deflate').fromEncodedString/base64_urlsafe (compressed: 1.07 MB / original: 3.31 MB)  78.4446  11.2830  15.4498  12.7765  12.9777  14.6186  15.0342  15.3667  ±1.07%       79
       Decompressor('gzip').fromEncodedString/base64_urlsafe (compressed: 1.07 MB / original: 3.31 MB)     73.4144  11.9657  16.5625  13.6586  13.8989  16.1173  16.3399  16.5179  ±1.26%       74   slowest
 ✓  bench  bench/compress-uint8array.bench.ts (1 test) 4605ms
   ✓ Compressor (1)
     ✓ Compressor.toUint8Array 4604ms
       name                                                                               hz      min      max     mean      p75      p99     p995     p999     rme  samples
       Compressor('deflate').toUint8Array (original: 3.31 MB / compressed: 1.07 MB)  13.1080  75.3787  77.2850  76.2933  76.7405  77.2612  77.2731  77.2827  ±0.45%       14   fastest
       Compressor('gzip').toUint8Array (original: 3.31 MB / compressed: 1.07 MB)     13.0644  75.5002  79.2113  76.5532  76.6437  78.9511  79.0812  79.1853  ±0.66%       14
 ✓  bench  bench/decompress-uint8array.bench.ts (1 test) 2527ms
   ✓ Decompressor (1)
     ✓ Decompressor.fromUint8Array 2526ms
       name                                                                                  hz     min      max    mean     p75      p99     p995     p999     rme  samples
       Decompressor('deflate').fromUint8Array (compressed: 1.07 MB / original: 3.31 MB)  129.51  6.8639  11.5240  7.7941  8.5117   9.6648  10.3819  11.2956  ±1.78%      129   fastest
       Decompressor('gzip').fromUint8Array (compressed: 1.07 MB / original: 3.31 MB)     123.59  7.1768  10.9475  8.1779  8.8047  10.3391  10.5836  10.8747  ±1.90%      123
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/compress

 ✓  bench  bench/compress-string.bench.ts (1 test) 5046ms
   ✓ Compressor (1)
     ✓ Compressor.toEncodedString 5045ms
       name                                                                                                 hz      min      max     mean      p75      p99     p995     p999     rme  samples
       Compressor('deflate').toEncodedString/base64_urlsafe (original: 3.31 MB / compressed: 1.04 MB)  96.2523  10.0130  13.5507  10.4030  10.4895  11.4527  12.5017  13.3409  ±0.80%       97   fastest
       Compressor('deflate').toEncodedString/base64 (original: 3.31 MB / compressed: 1.04 MB)          95.4169  10.0365  12.2642  10.4906  10.5488  12.0021  12.1331  12.2380  ±0.66%       96
       Compressor('gzip').toEncodedString/base64 (original: 3.31 MB / compressed: 1.04 MB)             93.6530  10.1620  12.4032  10.6907  10.8306  12.2967  12.3499  12.3926  ±0.74%       94
       Compressor('gzip').toEncodedString/base64_urlsafe (original: 3.31 MB / compressed: 1.04 MB)     93.6600  10.0503  15.7840  10.7143  10.8593  13.4513  14.6176  15.5508  ±1.37%       94   slowest
 ✓  bench  bench/decompress-string.bench.ts (1 test) 5022ms
   ✓ Decompressor (1)
     ✓ Decompressor.fromEncodedString 5021ms
       name                                                                                                    hz     min     max    mean     p75     p99    p995    p999     rme  samples
       Decompressor('deflate').fromEncodedString/base64 (compressed: 1.04 MB / original: 3.31 MB)          298.39  3.0355  6.7267  3.3838  3.5227  5.0721  5.6814  6.4882  ±1.31%      296   fastest
       Decompressor('gzip').fromEncodedString/base64 (compressed: 1.04 MB / original: 3.31 MB)             293.73  3.0947  7.0388  3.4390  3.5412  5.8854  6.2737  6.9000  ±1.42%      291
       Decompressor('deflate').fromEncodedString/base64_urlsafe (compressed: 1.04 MB / original: 3.31 MB)  232.47  4.0380  6.7888  4.3247  4.4363  6.5983  6.7305  6.7760  ±1.10%      232
       Decompressor('gzip').fromEncodedString/base64_urlsafe (compressed: 1.04 MB / original: 3.31 MB)     219.04  4.0288  7.8431  4.6056  4.7362  6.7497  7.3466  7.7468  ±1.41%      218   slowest
 ✓  bench  bench/compress-uint8array.bench.ts (1 test) 2520ms
   ✓ Compressor (1)
     ✓ Compressor.toUint8Array 2518ms
       name                                                                               hz      min      max     mean      p75      p99     p995     p999     rme  samples
       Compressor('deflate').toUint8Array (original: 3.31 MB / compressed: 1.04 MB)  94.8002  10.2172  11.1682  10.5516  10.6789  11.1420  11.1551  11.1656  ±0.35%       95   fastest
       Compressor('gzip').toUint8Array (original: 3.31 MB / compressed: 1.04 MB)     94.4636  10.0913  11.1378  10.5907  10.7195  11.0880  11.1129  11.1328  ±0.43%       95
 ✓  bench  bench/decompress-uint8array.bench.ts (1 test) 2508ms
   ✓ Decompressor (1)
     ✓ Decompressor.fromUint8Array 2507ms
       name                                                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
       Decompressor('deflate').fromUint8Array (compressed: 1.04 MB / original: 3.31 MB)  990.30  0.9237  2.9355  1.0262  1.0175  1.5327  1.6551  2.7870  ±1.02%      975   fastest
       Decompressor('gzip').fromUint8Array (compressed: 1.04 MB / original: 3.31 MB)     982.04  0.9242  3.1837  1.0355  1.0258  1.5774  1.9206  3.1338  ±1.09%      966
```

> See [benchmark files](https://github.com/belgattitude/httpx/blob/main/packages/compress/bench) for details.

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/compress/.size-limit.ts)

| Scenario (esm)                        | Size (compressed) |
| ------------------------------------- | ----------------: |
| `import { Compressor }`               |          ~ 1.62kB |
| `import { Decompressor }`             |          ~ 1.59kB |
| `import { Decompressor, Compressor }` |          ~ 1.67kB |

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 95%](https://browserslist.dev/?q=ZGVmYXVsdHMsIGNocm9tZSA%2BPSA5NiwgZmlyZWZveCA%2BPSAxMDUsIGVkZ2UgPj0gMTEzLCBzYWZhcmkgPj0gMTUsIGlvcyA%2BPSAxNSwgb3BlcmEgPj0gMTAzLCBub3QgZGVhZA%3D%3D) on 01/2025. [defaults, chrome >= 96, firefox >= 105, edge >= 113, safari >= 15, ios >= 15, opera >= 103, not dead](https://github.com/belgattitude/httpx/blob/main/packages/compress/.browserslistrc) |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.7+ / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2022 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

> For _older_ browsers: most frontend frameworks can transpile the library (ie: [nextjs](https://nextjs.org/docs/app/api-reference/next-config-js/transpilePackages)...)

## Contributors

Contributions are welcome. Have a look to the [CONTRIBUTING](https://github.com/belgattitude/httpx/blob/main/CONTRIBUTING.md) document.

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
