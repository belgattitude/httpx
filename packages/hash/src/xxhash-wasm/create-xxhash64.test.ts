/* oxlint-disable typescript/no-deprecated -- still supported */
import { createXXHash64 as createXXHash64Sync } from "@httpx/hash/xxhash";
import { createXXHash64 } from "@httpx/hash/xxhash-wasm";

describe("createXXHash64 (deprecated, async)", () => {
  it("should return a promise", async () => {
    const promise = createXXHash64();

    expect(promise).toBeInstanceOf(Promise);

    await promise;
  });

  it("should give the same hashes as @httpx/hash/xxhash", async () => {
    const hasher = await createXXHash64({ defaultSeed: 42n });
    const sync = createXXHash64Sync({ defaultSeed: 42n });
    for (const input of ["", "abc", "é漢😀", "long string".repeat(200)]) {
      expect(hasher.toBigint(input)).toBe(sync.toBigint(input));
      expect(hasher.toSigned64(input)).toBe(sync.toSigned64(input));
      expect(hasher.toBigint(input, { seed: 0n })).toBe(
        sync.toBigint(input, { seed: 0n })
      );
    }

    expect(hasher.toBigint("known string", { seed: 0n })).toBe(
      4_605_036_177_168_426_352n
    );
  });
});
