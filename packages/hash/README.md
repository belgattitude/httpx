# @httpx/hash

[![npm](https://img.shields.io/npm/v/@httpx/hash?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/hash) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/hash/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-hash-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fhash) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/hash/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=20%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browser&message=%3E96%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/hash?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/hash) [![license](https://img.shields.io/npm/l/@httpx/hash?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

## Install

```bash
$ npm install @httpx/hash
$ yarn add @httpx/hash
$ pnpm add @httpx/hash
```

## Features

- 🖖&nbsp; Provides xxhash64 implementation at the moment.
- 🚀&nbsp; Choice of a wasm, an inlined wasm or a pure js (both synchronous, no dependencies) implementation of xxhash64.
- 📐&nbsp; Lightweight (starts at [~780B](#bundle-size))
- 🛡️&nbsp; Tested on [node 20-24, bun, browser, cloudflare workers and runtime/edge](#compatibility).
- 🗝️&nbsp; Available in ESM.

## Documentation

### XXHash64 (wasm)

The [XXHash](https://github.com/Cyan4973/xxHash) is a very fast non-cryptographic hash algorithm that offers a low collision rate.

The XXHash64 variant produces a 64-bit hash suitable for checksums, hash tables and databases.

- [x] Extremely fast.
- [x] Low collision rate.
- [x] 64-bit output (bigint, signed64).
- [x] Passes [SMHasher](https://github.com/rurban/smhasher) tests.
- [ ] Doesn't fully pass [SMHasher3](https://gitlab.com/fwojcik/smhasher3) tests

> Check [SMHasher](https://github.com/rurban/smhasher) and [SMHasher3](https://gitlab.com/fwojcik/smhasher3/-/blob/main/results/README.md#passing-hashes) for more details about quality of hash functions.

#### Usage

For most projects, you can benefit from top-level await by creating a file named `xxHash64.ts`. The file will initialize the wasm module and export the hasher instance without async calls in the rest of your code.

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash-wasm";

// Notice the top-level await as wasm loading is async.
const xxHash64 = await createXXHash64({
  // Optionally provide a seed (default is 0n)
  // For example, Spark uses 42 as a default seed
  defaultSeed: 0n,
});
```

Use it as follows:

```typescript
import { xxHash64 } from "./xxHash64";

// Javascript Bigint output as 64-bit unsigned integer
const hashedBigint = xxHash64.toBigint("some input string");

// Javascript Bigint output as 64-bit signed integer
// Same as `BigInt.asIntN(64, xxHash64.toBigint('some input string'))`
const hashedSigned64 = xxHash64.toSigned64("some input string");
```

### XXHash64 (pure js)

Same api and same hashes as the wasm version, but synchronous and without dependencies: no need to install `xxhash-wasm`. It suits environments where wasm isn't available, or short strings such as cache keys.

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash-purejs";

// No await
const xxHash64 = createXXHash64({ defaultSeed: 0n });

const hashedBigint = xxHash64.toBigint("some input string");
const hashedSigned64 = xxHash64.toSigned64("some input string");
```

> Prefer the wasm version for long strings: it's about 4x faster at 1k characters and 5x or more from 10k.

### XXHash64 (wasm inline)

Same api and same hashes, synchronous and without dependencies like the pure js version, with the speed of wasm. The wasm module (529 bytes) is inlined in the javascript: there's no file to load, and `xxhash-wasm` doesn't have to be installed.

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash-wasm-inline";

// No await
const xxHash64 = createXXHash64({ defaultSeed: 0n });

const hashedBigint = xxHash64.toBigint("some input string");
const hashedSigned64 = xxHash64.toSigned64("some input string");
```

#### What runs on each platform

The import is the same everywhere, the fastest implementation available is selected once, when the first hasher is created:

| Platform | Export condition | Implementation | Size to load (brotli) |
| --- | --- | --- | --: |
| Node, Deno, browsers | `default` | Inlined wasm | ~ 1.8kB |
| Bun >= 1.3.0 | `bun` | Native `Bun.hash.xxHash64` | ~ 1.9kB |
| Bun < 1.3.0 | `bun` | Inlined wasm | ~ 1.9kB |
| Cloudflare Workers | `workerd` | Wasm, from a `.wasm` file | ~ 0.9kB |
| Browsers with a CSP blocking wasm | `default` | Pure js | ~ 1.8kB |

- **Cloudflare Workers** don't allow to compile an inlined wasm module: the `workerd` condition imports it from a file instead, still without `await`. Wrangler handles it, there's nothing to configure.
- **Browsers** block wasm when the page has a Content-Security-Policy without `'wasm-unsafe-eval'` in `script-src`: the pure js version is used. Add it to get the speed of wasm. The browser might still report the blocked attempt as a CSP violation.
- **Bun** before 1.3.0 has no native hash or gives different hashes for some seeds and strings, wasm is used instead.
- **Other runtimes** refusing to compile wasm, or without WebAssembly, use the pure js version. Outside of Workers it's always included, as well as the wasm module: the size is the same whatever is selected.

#### Speed of each implementation

Time per hash with `toBigint()` on ascii strings, lower is better:

| String length | Native (Bun) | Inlined wasm (Node / Bun) | Pure js (Node / Bun) |
| --- | --: | --: | --: |
| 16 characters | 21 ns | 25 / 26 ns | 34 / 36 ns |
| 128 characters | 29 ns | 35 / 35 ns | 86 / 94 ns |
| 1,000 characters | 66 ns | 87 / 80 ns | 337 / 381 ns |
| 100,000 characters | 4.4 µs | 5.4 / 5.6 µs | 39 / 49 µs |

> Measured on Apple silicon with Node 26 and Bun 1.5. In a local Cloudflare Worker, wasm takes 20 ns for 16 characters, 122 ns for 1,000 and 6.3 µs for 100,000.

## Benchmarks

> Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).
>
> [![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

```
 RUN  v4.1.4 /home/sebastien/github/httpx/packages/hash


 ✓ bench/compare/xxhash.bench.ts > xxHash64 2525ms
     name                  hz     min     max    mean     p75     p99    p995    p999     rme  samples
   · toBigint    1,522,043.01  0.0005  8.8832  0.0007  0.0006  0.0010  0.0016  0.0095  ±3.54%   761022
   · toSigned64  1,242,367.77  0.0006  1.4564  0.0008  0.0007  0.0020  0.0023  0.0152  ±1.13%   621184

 BENCH  Summary

  toBigint - bench/compare/xxhash.bench.ts > xxHash64
    1.23x faster than toSigned64

```

> See [benchmark file](https://github.com/belgattitude/httpx/blob/main/packages/hash/bench) for details.

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/hash/.size-limit.ts)

| Scenario (esm) | Size (compressed) |
| --- | --: |
| `import { createXXHash64 } from '@httpx/hash/xxhash-purejs'` | ~ 1.1kB |
| `import { createXXHash64 } from '@httpx/hash/xxhash-wasm-inline'` | ~ 1.8kB |
| `import { createXXHash64 } from '@httpx/hash/xxhash-wasm'` | ~ 825B (*) |

(*) Add [2.3KB gzipped](https://github.com/jungomi/xxhash-wasm?tab=readme-ov-file#bundle-size) for the wasm file.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | CI for 20.x, 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 95%](https://browserslist.dev/?q=ZGVmYXVsdHMsIGNocm9tZSA%2BPSA5NiwgZmlyZWZveCA%2BPSAxMDUsIGVkZ2UgPj0gMTEzLCBzYWZhcmkgPj0gMTUsIGlvcyA%2BPSAxNSwgb3BlcmEgPj0gMTAzLCBub3QgZGVhZA%3D%3D) on 01/2025. [defaults, chrome >= 96, firefox >= 105, edge >= 113, safari >= 15, ios >= 15, opera >= 103, not dead](https://github.com/belgattitude/httpx/blob/main/packages/hash/.browserslistrc) |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2022 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
| Performance | ✅ | Monitored with [codspeed.io](https://codspeed.io/belgattitude/httpx) |

> For _older_ browsers: most frontend frameworks can transpile the library (ie: [nextjs](https://nextjs.org/docs/app/api-reference/next-config-js/transpilePackages)...)

## Comparison with other libraries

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
