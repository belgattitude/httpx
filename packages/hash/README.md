# @httpx/hash

[![npm](https://img.shields.io/npm/v/@httpx/hash?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/hash) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/hash/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-hash-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fhash) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/hash/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.18%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browser&message=%3E96%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/hash?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/hash) [![license](https://img.shields.io/npm/l/@httpx/hash?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

## Install

```bash
$ npm install @httpx/hash
$ yarn add @httpx/hash
$ pnpm add @httpx/hash
```

## Features

- 🚀&nbsp; Fast [xxHash64](#documentation), as a bigint or a signed 64-bit integer.
- ⚡&nbsp; Chooses the [fastest implementation for each platform](#choose-an-implementation): wasm, native (bun) or pure js.
- 🪶&nbsp; Synchronous and without dependencies.
- 📐&nbsp; Lightweight (starts at [~1.1kB](#bundle-size))
- 🛡️&nbsp; Tested on [node 22-26, bun, deno, browser, cloudflare workers and runtime/edge](#compatibility).
- 🗝️&nbsp; Available in ESM.

## Quickstart

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash";

const xxHash64 = createXXHash64();

xxHash64.toBigint("some input string"); // 64-bit unsigned integer
xxHash64.toSigned64("some input string"); // 64-bit signed integer
```

## Documentation

[xxHash](https://github.com/Cyan4973/xxHash) is a very fast hash algorithm with few collisions. Its 64-bit variant, xxHash64, suits checksums, hash tables, cache and database keys.

> [!WARNING]
> xxHash isn't cryptographic: don't use it for passwords, signatures or anything related to security.

It passes the [SMHasher](https://github.com/rurban/smhasher) quality tests, but not all the [SMHasher3](https://gitlab.com/fwojcik/smhasher3/-/blob/main/results/README.md#passing-hashes) ones.

### Choose an implementation

Import `@httpx/hash/xxhash`: the most performant implementation is chosen automatically for your platform, there's nothing to configure.

| Platform | Condition | Implementation | Size (brotli) |
| --- | --- | --- | --: |
| Node, Deno, browsers | `default` | Inlined wasm | ~ 1.8kB |
| Bun >= 1.3.0 | `bun` | Native `Bun.hash.xxHash64` | ~ 1.9kB |
| Bun < 1.3.0 | `bun` | Inlined wasm | ~ 1.9kB |
| Cloudflare Workers | `workerd` | Wasm, from a `.wasm` file | ~ 0.7kB |
| Where wasm is blocked | `default` | Pure js | ~ 1.8kB |

- **Cloudflare Workers** refuse to compile inlined wasm: the module is imported from a file, bundled by Wrangler.
- **Bun** before 1.3.0 has no native xxHash64, or one giving wrong hashes for some seeds and strings.
- **Browsers** block wasm when the Content-Security-Policy of the page has no `'wasm-unsafe-eval'` in `script-src`. Hashing still works, in pure js. Add it to get the speed of wasm.

#### Choose your own

In some cases another implementation suits you better. Select it with its own export: the methods and the hashes are the same, only the import changes.

| Export | `createXXHash64()` | Dependency | Choose it for |
| --- | --- | --- | --- |
| [`@httpx/hash/xxhash`](#xxhash) | sync | none | The automatic choice, for most projects |
| [`@httpx/hash/xxhash-purejs`](#xxhash-purejs) | sync | none | The smallest size, with short strings |
| [`@httpx/hash/xxhash-wasm`](#xxhash-wasm) | async | `xxhash-wasm` | Projects already using `xxhash-wasm` |

> In browsers, prefer `xxhash-purejs` for short strings such as cache keys: it's smaller and works with any Content-Security-Policy. Keep `xxhash` for long strings or heavy use.

### API

#### createXXHash64(options?)

Create a hasher. Do it once, and reuse it.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultSeed` | `bigint` | `0n` | Seed used when none is given to the methods |

#### toBigint(input, options?)

Return the hash of a string as a 64-bit unsigned integer, the way it's usually written.

#### toSigned64(input, options?)

Return the same 64 bits as a signed integer. Use it to store the hash in databases without unsigned 64-bit integers, such as the `bigint` column of SQL Server. It's the same as `BigInt.asIntN(64, xxHash64.toBigint(input))`.

#### Seed

The same string gives another hash with another seed: use the same one everywhere you compare hashes. Spark uses `42` by default, for example.

```typescript
const xxHash64 = createXXHash64({ defaultSeed: 42n });

xxHash64.toBigint("some input string"); // seed: 42n
xxHash64.toBigint("some input string", { seed: 0n }); // for a single call
```

### xxhash

The [automatic choice](#choose-an-implementation). Where wasm is used, the module takes 529 bytes and is inlined in the javascript: there's no file to load and no `await`. Only Cloudflare Workers import it from a file.

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash";

const xxHash64 = createXXHash64();
```

### xxhash-purejs

Without WebAssembly at all. It's the smallest, and still fast on short strings such as cache keys.

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash-purejs";

const xxHash64 = createXXHash64();
```

### xxhash-wasm

Based on the [xxhash-wasm](https://github.com/jungomi/xxhash-wasm) package, to install separately:

```bash
$ pnpm add @httpx/hash xxhash-wasm
```

Creating the hasher is asynchronous. Do it once in its own file with a top-level await, and the rest of your code stays synchronous:

```typescript
// xx-hash64.ts
import { createXXHash64 } from "@httpx/hash/xxhash-wasm";

export const xxHash64 = await createXXHash64();
```

## Benchmarks

Time per hash with `toBigint()` on ascii strings, lower is better:

| String length | xxhash, Bun native | xxhash, inlined wasm (Node / Bun) | xxhash-wasm (Node / Bun) | purejs (Node / Bun) |
| --- | --: | --: | --: | --: |
| 16 characters | 21 ns | 25 / 26 ns | 43 / 34 ns | 34 / 36 ns |
| 128 characters | 29 ns | 35 / 35 ns | 52 / 48 ns | 86 / 94 ns |
| 1,000 characters | 66 ns | 87 / 80 ns | 101 / 92 ns | 337 / 381 ns |
| 100,000 characters | 4,400 ns | 5,400 / 5,600 ns | 5,900 / 5,400 ns | 38,800 / 49,000 ns |

In a local Cloudflare Worker:

| String length      | xxhash (wasm) |    purejs |
| ------------------ | ------------: | --------: |
| 16 characters      |         20 ns |     42 ns |
| 128 characters     |         76 ns |    140 ns |
| 1,000 characters   |        122 ns |    374 ns |
| 100,000 characters |      6,300 ns | 36,500 ns |

> Measured on Apple silicon with Node 26 and Bun 1.5. See the [benchmark files](https://github.com/belgattitude/httpx/blob/main/packages/hash/bench) to run them.

Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).

[![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/hash/.size-limit.ts)

| Scenario (esm) | Size (compressed) |
| --- | --: |
| `import { createXXHash64 } from '@httpx/hash/xxhash-purejs'` | ~ 1.1kB |
| `import { createXXHash64 } from '@httpx/hash/xxhash'` | ~ 1.8kB |
| `import { createXXHash64 } from '@httpx/hash/xxhash-wasm'` | ~ 2.3kB (*) |

(*) With the `xxhash-wasm` package, which size-limit doesn't count: ~ 825B without it.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | Node 22.18+. CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 95%](https://browserslist.dev/?q=ZGVmYXVsdHMsIGNocm9tZSA%2BPSA5NiwgZmlyZWZveCA%2BPSAxMDUsIGVkZ2UgPj0gMTEzLCBzYWZhcmkgPj0gMTUsIGlvcyA%2BPSAxNSwgb3BlcmEgPj0gMTAzLCBub3QgZGVhZA%3D%3D) on 01/2025. [defaults, chrome >= 96, firefox >= 105, edge >= 113, safari >= 15, ios >= 15, opera >= 103, not dead](https://github.com/belgattitude/httpx/blob/main/packages/hash/.browserslistrc) |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Deno | ✅ | Tested with latest 2.x |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml)) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2022 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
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
