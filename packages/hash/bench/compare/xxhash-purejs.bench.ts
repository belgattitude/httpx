import { describe, test } from "vitest";

import { createXXHash64 as createXXHash } from "../../src/xxhash";
import { createXXHash64 as createPurejs } from "../../src/xxhash-purejs";
import { createXXHash64 as createWasm } from "../../src/xxhash-wasm";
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

describe(`xxHash64 purejs vs wasm`, () => {
  test.for(scenarios)(`$name`, async ({ strings }, { bench }) => {
    const purejs = createPurejs();
    const wasm = await createWasm();
    const wasmInline = createXXHash();
    await bench.compare(
      bench(`purejs`, () => {
        for (const v of strings) {
          purejs.toBigint(v);
        }
      }),
      bench(`wasm`, () => {
        for (const v of strings) {
          wasm.toBigint(v);
        }
      }),
      bench(`xxhash (inlined wasm)`, () => {
        for (const v of strings) {
          wasmInline.toBigint(v);
        }
      }),
      benchOptions
    );
  });
});
