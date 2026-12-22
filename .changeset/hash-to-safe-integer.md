---
"@httpx/hash": minor
---

Add `toSafeInteger()` to the xxHash64 hashers: the low 53 bits of the hash as a number, that can be serialized in JSON.

```typescript
import { createXXHash64 } from "@httpx/hash/xxhash";

const xxHash64 = createXXHash64();

xxHash64.toSafeInteger("some input string");
```

Collisions are 2048 times more likely than with `toBigint()` or `toSigned64()`: 1 chance in 18,000 with 1 million different strings, 0.55% with 10 million. See the [recommendations](https://github.com/belgattitude/httpx/blob/main/packages/hash/README.md#tosafeintegerinput-options).
