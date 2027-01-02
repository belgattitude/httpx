# @httpx/encode

[![npm](https://img.shields.io/npm/v/@httpx/encode?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/encode) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/encode/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-encode-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fencode) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/encode/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browsers&message=%3E91%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/encode?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/encode) [![license](https://img.shields.io/npm/l/@httpx/encode?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

Base64 encoding optimized for performance and correctness. 1.5x-7x faster on `decode()` than [js-base64](https://github.com/dankogai/js-base64) and up to 3x on `encode()`. Same options and validation rules as the native [Uint8Array.fromBase64](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64) on every runtime. Less than 400b on bun and deno.

## Install

```bash
$ npm install @httpx/encode
$ yarn add @httpx/encode
$ pnpm add @httpx/encode
```

## Features

- 🚀&nbsp; [Fast](#benchmarks): picks the [fastest implementation](#implementations) for the runtime (native, `Buffer` or optimized js).
- 📏&nbsp; Same [options](#options) as the native `Uint8Array.fromBase64()` / `toBase64()`: base64url, padding, `lastChunkHandling`.
- 🌍&nbsp; Unicode safe: utf-8 text, emoji, BOM and lone surrogates (see [notes](#notes)).
- 🦆&nbsp; Works with text (`encode` / `decode`) and bytes (`fromUint8Array` / `toUint8Array`).
- 🛡️&nbsp; Throws on [invalid input](#errors) instead of silently returning corrupted data.
- 📐&nbsp; Lightweight (starts at [~390B](#bundle-size))
- 🛡️&nbsp; Tested on [node 22-26, browser, bun, cloudflare and runtime/edge](#compatibility).
- 🗝️&nbsp; Available in ESM only.

## Documentation

👉 [Official website](https://belgattitude.github.io/httpx/encode) or [GitHub Readme](https://github.com/belgattitude/httpx/tree/main/packages/encode#readme)

## Base64

`Base64` encodes and decodes base64 / base64url. Text is always converted to and from utf-8. The implementation is selected once, when the module is loaded (see [implementations](#implementations)).

### API

| Method | Description |
| --- | --- |
| `encode(text, options?): string` | Encode a string (utf-8) to base64 |
| `decode(base64, options?): string` | Decode a base64 string to a string (utf-8) |
| `fromUint8Array(bytes, options?): string` | Encode bytes to base64 |
| `toUint8Array(base64, options?): Uint8Array` | Decode a base64 string to bytes |

### Usage

```typescript
// bundle size: ~400B (bun, deno), ~1.4kB (browser)
import { Base64 } from "@httpx/encode";

// 👇 Text (utf-8)
Base64.encode("Hello 🌸"); // 👈 "SGVsbG8g8J+MuA=="
Base64.decode("SGVsbG8g8J+MuA=="); // 👈 "Hello 🌸"

// 👇 Bytes
Base64.fromUint8Array(new Uint8Array([0xfb, 0xff])); // 👈 "+/8="
Base64.toUint8Array("+/8="); // 👈 Uint8Array [0xfb, 0xff]

// 👇 base64url, ie: urls, cookies, jwt...
Base64.encode("Hello 🌸", { alphabet: "base64url", omitPadding: true }); // 👈 "SGVsbG8g8J-MuA"
Base64.decode("SGVsbG8g8J-MuA"); // 👈 "Hello 🌸" (both alphabets accepted by default)
```

### Base64.decode()

Decodes a base64 or base64url string to text. Ascii whitespace (ie: line breaks) is ignored, the padding is optional unless `lastChunkHandling` is `"strict"`.

```typescript
Base64.decode("8J+MuA=="); // 👈 "🌸"
Base64.decode("8J-MuA"); // 👈 "🌸" (base64url, no padding)
Base64.decode("8J+M\nuA==\n"); // 👈 "🌸" (whitespace ignored)

Base64.decode("8J+MuA==", { alphabet: "base64url" }); // 👈 throws ('+' not allowed)
Base64.decode("Zm9vYg", { lastChunkHandling: "strict" }); // 👈 throws (missing padding)
Base64.decode("Zm9vYg", { lastChunkHandling: "stop-before-partial" }); // 👈 "foo"

Base64.decode("/w=="); // 👈 "�" (0xff is not valid utf-8)
Base64.decode("/w==", { fatal: true }); // 👈 throws
```

### Base64.toUint8Array()

Decodes a base64 or base64url string to bytes. Always returns a plain `Uint8Array` that owns its memory (never a `Buffer` from node's shared pool).

```typescript
Base64.toUint8Array("+/8="); // 👈 Uint8Array [0xfb, 0xff]
Base64.toUint8Array("-_8"); // 👈 Uint8Array [0xfb, 0xff]
Base64.toUint8Array("-_8=", { alphabet: "base64" }); // 👈 throws ('-' not allowed)
```

### Options

Encode options, used by `encode()` and `fromUint8Array()`, same as [Uint8Array.prototype.toBase64()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64#options):

| Option | Default | Description |
| --- | --- | --- |
| `alphabet` | `"base64"` | `"base64"` uses `+` and `/` (RFC 4648 §4), `"base64url"` uses `-` and `_` (RFC 4648 §5) |
| `omitPadding` | `false` | Omit the trailing `=` padding characters |

Decode options, used by `decode()` and `toUint8Array()`, same as [Uint8Array.fromBase64()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64#options):

| Option | Default | Description |
| --- | --- | --- |
| `alphabet` | both | Restrict to `"base64"` or `"base64url"`. When not set, both alphabets are accepted (even mixed) |
| `lastChunkHandling` | `"loose"` | `"loose"`, `"strict"` or `"stop-before-partial"`, see below |
| `fatal` | `false` | `decode()` only. Throw when the decoded bytes are not valid utf-8 instead of replacing them with U+FFFD (�), see [TextDecoder.fatal](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal) |

> [!NOTE]
> Unlike `Uint8Array.fromBase64()` that defaults to `"base64"`, the alphabet is not restricted when the option is not set.

How `lastChunkHandling` handles a last chunk of less than 4 characters:

| Input | `"loose"` | `"strict"` | `"stop-before-partial"` |
| --- | --- | --- | --- |
| `"Zm9vYg=="` | `"foob"` | `"foob"` | `"foob"` |
| `"Zm9vYg"` | `"foob"` | throws (missing padding) | `"foo"` |
| `"Zm9vYg="` | throws | throws | `"foo"` |
| `"Zm9vY"` | throws | throws | `"foo"` |
| `"Zh=="` | `"f"` | throws (non-zero bits) | `"f"` |

### Errors

Invalid input throws an `Error`, the original error (if any) is available in `error.cause`.

| Message starts with | When |
| --- | --- |
| `Invalid Base64 input` | Character outside of the alphabet, misplaced or extra `=`, dangling character, `lastChunkHandling: "strict"` |
| `Invalid UTF-8` | `decode()` with `{ fatal: true }` and the decoded bytes are not valid utf-8 |

```typescript
Base64.decode("SGVsbG8*"); // 👈 throws (invalid character)
Base64.decode("SGV$bG8="); // 👈 throws (node's Buffer silently returns corrupted data)
Base64.decode("SGVsbG8=="); // 👈 throws (extra padding)
Base64.decode("SGVsb"); // 👈 throws (dangling character)
```

### Chunks and streams

To encode or decode data received in chunks (files, uploads, streams), without holding all of it in memory as a single string. The output is the same as encoding or decoding everything at once, with the same options and errors.

| Function | Description |
| --- | --- |
| `createBase64ChunkEncoder(options?)` | `update(bytes): string`, `end(): string`, `exportState()` |
| `createBase64ChunkDecoder(options?)` | `update(text): Uint8Array`, `end(): Uint8Array`, `exportState()` |
| `base64EncodeChunks(chunks, options?)` | Encode every chunk of a source to a string |
| `base64DecodeChunks(chunks, options?)` | Decode every chunk of a source to bytes |

```typescript
import {
  base64DecodeChunks,
  base64EncodeChunks,
  createBase64ChunkEncoder,
} from "@httpx/encode";

// 👇 Feed chunks, concatenate the outputs
const encoder = createBase64ChunkEncoder({ alphabet: "base64url" });
let base64 = encoder.update(new Uint8Array([0xfb])); // 👈 "" (waits for 3 bytes)
base64 += encoder.update(new Uint8Array([0xff, 0])); // 👈 "-_8A"
base64 += encoder.end(); // 👈 "" (the padding, if any, is added by end())

// 👇 An array, a (async) generator, a node stream or a web ReadableStream
const encoded = await base64EncodeChunks(file.stream());
const bytes = await base64DecodeChunks(
  response.body!.pipeThrough(new TextDecoderStream())
);
```

- The encoder keeps the 1 or 2 last bytes that don't complete a 3-byte group, the decoder the characters that don't complete a 4-character group (and the padded group, until `end()`).
- `end()` applies `omitPadding` and `lastChunkHandling`, then resets the encoder or decoder: it can be reused.
- Errors are thrown by the `update()` or `end()` call that reads the invalid data.
- To resume later, ie: in another request, save `exportState()` (0 to 2 bytes for the encoder, up to 4 characters for the decoder) and pass it back: `createBase64ChunkEncoder({ ...options, state })`.
- They use the implementation selected for the runtime, and only add ~250B.

## Implementations

`import { Base64 } from "@httpx/encode"` resolves to the fastest implementation for the runtime, based on the [benchmarks](#benchmarks):

| Runtime | Implementation |
| --- | --- |
| node 25+, bun, deno, chrome 140+, firefox 133+, safari 18.2+ | native `Uint8Array.fromBase64()` / `toBase64()` |
| node 22 - 24 | `Buffer` |
| older browsers, edge runtimes without the native api | optimized js (faster than `btoa()` / `atob()`) |

Each implementation can also be imported directly. They all share the same api and behaviour.

> `Base64Atob` is deprecated and will be removed in the next major version: `Base64Purejs` is faster on every runtime, use it (or `Base64`) instead.

```typescript
import { Base64Atob } from "@httpx/encode/base64/base64.atob"; // 👈 atob() / btoa(), deprecated
import { Base64Node20 } from "@httpx/encode/base64/base64.node20"; // 👈 Buffer, native on node 25+
import { Base64Purejs } from "@httpx/encode/base64/base64.purejs"; // 👈 no runtime dependency
import { Base64Uint8Array } from "@httpx/encode/base64/base64.uint8array"; // 👈 native, requires Uint8Array.fromBase64
```

## Notes

### Text vs binary

`encode()` / `decode()` convert to and from utf-8 text, which is lossy for arbitrary bytes. Use `fromUint8Array()` / `toUint8Array()` for binary data (images, hashes, keys...).

```typescript
Base64.encode(Base64.decode("/w==")); // 👈 "77+9" ❌ (0xff became U+FFFD)
Base64.fromUint8Array(Base64.toUint8Array("/w==")); // 👈 "/w==" ✅
```

### Unicode

Compared to a raw `btoa()` / `atob()`:

| Input | `btoa()` / `atob()` | `Base64` |
| --- | --- | --- |
| `"🌸"` | throws `InvalidCharacterError` | `"8J+MuA=="` |
| `"é"` | `"6Q=="` (latin1, silently differs) | `"w6k="` (utf-8) |
| decode `"w6k="` | `"Ã©"` (mojibake) | `"é"` |
| leading BOM (U+FEFF) | throws | preserved (encode and decode) |
| lone surrogate (U+D800) | throws | encoded as U+FFFD, like `TextEncoder` |
| ~1MB input | `String.fromCharCode(...bytes)` overflows the stack | ✅ |

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

### Node 26.15

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/encode

stderr | bench/base64.bench.ts > Base64 implementations > encode (original size: 2.8 kB)
Benchmark Warning
Benchmark "Base64 implementations > encode (original size: 2.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/cache/__httpx_encode_base64_cache.ts > __httpx_encode_base64_cache

 ✓ |bench| bench/base64.bench.ts > Base64 implementations > encode (original size: 2.8 kB) 5222ms
   name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode uint8array (native).encode()  720,460.13  0.0012  0.1442  0.0014  0.0014  0.0019  0.0022  0.0070  ±0.17%   703988   fastest
   @httpx/encode node20 (Buffer).encode()      716,752.96  0.0012  0.1584  0.0014  0.0014  0.0020  0.0023  0.0066  ±0.18%   700071
   @httpx/encode purejs.encode()               329,080.84  0.0027  0.1995  0.0031  0.0031  0.0040  0.0043  0.0119  ±0.17%   323712
   @httpx/encode atob.encode()                 128,047.69  0.0066  0.1567  0.0079  0.0080  0.0106  0.0143  0.0618  ±0.18%   125809   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > decode (original size: 2.8 kB) 5129ms
   name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).decode()      440,827.53  0.0017  0.1839  0.0023  0.0024  0.0030  0.0033  0.0140  ±0.17%   431116   fastest
   @httpx/encode uint8array (native).decode()  376,556.58  0.0020  0.1425  0.0027  0.0028  0.0035  0.0038  0.0105  ±0.18%   369321
   @httpx/encode purejs.decode()               170,099.89  0.0052  0.1758  0.0059  0.0060  0.0077  0.0093  0.0179  ±0.14%   168220
   @httpx/encode atob.decode()                 132,063.44  0.0066  0.2069  0.0077  0.0078  0.0101  0.0126  0.0244  ±0.16%   130415   slowest
stderr | bench/base64.bench.ts > Base64 implementations > toUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 implementations > toUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/base64/base64-helpers.ts > countPadding
  - src/base64/base64-helpers.ts > getDecodeLength
  - src/base64/base64-helpers.ts > fromBase64Native

 ✓ |bench| bench/base64.bench.ts > Base64 implementations > fromUint8Array (original size: 3.8 kB) 6091ms
   name                                                          hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode uint8array (native).fromUint8Array()  4,725,805.84  0.0001  0.2833  0.0002  0.0002  0.0004  0.0004  0.0006  ±0.24%  4454170   fastest
   @httpx/encode node20 (Buffer).fromUint8Array()      4,727,393.57  0.0001  3.4259  0.0002  0.0002  0.0004  0.0004  0.0006  ±0.71%  4435670
   @httpx/encode purejs.fromUint8Array()                 543,712.64  0.0016  0.1582  0.0019  0.0019  0.0024  0.0026  0.0078  ±0.17%   533971
   @httpx/encode atob.fromUint8Array()                   153,206.77  0.0054  0.1344  0.0066  0.0067  0.0085  0.0113  0.0559  ±0.18%   150479   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > toUint8Array (original size: 3.8 kB) 5362ms
   name                                                        hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).toUint8Array()      1,431,557.32  0.0005  1.2477  0.0008  0.0008  0.0015  0.0018  0.0048  ±1.54%  1224586   fastest
   @httpx/encode uint8array (native).toUint8Array()  1,286,572.61  0.0006  3.5146  0.0009  0.0009  0.0013  0.0015  0.0039  ±1.95%  1126165
   @httpx/encode purejs.toUint8Array()                 239,570.10  0.0038  2.0295  0.0043  0.0042  0.0053  0.0060  0.0152  ±1.10%   232667
   @httpx/encode atob.toUint8Array()                   154,888.36  0.0045  0.1542  0.0065  0.0067  0.0085  0.0099  0.0179  ±0.13%   153072   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > encode (original size: 2.8 kB) 3925ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   npm:js-base64 encode()                  728,552.69  0.0012  0.1671  0.0014  0.0014  0.0019  0.0021  0.0066  ±0.19%   710948   fastest
   @httpx/encode Base64.encode()           713,647.80  0.0012  0.1973  0.0014  0.0015  0.0020  0.0022  0.0076  ±0.19%   696208
   npm:uint8array-extras stringToBase64()   59,437.50  0.0152  0.2302  0.0171  0.0170  0.0248  0.0317  0.0945  ±0.21%    58558   slowest
stderr | bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/index.ts > Base64

 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > decode (original size: 2.8 kB) 3817ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.decode()           376,611.12  0.0020  0.1713  0.0027  0.0028  0.0036  0.0041  0.0137  ±0.20%   367730   fastest
   npm:js-base64 decode()                  173,437.26  0.0049  0.1389  0.0058  0.0060  0.0080  0.0104  0.0190  ±0.15%   170966
   npm:uint8array-extras base64ToString()    9,946.22  0.0914  0.3325  0.1015  0.1015  0.1731  0.2145  0.2507  ±0.26%     9852   slowest
stderr | bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/index.ts > Base64
  - src/base64/base64-helpers.ts > fromBase64Native

 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB) 4703ms
   name                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   npm:js-base64 fromUint8Array()              4,857,523.47  0.0001  4.1751  0.0002  0.0002  0.0004  0.0005  0.0006  ±0.85%  4551867   fastest
   @httpx/encode Base64.fromUint8Array()       4,409,618.46  0.0001  4.9476  0.0002  0.0002  0.0005  0.0005  0.0010  ±1.03%  4034713
   npm:uint8array-extras uint8ArrayToBase64()     64,090.09  0.0143  0.1667  0.0158  0.0158  0.0216  0.0257  0.0742  ±0.17%    63412   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB) 3909ms
   name                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.toUint8Array()         1,289,637.75  0.0006  2.0273  0.0009  0.0009  0.0013  0.0015  0.0045  ±2.25%  1099191   fastest
   npm:js-base64 toUint8Array()                  215,175.87  0.0042  4.3645  0.0048  0.0048  0.0063  0.0075  0.0293  ±1.14%   208913
   npm:uint8array-extras base64ToUint8Array()     10,272.84  0.0886  0.6221  0.0981  0.0975  0.1567  0.1724  0.2230  ±0.25%    10193   slowest
```

### Bun 1.5.0

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/encode

stderr | bench/base64.bench.ts > Base64 implementations > encode (original size: 2.8 kB)
Benchmark Warning
Benchmark "Base64 implementations > encode (original size: 2.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/cache/__httpx_encode_base64_cache.ts > __httpx_encode_base64_cache

stderr | bench/base64.bench.ts > Base64 implementations > decode (original size: 2.8 kB)
Benchmark Warning
Benchmark "Base64 implementations > decode (original size: 2.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/base64/base64-helpers.ts > decodeUtf8
  - src/cache/__httpx_encode_base64_cache.ts > __httpx_encode_base64_cache

 ✓ |bench| bench/base64.bench.ts > Base64 implementations > encode (original size: 2.8 kB) 5237ms
   name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).encode()      740,310.71  0.0011  0.7421  0.0014  0.0014  0.0020  0.0050  0.0172  ±0.74%   695254   fastest
   @httpx/encode uint8array (native).encode()  737,305.42  0.0011  0.9093  0.0015  0.0014  0.0022  0.0054  0.0175  ±0.79%   687907
   @httpx/encode purejs.encode()               384,055.18  0.0021  0.8173  0.0028  0.0028  0.0060  0.0083  0.0210  ±0.73%   363240
   @httpx/encode atob.encode()                 327,725.36  0.0026  0.9743  0.0032  0.0032  0.0049  0.0082  0.0248  ±0.80%   311434   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > decode (original size: 2.8 kB) 5150ms
   name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).decode()      513,133.45  0.0013  1.2268  0.0021  0.0021  0.0030  0.0050  0.0178  ±0.89%   484162   fastest
   @httpx/encode uint8array (native).decode()  413,197.03  0.0016  0.9190  0.0025  0.0026  0.0038  0.0078  0.0188  ±0.62%   393656
   @httpx/encode purejs.decode()               295,109.77  0.0027  0.7990  0.0035  0.0035  0.0059  0.0094  0.0225  ±0.55%   284858
   @httpx/encode atob.decode()                 204,436.56  0.0038  1.0076  0.0051  0.0052  0.0083  0.0118  0.0316  ±0.55%   197306   slowest
stderr | bench/base64.bench.ts > Base64 implementations > toUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 implementations > toUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/base64/base64-helpers.ts > countPadding
  - src/base64/base64-helpers.ts > getDecodeLength
  - src/base64/base64-helpers.ts > fromBase64Native

 ✓ |bench| bench/base64.bench.ts > Base64 implementations > fromUint8Array (original size: 3.8 kB) 5950ms
   name                                                          hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode uint8array (native).fromUint8Array()  5,407,731.41  0.0001  0.6342  0.0002  0.0002  0.0004  0.0006  0.0102  ±0.99%  4330879   fastest
   @httpx/encode node20 (Buffer).fromUint8Array()      4,986,202.35  0.0001  0.9090  0.0003  0.0003  0.0005  0.0007  0.0126  ±1.10%  3879812
   @httpx/encode purejs.fromUint8Array()                 630,318.35  0.0011  0.9453  0.0017  0.0017  0.0027  0.0061  0.0224  ±0.79%   582288
   @httpx/encode atob.fromUint8Array()                   569,956.51  0.0015  1.5463  0.0019  0.0018  0.0025  0.0049  0.0214  ±0.71%   538938   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > toUint8Array (original size: 3.8 kB) 5447ms
   name                                                        hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).toUint8Array()      2,005,824.01  0.0004  1.9568  0.0006  0.0005  0.0008  0.0010  0.0037  ±1.98%  1804616   fastest
   @httpx/encode uint8array (native).toUint8Array()  1,495,024.32  0.0005  1.0822  0.0007  0.0008  0.0012  0.0017  0.0085  ±0.83%  1351204
   @httpx/encode purejs.toUint8Array()                 520,985.06  0.0016  1.5164  0.0020  0.0020  0.0030  0.0057  0.0102  ±0.68%   502704
   @httpx/encode atob.toUint8Array()                   300,986.90  0.0029  1.3378  0.0034  0.0035  0.0058  0.0082  0.0235  ±0.54%   290999   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > encode (original size: 2.8 kB) 3926ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   npm:js-base64 encode()                  766,908.72  0.0011  1.3332  0.0014  0.0013  0.0019  0.0047  0.0152  ±0.79%   722008   fastest
   @httpx/encode Base64.encode()           761,686.39  0.0011  0.8130  0.0014  0.0013  0.0021  0.0047  0.0164  ±0.72%   714064
   npm:uint8array-extras stringToBase64()  161,549.13  0.0054  1.1671  0.0064  0.0063  0.0102  0.0160  0.0285  ±0.62%   156617   slowest
stderr | bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/index.ts > Base64

 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > decode (original size: 2.8 kB) 3839ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.decode()           430,264.09  0.0015  0.8890  0.0025  0.0025  0.0040  0.0083  0.0196  ±0.64%   406775   fastest
   npm:js-base64 decode()                  294,962.63  0.0026  0.6607  0.0035  0.0035  0.0059  0.0097  0.0165  ±0.45%   285825
   npm:uint8array-extras base64ToString()   82,628.70  0.0100  0.9999  0.0126  0.0127  0.0198  0.0249  0.0404  ±0.85%    79273   slowest
stderr | bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/index.ts > Base64
  - src/base64/base64-helpers.ts > fromBase64Native

 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB) 4612ms
   name                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   npm:js-base64 fromUint8Array()              5,449,483.09  0.0001  0.6750  0.0002  0.0002  0.0005  0.0006  0.0095  ±1.05%  4339031   fastest
   @httpx/encode Base64.fromUint8Array()       5,334,804.20  0.0001  0.7308  0.0002  0.0002  0.0005  0.0007  0.0102  ±1.06%  4274054
   npm:uint8array-extras uint8ArrayToBase64()    209,202.62  0.0043  1.4381  0.0049  0.0048  0.0065  0.0121  0.0241  ±0.45%   204366   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB) 3983ms
   name                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.toUint8Array()         1,587,994.90  0.0005  1.1430  0.0007  0.0007  0.0013  0.0023  0.0073  ±0.93%  1443826   fastest
   npm:js-base64 toUint8Array()                  554,454.42  0.0015  0.9141  0.0019  0.0019  0.0030  0.0061  0.0100  ±0.53%   532733
   npm:uint8array-extras base64ToUint8Array()     95,430.00  0.0085  0.8280  0.0109  0.0110  0.0166  0.0199  0.0323  ±0.85%    91705   slowest
```

### Node 24.21

```
 RUN  v5.1.2 /Users/sebastien/github/httpx/packages/encode

 ✓ |bench| bench/base64.bench.ts > Base64 implementations > encode (original size: 2.8 kB) 3836ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).encode()  308,400.91  0.0029  0.1437  0.0033  0.0033  0.0043  0.0045  0.0104  ±0.14%   304670   fastest
   @httpx/encode purejs.encode()           155,440.36  0.0057  0.4955  0.0066  0.0066  0.0097  0.0131  0.0297  ±0.23%   152392
   @httpx/encode atob.encode()              90,381.84  0.0095  0.2093  0.0113  0.0113  0.0162  0.0202  0.0784  ±0.22%    88673   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > decode (original size: 2.8 kB) 3838ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).decode()  367,110.74  0.0020  0.1865  0.0028  0.0028  0.0040  0.0051  0.0130  ±0.21%   357640   fastest
   @httpx/encode purejs.decode()           169,240.33  0.0050  0.5300  0.0060  0.0060  0.0077  0.0095  0.0187  ±0.17%   167270
   @httpx/encode atob.decode()             131,743.84  0.0065  0.2235  0.0077  0.0078  0.0103  0.0141  0.0262  ±0.17%   129818   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > fromUint8Array (original size: 3.8 kB) 4203ms
   name                                                      hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).fromUint8Array()  2,933,875.03  0.0002  0.2044  0.0004  0.0004  0.0007  0.0008  0.0012  ±0.30%  2769903   fastest
   @httpx/encode purejs.fromUint8Array()             527,676.43  0.0017  0.2549  0.0019  0.0019  0.0025  0.0028  0.0092  ±0.19%   517682
   @httpx/encode atob.fromUint8Array()               154,428.03  0.0059  0.5658  0.0066  0.0066  0.0083  0.0110  0.0280  ±0.22%   151990   slowest
 ✓ |bench| bench/base64.bench.ts > Base64 implementations > toUint8Array (original size: 3.8 kB) 3898ms
   name                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode node20 (Buffer).toUint8Array()  808,996.51  0.0010  4.2800  0.0018  0.0013  0.0187  0.0350  0.0551  ±2.47%   556074   fastest
   @httpx/encode purejs.toUint8Array()           231,075.77  0.0038  3.9553  0.0046  0.0044  0.0073  0.0139  0.0476  ±1.08%   218449
   @httpx/encode atob.toUint8Array()             161,336.46  0.0046  0.4789  0.0063  0.0066  0.0085  0.0095  0.0190  ±0.13%   159182   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > encode (original size: 2.8 kB) 3822ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.encode()           306,388.83  0.0029  0.1650  0.0033  0.0033  0.0044  0.0047  0.0134  ±0.16%   301488   fastest
   npm:js-base64 encode()                   94,166.69  0.0095  0.2074  0.0108  0.0109  0.0157  0.0195  0.0711  ±0.19%    92596
   npm:uint8array-extras stringToBase64()   49,752.01  0.0179  0.1724  0.0203  0.0203  0.0297  0.0365  0.0919  ±0.18%    49161   slowest
stderr | bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB)
Benchmark Warning
Benchmark "Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB)" accessed module export getters too many times.

This can make results unreliable because export getters add overhead.
See https://vitest.dev/guide/benchmarking#module-runner-overhead

Tracked exports:
  - src/index.ts > Base64

 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > decode (original size: 2.8 kB) 3822ms
   name                                            hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.decode()           378,299.06  0.0019  5.1936  0.0027  0.0028  0.0038  0.0045  0.0112  ±1.07%   366640   fastest
   npm:js-base64 decode()                  117,364.00  0.0074  0.3069  0.0087  0.0088  0.0125  0.0161  0.0282  ±0.18%   115480
   npm:uint8array-extras base64ToString()    9,816.00  0.0926  0.4905  0.1025  0.1030  0.1276  0.1562  0.2692  ±0.23%     9754   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > fromUint8Array (original size: 3.8 kB) 4110ms
   name                                                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.fromUint8Array()       2,732,591.42  0.0002  0.8783  0.0004  0.0004  0.0007  0.0008  0.0015  ±0.34%  2584024   fastest
   npm:js-base64 fromUint8Array()                158,555.20  0.0054  3.2288  0.0065  0.0065  0.0083  0.0111  0.0338  ±0.68%   154607
   npm:uint8array-extras uint8ArrayToBase64()     66,265.74  0.0138  0.1964  0.0152  0.0153  0.0188  0.0221  0.0379  ±0.16%    65736   slowest
 ✓ |bench| bench/base64-compare.bench.ts > Base64 compared to js-base64 and uint8array-extras > toUint8Array (original size: 3.8 kB) 3857ms
   name                                                hz     min     max    mean     p75     p99    p995    p999     rme  samples
   @httpx/encode Base64.toUint8Array()         806,669.98  0.0010  4.5069  0.0018  0.0013  0.0180  0.0345  0.0517  ±2.45%   561753   fastest
   npm:js-base64 toUint8Array()                114,473.76  0.0073  0.4510  0.0089  0.0090  0.0126  0.0162  0.0245  ±0.14%   112981
   npm:uint8array-extras base64ToUint8Array()    9,681.78  0.0931  0.4143  0.1041  0.1048  0.1333  0.1690  0.2739  ±0.25%     9608   slowest
```

> See [benchmark files](https://github.com/belgattitude/httpx/blob/main/packages/encode/bench) for details.

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/encode/.size-limit.ts)

| Scenario (esm) | Size (brotli) |
| --- | --: |
| `import { Base64 } from '@httpx/encode'` (bun, deno) | ~ 400B |
| `import { Base64 } from '@httpx/encode'` (node) | ~ 1.1kB |
| `import { Base64 } from '@httpx/encode'` (browser) | ~ 1.4kB |
| `import { createBase64ChunkEncoder } from '@httpx/encode'` (browser) | ~ 1.65kB |
| `import { base64EncodeChunks } from '@httpx/encode'` (browser) | ~ 1.75kB |
| `import { Base64Uint8Array } from '@httpx/encode/base64/base64.uint8array'` | ~ 400B |
| `import { Base64Atob } from '@httpx/encode/base64/base64.atob'` (deprecated) | ~ 930B |
| `import { Base64Purejs } from '@httpx/encode/base64/base64.purejs'` | ~ 1.25kB |

## Upgrade

> Refer to the [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/encode/UPGRADE.md) for detailed information.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | Node 22.15+. CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 91%](https://browserslist.dev/?q=PiAwLjE1JSwgbGFzdCAyIHZlcnNpb25zLCBmaXJlZm94ID4gMTIxLCBub3QgZGVhZCwgbm90IGlvcyA8IDE2LjQsIG5vdCBjaHJvbWUgPCAxMTE%3D) on 12/2026. [> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111](https://github.com/belgattitude/httpx/blob/main/packages/encode/.browserslistrc) |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.7 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2023 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

> For _older_ browsers: most frontend frameworks can transpile the library (ie: [nextjs](https://nextjs.org/docs/app/api-reference/next-config-js/transpilePackages)...)

## Contributors

Contributions are welcome. Have a look to the [CONTRIBUTING](https://github.com/belgattitude/httpx/blob/main/CONTRIBUTING.md) document.

## Sponsors

If my OSS work brightens your day, let's take it to new heights together! [Sponsor](<[sponsorship](https://github.com/sponsors/belgattitude)>), [coffee](<(https://ko-fi.com/belgattitude)>), or star – any gesture of support fuels my passion to improve. Thanks for being awesome! 🙏❤️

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
