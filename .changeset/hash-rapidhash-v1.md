---
"@httpx/hash": minor
---

Add [rapidhash](https://github.com/Nicoshev/rapidhash) V1, with the same options and methods as xxHash64.

```typescript
import { createRapidHashV1 } from "@httpx/hash/rapidhash";

const rapidHash = createRapidHashV1();

rapidHash.toBigint("some input string"); // 64-bit unsigned integer
rapidHash.toSigned64("some input string"); // 64-bit signed integer
rapidHash.toSafeInteger("some input string"); // 53-bit number, more collisions
```

- `@httpx/hash/rapidhash` chooses the implementation for your platform: native on Bun 1.3.0 and later, wasm elsewhere, or pure js where wasm is blocked.
- `@httpx/hash/rapidhash-purejs` never uses wasm, and is the smallest (~1.1kB).

On Bun it takes up to 25% less time than the native xxHash64. On the other platforms prefer `@httpx/hash/xxhash`: it's about 1.5 times faster on long strings.

The default seed is `0n`, as in `Bun.hash.rapidhash()`. To get the same hashes as the `rapidhash()` function in C, set `defaultSeed` to `0xbdd89aa982704029n`.

Like xxHash64, rapidhash isn't cryptographic: knowing the seed, collisions can be crafted in a few milliseconds (#3088). If a part of a cache key comes from a user, compare the original string on a match, or use SHA-256.

The `license` field is now `MIT AND BSD-2-Clause`: the rapidhash implementations are based on rapidhash V1, under the BSD 2-Clause License. Its full notice is in the `LICENSE` file.
