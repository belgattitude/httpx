# @httpx/hash

[![npm](https://img.shields.io/npm/v/@httpx/hash?style=for-the-badge&label=Npm&labelColor=444&color=informational)](https://www.npmjs.com/package/@httpx/hash) [![changelog](https://img.shields.io/static/v1?label=&message=changelog&logo=github&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/hash/CHANGELOG.md) [![codecov](https://img.shields.io/codecov/c/github/belgattitude/httpx?logo=codecov&label=Unit&flag=httpx-hash-unit&style=for-the-badge&labelColor=444)](https://app.codecov.io/gh/belgattitude/httpx/tree/main/packages%2Fhash) [![bundles](https://img.shields.io/static/v1?label=&message=esm@treeshake&logo=webpack&style=for-the-badge&labelColor=444&color=informational)](https://github.com/belgattitude/httpx/blob/main/packages/hash/.size-limit.ts) [![node](https://img.shields.io/static/v1?label=Node&message=22.15%2b&logo=node.js&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![browserslist](https://img.shields.io/static/v1?label=Browser&message=%3E96%25&logo=googlechrome&style=for-the-badge&labelColor=444&color=informational)](#compatibility) [![downloads](https://img.shields.io/npm/dm/@httpx/hash?style=for-the-badge&labelColor=444)](https://www.npmjs.com/package/@httpx/hash) [![license](https://img.shields.io/npm/l/@httpx/hash?style=for-the-badge&labelColor=444)](https://github.com/belgattitude/httpx/blob/main/LICENSE)

## Install

```bash
$ npm install @httpx/hash
$ yarn add @httpx/hash
$ pnpm add @httpx/hash
```

## Features

- 🚀&nbsp; Fast [xxHash64](#documentation) and [rapidhash V1](#rapidhash), as a bigint, a signed 64-bit integer or a [safe integer](#tosafeintegerinput-options).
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
xxHash64.toSafeInteger("some input string"); // 53-bit number, more collisions
```

## Documentation

[xxHash](https://github.com/Cyan4973/xxHash) is a very fast hash algorithm with few collisions. Its 64-bit variant, xxHash64, suits checksums, hash tables, cache and database keys.

> [!WARNING]
> xxHash isn't cryptographic: don't use it for passwords, signatures or anything related to security.
>
> Collisions can also be [crafted on purpose](#crafted-collisions). If a part of a cache key comes from a user, compare the original string on a match, or use a cryptographic hash such as SHA-256.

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

| Export | `createXXHash64()` | Choose it for |
| --- | --- | --- |
| [`@httpx/hash/xxhash`](#xxhash) | sync | The automatic choice, for most projects |
| [`@httpx/hash/xxhash-purejs`](#xxhash-purejs) | sync | The smallest size, with short strings |
| [`@httpx/hash/xxhash-wasm`](#xxhash-wasm-deprecated) | async | Deprecated, use `@httpx/hash/xxhash` |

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

#### toSafeInteger(input, options?)

Return the low 53 bits of the hash as a number, between `0` and `Number.MAX_SAFE_INTEGER`. Unlike a bigint, it can be serialized in JSON. It's the same as `Number(BigInt.asUintN(53, xxHash64.toBigint(input)))`, or `hash & 9007199254740991` in SQL.

> [!WARNING]
> With 11 bits less, collisions are 2048 times more likely than with `toBigint()` or `toSigned64()`: check that it suits your use case.

Chances that at least 2 different strings have the same hash:

| Different strings | `toSafeInteger()` (53 bits) | `toBigint()`, `toSigned64()` (64 bits) |
| --- | --: | --: |
| 100,000 | 1 in 1.8 million | 1 in 3.7 billion |
| 1 million | 1 in 18,000 | 1 in 37 million |
| 10 million | 0.55% | 1 in 370,000 |
| 100 million | 43% | 0.03% |

What to use:

| Use case | Recommended |
| --- | --- |
| Sharding, bucketing, sampling | `toSafeInteger()`: collisions are harmless |
| Cache keys built from your own data, change detection, up to a few million strings | `toSafeInteger()`. If a wrong match matters, also compare the original string |
| Cache keys with a part typed by a user | Any of them, but compare the original string on a match: collisions can be [crafted](#crafted-collisions). Or use SHA-256 |
| Tens of millions of strings or more | `toBigint()` or `toSigned64()` |
| Unique ids, deduplication: a collision would corrupt data | `toBigint()` or `toSigned64()`, and compare the original string on a match |
| Passwords, signatures | None of them: use a dedicated algorithm, such as Argon2 for passwords or the Web Crypto API for signatures |

#### Crafted collisions

Knowing a string, someone can craft another one with the same hash in a fraction of a second. These two strings have the same hash:

```typescript
xxHash64.toBigint(
  "user-001-this part is the same--abcdefgh-this part is the same--"
); // 15455127398189580732n
xxHash64.toBigint(
  "000000t9-this part is the same--fPVbj?XL-this part is the same--"
); // 15455127398189580732n
```

It isn't a bug: it's how xxHash64 works, in every implementation. From 32 bytes, it reads the string by blocks of 32 bytes, in 4 independent lanes of 8 bytes. Each step of a lane can be reversed: change 8 bytes in a block, then compute the 8 bytes of the next block that bring the lane back to the same state. `toSafeInteger()` has the same collisions, as it's a part of the same hash.

It matters for a cache key with a part typed by a user, such as a search text. Another user can craft a text that gives the same key, and get the cached data of the first one. To prevent it:

- **Compare the original string** on a match: store it with the cached value. It also protects from accidental collisions.
- **Or use a cryptographic hash**, such as SHA-256 with `crypto.subtle.digest()`. It's slower and async, but nobody knows how to craft its collisions.

A secret [seed](#seed) doesn't prevent it: the strings above still have the same hash with 1 seed in 4.

Even without this weakness, 64 bits wouldn't be enough against someone determined: a collision can be found by chance in about 4 billion tries, which one computer can do. With the 53 bits of `toSafeInteger()`, about 100 million tries.

#### Seed

The same string gives another hash with another seed: use the same one everywhere you compare hashes. Spark uses `42` by default, for example. A seed isn't a secret key: it doesn't prevent [crafted collisions](#crafted-collisions).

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

### xxhash-wasm (deprecated)

Same as `@httpx/hash/xxhash`, but `createXXHash64()` is async. It's kept for compatibility and doesn't use the `xxhash-wasm` package anymore: you can uninstall it if nothing else needs it.

```diff
- import { createXXHash64 } from "@httpx/hash/xxhash-wasm";
+ import { createXXHash64 } from "@httpx/hash/xxhash";

- const xxHash64 = await createXXHash64();
+ const xxHash64 = createXXHash64();
```

### rapidhash

[Rapidhash](https://github.com/Nicoshev/rapidhash) is a more recent hash, based on wyhash. Its author reports that it passes all the SMHasher and SMHasher3 quality tests. Like xxHash, it isn't cryptographic: don't use it for anything related to security.

```typescript
import { createRapidHashV1 } from "@httpx/hash/rapidhash";

const rapidHash = createRapidHashV1();

rapidHash.toBigint("some input string"); // 64-bit unsigned integer
rapidHash.toSigned64("some input string"); // 64-bit signed integer
rapidHash.toSafeInteger("some input string"); // 53-bit number, more collisions
```

The [options and methods](#api) are the same as `createXXHash64()`, and so are the chances of collision.

#### xxHash64 or rapidhash?

| Use case | Recommended |
| --- | --- |
| Your code runs on Bun | `rapidhash`: up to 25% less time than the native xxHash64 |
| Your code runs on Node, Deno, browsers or Workers | `xxhash`: same speed on short strings, about 1.5 times faster on long ones |
| You compare hashes with another system | The one it uses |

Rapidhash multiplies 64-bit integers to a 128-bit result. Native code does it with one or two instructions, but WebAssembly and javascript need several multiplications.

#### Crafted collisions with rapidhash

Like xxHash64, rapidhash isn't safe for a cache key with a part typed by a user. Knowing a string and the seed, someone can craft another string with the same hash in a few milliseconds:

```typescript
rapidHash.toBigint(
  "user-001-this part is the same--this part is the same--this part is the same--abcdefgh-this-end"
); // 13918736401210037402n
rapidHash.toBigint(
  "7C4Cax74-this part is the same--this part is the same--t_<dW_NeN is the same--abcdefgh-this-end"
); // 13918736401210037402n
```

Before each multiplication, rapidhash mixes its internal state into the input with a xor. Change some bytes, then change 8 bytes of the next round by the difference of the state: the multiplication gets the same numbers, and the hash is the same.

Such a pair only works for the seed it was crafted for. But the default seed (`0n`) is public, and rapidhash makes no security promise about a secret seed. If a part of a cache key comes from a user, compare the original string on a match, or use a cryptographic hash such as SHA-256.

#### Implementations

`@httpx/hash/rapidhash` chooses the implementation for your platform, as [`@httpx/hash/xxhash`](#choose-an-implementation) does. `@httpx/hash/rapidhash-purejs` never uses WebAssembly. They all give the same hashes.

| Platform | Condition | Implementation | Size (brotli) |
| --- | --- | --- | --: |
| Node, Deno, browsers | `default` | Inlined wasm | ~ 1.9kB |
| Bun >= 1.3.0 | `bun` | Native `Bun.hash.rapidhash` | ~ 2.0kB |
| Bun < 1.3.0 | `bun` | Inlined wasm | ~ 2.0kB |
| Cloudflare Workers | `workerd` | Wasm, from a `.wasm` file | ~ 0.9kB |
| Where wasm is blocked | `default` | Pure js | ~ 1.9kB |

#### Same hashes as other libraries

- **Version**: V1 only. Rapidhash V2 and V3 give other hashes for the same string.
- **Seed**: it's `0n` by default, as in `Bun.hash.rapidhash()`. The `rapidhash()` function in C and the `rapidhash-js` package have another default. To get the same hashes:

```typescript
const rapidHash = createRapidHashV1({
  defaultSeed: 0xbdd89aa982704029n,
});
```

## Benchmarks

Time per hash with `toBigint()`, lower is better.

#### Ascii strings

| String length | xxhash, Bun native | xxhash, inlined wasm (Node / Bun) | xxhash-wasm package (Node / Bun) | purejs (Node / Bun) |
| --- | --: | --: | --: | --: |
| 16 characters | 20 ns | 23 / 31 ns | 44 / 36 ns | 38 / 35 ns |
| 128 characters | 27 ns | 35 / 39 ns | 53 / 44 ns | 94 / 85 ns |
| 1,000 characters | 64 ns | 79 / 84 ns | 99 / 89 ns | 346 / 344 ns |
| 100,000 characters | 4,300 ns | 5,500 / 5,700 ns | 5,900 / 5,800 ns | 29,300 / 30,500 ns |

#### Non-ascii strings

The hash is computed on the utf-8 bytes of the string, whatever the way the js engine stores it. Strings with other characters are slower to encode, and take more bytes:

- **accented**: latin letters, 1 in 8 is accented (`é`, `ü`...). Accented letters take 2 bytes in utf-8.
- **chinese**: only chinese characters, stored in utf-16 by the js engine. They take 3 bytes in utf-8.

| String length | xxhash, Bun native | xxhash, inlined wasm (Node / Bun) | xxhash-wasm package (Node / Bun) | purejs (Node / Bun) |
| --- | --: | --: | --: | --: |
| 16 characters, accented | 34 ns | 38 / 42 ns | 53 / 43 ns | 63 / 54 ns |
| 128 characters, accented | 49 ns | 56 / 60 ns | 83 / 66 ns | 137 / 119 ns |
| 1,000 characters, accented | 171 ns | 174 / 181 ns | 195 / 185 ns | 483 / 482 ns |
| 100,000 characters, accented | 13,000 ns | 12,900 / 13,500 ns | 13,100 / 13,500 ns | 41,000 / 42,800 ns |
| 16 characters, chinese | 43 ns | 51 / 51 ns | 70 / 56 ns | 97 / 84 ns |
| 128 characters, chinese | 78 ns | 87 / 88 ns | 106 / 92 ns | 206 / 196 ns |
| 1,000 characters, chinese | 345 ns | 395 / 354 ns | 414 / 362 ns | 1,100 / 1,100 ns |
| 100,000 characters, chinese | 29,600 ns | 34,200 / 30,000 ns | 34,600 / 30,100 ns | 109,600 / 110,000 ns |

#### Rapidhash compared to xxHash64

| String length | Bun native: rapidhash / xxhash | Node, wasm: rapidhash / xxhash | Node, purejs: rapidhash / xxhash | Bun, purejs: rapidhash / xxhash |
| --- | --: | --: | --: | --: |
| 16 characters | 19 / 20 ns | 24 / 22 ns | 29 / 32 ns | 43 / 35 ns |
| 128 characters | 22 / 26 ns | 39 / 35 ns | 95 / 87 ns | 77 / 85 ns |
| 1,000 characters | 47 / 63 ns | 112 / 80 ns | 353 / 333 ns | 238 / 340 ns |
| 100,000 characters | 3,200 / 4,300 ns | 8,500 / 5,500 ns | 29,300 / 30,600 ns | 20,100 / 30,500 ns |
| 16 characters, chinese | 38 / 42 ns | 54 / 53 ns | 85 / 89 ns | 76 / 89 ns |
| 128 characters, chinese | 71 / 77 ns | 102 / 88 ns | 196 / 197 ns | 153 / 197 ns |
| 1,000 characters, chinese | 302 / 342 ns | 479 / 393 ns | 1,100 / 1,100 ns | 743 / 1,100 ns |
| 100,000 characters, chinese | 26,300 / 29,700 ns | 42,600 / 34,400 ns | 109,200 / 108,400 ns | 78,000 / 111,000 ns |

#### Cloudflare Workers

xxHash64, in a local worker:

| String length | ascii: xxhash (wasm) / purejs | accented: xxhash (wasm) / purejs | chinese: xxhash (wasm) / purejs |
| --- | --: | --: | --: |
| 16 characters | 19 / 27 ns | 83 / 107 ns | 82 / 124 ns |
| 128 characters | 68 / 128 ns | 101 / 186 ns | 120 / 228 ns |
| 1,000 characters | 112 / 360 ns | 224 / 520 ns | 374 / 1,000 ns |
| 100,000 characters | 5,700 / 30,700 ns | 13,600 / 42,200 ns | 29,700 / 107,300 ns |

> Medians on random strings, measured on Apple silicon (M5 Pro) with Node 26 and Bun 1.5. See the [benchmark files](https://github.com/belgattitude/httpx/blob/main/packages/hash/bench) to run them.

Performance is continuously monitored thanks to [codspeed.io](https://codspeed.io/belgattitude/httpx).

[![CodSpeed Badge](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://codspeed.io/belgattitude/httpx)

## Bundle size

Bundle size is tracked by a [size-limit configuration](https://github.com/belgattitude/httpx/blob/main/packages/hash/.size-limit.ts)

| Scenario (esm) | Size (compressed) |
| --- | --: |
| `import { createXXHash64 } from '@httpx/hash/xxhash-purejs'` | ~ 1.1kB |
| `import { createXXHash64 } from '@httpx/hash/xxhash'` | ~ 1.8kB |
| `import { createRapidHashV1 } from '@httpx/hash/rapidhash-purejs'` | ~ 1.1kB |
| `import { createRapidHashV1 } from '@httpx/hash/rapidhash'` | ~ 1.9kB |

## Upgrade

> Refer to the [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/hash/UPGRADE.md) for detailed information.

## Compatibility

| Level | CI | Description |
| --- | --- | --- |
| Node | ✅ | Node 22.15+. CI for 22.x, 24.x & 26.x. |
| Browser | ✅ | Tested with latest chrome (vitest/playwright) |
| Browserslist | ✅ | [> 95%](https://browserslist.dev/?q=ZGVmYXVsdHMsIGNocm9tZSA%2BPSA5NiwgZmlyZWZveCA%2BPSAxMDUsIGVkZ2UgPj0gMTEzLCBzYWZhcmkgPj0gMTUsIGlvcyA%2BPSAxNSwgb3BlcmEgPj0gMTAzLCBub3QgZGVhZA%3D%3D) on 01/2025. [defaults, chrome >= 96, firefox >= 105, edge >= 113, safari >= 15, ios >= 15, opera >= 103, not dead](https://github.com/belgattitude/httpx/blob/main/packages/hash/.browserslistrc) |
| Edge | ✅ | Ensured on CI with [@vercel/edge-runtime](https://github.com/vercel/edge-runtime). |
| Bun | ✅ | Tested with latest (at time of writing >= 1.3.3) |
| Deno | ✅ | Tested with latest 2.x |
| Cloudflare | ✅ | Ensured with @cloudflare/vitest-plugin (see [wrangler.toml](https://github.com/belgattitude/httpx/blob/main/devtools/vitest/wrangler.toml)) |
| Typescript | ✅ | TS 5.0 + / [are-the-type-wrong](https://github.com/arethetypeswrong/arethetypeswrong.github.io) checks on CI. |
| ES2024 | ✅ | Dist files checked with [es-check](https://github.com/yowainwright/es-check) |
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

MIT AND BSD-2-Clause.

MIT © [Sébastien Vanvelthem](https://github.com/belgattitude) and contributors, except the rapidhash implementations. They are based on [rapidhash](https://github.com/Nicoshev/rapidhash), Copyright (C) 2024 Nicolas De Carli, [BSD 2-Clause License](https://github.com/Nicoshev/rapidhash/blob/rapidhash_v1.0/rapidhash.h): see the full notice in [LICENSE](https://github.com/belgattitude/httpx/blob/main/packages/hash/LICENSE).
