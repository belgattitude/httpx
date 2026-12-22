// By package name: selects the build of the runtime (native in Bun, .wasm file in Cloudflare)
import { createXXHash64 } from "@httpx/hash/xxhash";
/* oxlint-disable no-bitwise -- pseudo-random generator */
import { expectTypeOf } from "vitest";

import {
  createReferenceHasher,
  type ReferenceHasher,
} from "../../test/create-reference-hasher";
import type { SignedInt64 } from "../types/signed-int64.type";

describe("XXHash64 (automatic)", () => {
  const hasher = createXXHash64();
  let wasm: ReferenceHasher;

  beforeAll(async () => {
    wasm = await createReferenceHasher();
  });

  describe("known hashes", () => {
    it.each([
      ["", 0xef_46_db_37_51_d8_e9_99n],
      ["a", 0xd2_4e_c4_f1_a9_8c_6e_5bn],
      ["abc", 0x44_bc_2c_f5_ad_77_09_99n],
      ["known string", 4_605_036_177_168_426_352n],
    ])("should hash %j", (input, expected) => {
      expect(hasher.toBigint(input)).toBe(expected);
    });

    it("should hash a long string as a signed integer", () => {
      const hash = hasher.toSigned64("long string".repeat(20));

      expect(hash).toBe(-8_545_599_274_714_813_119n);

      expectTypeOf(hash).toEqualTypeOf<SignedInt64>();
    });

    it.each([
      ["", 0x6_db_37_51_d8_e9_99],
      ["a", 0xe_c4_f1_a9_8c_6e_5b],
      ["abc", 0x1c_2c_f5_ad_77_09_99],
    ])("should hash %j as a safe integer", (input, expected) => {
      const hash = hasher.toSafeInteger(input);

      expect(hash).toBe(expected);
      expect(Number.isSafeInteger(hash)).toBe(true);

      expectTypeOf(hash).toEqualTypeOf<number>();
    });
  });

  describe("parity with xxhash-wasm", () => {
    const seeds = [
      0n,
      1n,
      42n,
      0xff_ff_ff_ffn,
      0x1_00_00_00_00n,
      0x9e_37_79_b1_85_eb_ca_87n,
      2n ** 64n - 1n,
      // out of range seeds are wrapped to 64 bits
      -1n,
      2n ** 64n + 7n,
    ];

    // Deterministic pseudo-random generator (mulberry32)
    const createRandom = (seed: number) => {
      let state = seed;
      return (max: number) => {
        state = Math.trunc(state + 0x6d_2b_79_f5);
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) % max;
      };
    };

    const alphabets = {
      ascii: Array.from({ length: 128 }, (_, i) => String.fromCodePoint(i)),
      unicode: [
        "a",
        "b",
        " ",
        "é",
        "漢",
        "字",
        "😀",
        "\uD83D",
        "\uDE00",
        "\u0000",
        "\uFFFF",
      ],
    };

    it.each(["ascii", "unicode"] as const)(
      "should match for every length (%s)",
      (name) => {
        const random = createRandom(1);
        const alphabet = alphabets[name];
        const lengths = [
          ...Array.from({ length: 200 }, (_, i) => i),
          // around the size of the shared buffer
          1022,
          1023,
          1024,
          1025,
          1026,
          3072,
          3073,
          50_000,
        ];
        const mismatches: { length: number; seed: bigint }[] = [];
        for (const length of lengths) {
          const input = Array.from(
            { length },
            () => alphabet[random(alphabet.length)]
          ).join("");
          for (const seed of seeds) {
            if (
              hasher.toBigint(input, { seed }) !==
                wasm.toBigint(input, { seed }) ||
              hasher.toSigned64(input, { seed }) !==
                wasm.toSigned64(input, { seed }) ||
              hasher.toSafeInteger(input, { seed }) !==
                wasm.toSafeInteger(input, { seed })
            ) {
              mismatches.push({ length, seed });
            }
          }
        }

        expect(mismatches).toStrictEqual([]);
      }
    );
  });

  it("should match with a non-ascii character at every position", () => {
    const mismatches: string[] = [];
    for (let length = 1; length <= 40; length++) {
      for (let pos = 0; pos < length; pos++) {
        for (const char of ["\u0080", "é", "漢", "\uD83D"]) {
          const input = "a".repeat(pos) + char + "b".repeat(length - pos - 1);
          if (hasher.toBigint(input) !== wasm.toBigint(input)) {
            mismatches.push(input);
          }
        }
      }
    }

    expect(mismatches).toStrictEqual([]);
  });

  describe("seeds and options", () => {
    it("should use the provided defaultSeed when none is passed", () => {
      const seed = 2n ** 40n + 42n;
      const withDefault = createXXHash64({ defaultSeed: seed });

      expect(withDefault.toBigint("abc")).toBe(wasm.toBigint("abc", { seed }));
      expect(withDefault.toSafeInteger("abc")).toBe(
        wasm.toSafeInteger("abc", { seed })
      );
    });

    it("should read the current defaultSeed on each call, like wasm", () => {
      const withDefault = createXXHash64();
      withDefault.options.defaultSeed = 42n;

      expect(withDefault.toBigint("abc")).toBe(
        wasm.toBigint("abc", { seed: 42n })
      );
    });

    it("explicit seed should override the defaultSeed", () => {
      const withDefault = createXXHash64({ defaultSeed: 42n });

      expect(withDefault.toBigint("abc", { seed: 0n })).toBe(
        hasher.toBigint("abc")
      );
      expect(withDefault.toBigint("abc")).not.toBe(hasher.toBigint("abc"));
    });
  });
});
