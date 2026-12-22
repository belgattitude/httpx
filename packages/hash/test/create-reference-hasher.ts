import xxhash from "xxhash-wasm";

import type { XXHash64Options } from "../src/types/xxhash.type";

/** Hasher based on the xxhash-wasm package, to compare our implementations with */
export const createReferenceHasher = async () => {
  const api = await xxhash();
  const toBigint = (input: string, options?: XXHash64Options): bigint =>
    api.h64(input, options?.seed);
  return {
    toBigint,
    toSigned64: (input: string, options?: XXHash64Options): bigint =>
      BigInt.asIntN(64, toBigint(input, options)),
    toSafeInteger: (input: string, options?: XXHash64Options): number =>
      Number(BigInt.asUintN(53, toBigint(input, options))),
  };
};

export type ReferenceHasher = Awaited<ReturnType<typeof createReferenceHasher>>;
