import { describe, test } from "vitest";

import { createRapidHashV1 } from "../../src/rapidhash";
import { createRapidHashV1 as createRapidHashPureJs } from "../../src/rapidhash-purejs";
import { createXXHash64 } from "../../src/xxhash";
import { createXXHash64 as createXXHashPureJs } from "../../src/xxhash-purejs";
import { benchOptions } from "../bench-options";

const createStrings = (length: number) =>
  Array.from({ length: 4 }, (_, i) =>
    `string${i}`.repeat(Math.ceil(length / 7)).slice(0, length)
  );

const scenarios = [
  { name: "16 chars", strings: createStrings(16) },
  { name: "128 chars", strings: createStrings(128) },
  { name: "1k chars", strings: createStrings(1024) },
  { name: "100k chars", strings: createStrings(100_000) },
];

const hashers = {
  "rapidhash (inlined wasm)": createRapidHashV1(),
  "rapidhash purejs": createRapidHashPureJs(),
  "xxhash (inlined wasm)": createXXHash64(),
  "xxhash purejs": createXXHashPureJs(),
};

describe(`rapidhash V1 vs xxHash64`, () => {
  test.for(scenarios)(`$name`, async ({ strings }, { bench }) => {
    await bench.compare(
      ...Object.entries(hashers).map(([name, hasher]) =>
        bench(name, () => {
          for (const v of strings) {
            hasher.toBigint(v);
          }
        })
      ),
      benchOptions
    );
  });
});
