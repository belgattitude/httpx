## Upgrade

### From v0.6.x to v0.7.x

The `xxhash-wasm` peer dependency is removed. You can uninstall it if nothing else needs it:

```bash
$ npm uninstall xxhash-wasm
$ yarn remove xxhash-wasm
$ pnpm remove xxhash-wasm
```

#### @httpx/hash/xxhash-wasm is deprecated

It still works and gives the same hashes, but it now uses the implementation of `@httpx/hash/xxhash`. Import it directly, there's no need to await it anymore:

```typescript
// before
import { createXXHash64 } from "@httpx/hash/xxhash-wasm";

const xxHash64 = await createXXHash64();

// after
import { createXXHash64 } from "@httpx/hash/xxhash";

const xxHash64 = createXXHash64();
```

#### The XXHash64 class of @httpx/hash/xxhash-wasm is removed

It's still exported as a type. Create the hasher with `createXXHash64()`:

```typescript
// before
import { getXXHashAPI, XXHash64 } from "@httpx/hash/xxhash-wasm";

const xxHash64 = new XXHash64(await getXXHashAPI(), { defaultSeed: 42n });

// after
import { createXXHash64 } from "@httpx/hash/xxhash";

const xxHash64 = createXXHash64({ defaultSeed: 42n });
```

#### getXXHashAPI is removed

It returned the api of the `xxhash-wasm` package. If you need its other functions, such as `h32`, install the package and use it directly:

```typescript
// before
import { getXXHashAPI } from "@httpx/hash/xxhash-wasm";

const api = await getXXHashAPI();

// after
import xxhash from "xxhash-wasm";

const api = await xxhash();
```

### From v0.5.x to v0.6.x

Minimum node version is 22.18.
