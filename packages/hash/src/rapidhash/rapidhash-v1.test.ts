// By package name: selects the build of the runtime (native in Bun, .wasm file in Cloudflare)
import { createRapidHashV1 } from "@httpx/hash/rapidhash";
import { createRapidHashV1 as createPureJs } from "@httpx/hash/rapidhash-purejs";
/* oxlint-disable no-bitwise -- pseudo-random generator */
import { expectTypeOf } from "vitest";

import { rapidhashV1Reference } from "../../test/rapidhash-v1-reference";
import type { SignedInt64 } from "../types/signed-int64.type";

/** Default seed of the `rapidhash()` function in C */
const C_DEFAULT_SEED = 0xbd_d8_9a_a9_82_70_40_29n;

const alphanumeric = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Computed with the C code: length, then the hashes for the 3 seeds */
const hashesFromC: [number, bigint, bigint, bigint][] = [
  [
    0,
    0x93_22_8a_4d_e0_ee_c5_a2n,
    0x5a_6e_f7_70_74_eb_c8_4bn,
    0xd5_bb_d0_d3_bf_2f_ce_bbn,
  ],
  [
    1,
    0xf6_0a_fd_8e_64_f7_2c_4bn,
    0xc1_13_28_47_7b_c0_f5_d1n,
    0xa1_7b_dd_b3_b1_ba_09_35n,
  ],
  [
    2,
    0x1c_9d_f5_63_70_f2_a0_8en,
    0x56_44_ac_03_5e_40_d5_69n,
    0x6c_d6_9b_af_10_3d_af_c9n,
  ],
  [
    3,
    0x72_70_d9_2a_69_ea_a3_b2n,
    0x3_47_08_0f_bf_5f_cd_81n,
    0x45_cf_92_de_35_76_3b_7fn,
  ],
  [
    4,
    0x4c_54_1d_af_42_e1_52_1an,
    0x5_6b_66_b8_dc_80_2b_ccn,
    0xd8_66_6d_95_7b_72_90_30n,
  ],
  [
    7,
    0xb0_bc_d5_52_e7_e0_81_27n,
    0xe6_91_05_bd_87_38_bf_8bn,
    0xff_23_bc_50_b2_7c_44_e6n,
  ],
  [
    8,
    0x23_d9_57_4f_9a_8a_70_c0n,
    0xb6_bf_90_55_97_3a_ac_7cn,
    0x29_e8_38_b6_1c_83_ca_aan,
  ],
  [
    9,
    0x9d_89_43_ac_bd_3c_1c_13n,
    0x90_23_78_a9_0a_f0_d8_4cn,
    0x1_c4_9f_2a_db_90_f3_6en,
  ],
  [
    15,
    0x3f_4a_51_c2_7c_ef_75_07n,
    0x21_b6_86_e6_0a_01_d3_cfn,
    0x9a_b7_48_f8_e4_f1_0c_73n,
  ],
  [
    16,
    0x40_2e_ef_97_a1_1e_e3_f6n,
    0xb9_84_0d_da_73_8a_a0_78n,
    0x79_23_a8_0b_63_a5_ee_52n,
  ],
  [
    17,
    0x6_f9_c5_be_50_f5_f8_0bn,
    0x38_20_23_e4_54_ce_0f_17n,
    0x14_cd_92_a1_65_68_a4_4an,
  ],
  [
    32,
    0x23_c1_82_29_ea_95_9c_0cn,
    0x4e_d5_c3_cf_d7_b0_5e_f6n,
    0x84_da_72_9d_af_d3_00_f3n,
  ],
  [
    33,
    0x75_7a_87_d9_c6_0c_afn,
    0x99_0e_98_e2_0c_d2_6d_1cn,
    0xbd_0a_bd_9b_4e_0a_00_2bn,
  ],
  [
    48,
    0x3e_ec_25_24_f9_ff_1d_81n,
    0x98_08_db_f8_73_d1_59_09n,
    0xd7_99_1f_a5_a9_6a_d4_6fn,
  ],
  [
    49,
    0x14_cb_e7_58_87_ba_dd_2dn,
    0xa4_98_ed_7c_7e_e9_9c_dcn,
    0xd1_23_e5_eb_3b_6b_80_e4n,
  ],
  [
    64,
    0x45_80_30_bb_c3_a6_49_e6n,
    0x74_99_e8_66_3e_4c_a8_b4n,
    0x98_e7_f0_2f_89_4f_ee_41n,
  ],
  [
    65,
    0x1c_bd_9c_af_36_9b_c6_3en,
    0x65_48_e9_f8_64_0d_6d_d7n,
    0xcf_fe_cd_65_ab_5c_f6_64n,
  ],
  [
    95,
    0xa3_e9_19_a9_4f_8f_eb_b3n,
    0xeb_70_3c_a4_06_8e_1e_c3n,
    0x8a_5e_8c_b2_41_95_58_16n,
  ],
  [
    96,
    0x27_9a_9d_78_8d_00_e8_52n,
    0xf2_ba_94_39_dc_ab_ad_5bn,
    0xee_5b_2b_fd_19_45_7f_c5n,
  ],
  [
    97,
    0x7f_7d_da_57_18_93_61_97n,
    0x9e_c6_c0_b2_8b_61_f5_25n,
    0x6_7e_35_a2_96_b1_e8_66n,
  ],
  [
    143,
    0xa8_ec_a7_5d_35_77_af_39n,
    0x54_8b_ea_17_35_e9_bb_0fn,
    0xdf_10_66_4e_a5_7f_fd_acn,
  ],
  [
    144,
    0xd4_aa_08_1e_68_7b_d7_6en,
    0x7d_4c_d2_33_e8_ad_a4_6dn,
    0x16_71_e0_2e_b5_50_96_een,
  ],
  [
    145,
    0xd4_94_9a_bd_e9_8f_4a_9dn,
    0x60_8a_26_3c_52_38_aa_09n,
    0x8e_ab_03_06_2e_87_a2_4en,
  ],
  [
    1000,
    0x82_a0_70_32_b8_52_3c_64n,
    0x1c_1e_d5_22_14_19_2a_e1n,
    0xa_61_34_10_4f_75_f2_50n,
  ],
  [
    4000,
    0xbd_62_47_9b_c2_58_30_41n,
    0xa3_b9_5a_01_6f_95_d3_73n,
    0x5b_a7_e6_36_9d_f0_b9_ecn,
  ],
];

const seeds = [
  0n,
  1n,
  42n,
  0xff_ff_ff_ffn,
  0x1_00_00_00_00n,
  C_DEFAULT_SEED,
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

describe.each([
  { name: "automatic", create: createRapidHashV1 },
  { name: "purejs", create: createPureJs },
])("RapidHashV1 ($name)", ({ create }) => {
  const hasher = create();

  describe("hashes of the C code", () => {
    it.each(hashesFromC)("should hash %i characters", (length, ...expected) => {
      const input = alphanumeric.repeat(120).slice(0, length);
      const hashes = [0n, C_DEFAULT_SEED, 0xfe_dc_ba_98_76_54_32_10n].map(
        (seed) => hasher.toBigint(input, { seed })
      );

      expect(hashes).toStrictEqual(expected);
      expect(rapidhashV1Reference(input)).toBe(expected[0]);
    });

    it("should hash the utf-8 bytes", () => {
      expect(hasher.toBigint("é漢😀")).toBe(0x85_15_b4_35_23_6b_a8_a6n);
    });

    it("should hash a lone surrogate as U+FFFD", () => {
      expect(hasher.toBigint("\uD83D")).toBe(0xef_cb_f0_a1_65_51_78_9dn);
    });
  });

  describe("output formats", () => {
    it("should return a signed integer", () => {
      const hash = hasher.toSigned64("");

      expect(hash).toBe(BigInt.asIntN(64, 0x93_22_8a_4d_e0_ee_c5_a2n));
      expect(hash).toBeLessThan(0n);

      expectTypeOf(hash).toEqualTypeOf<SignedInt64>();
    });

    it("should return a safe integer", () => {
      const hash = hasher.toSafeInteger("");

      expect(hash).toBe(0x2_8a_4d_e0_ee_c5_a2);
      expect(Number.isSafeInteger(hash)).toBe(true);

      expectTypeOf(hash).toEqualTypeOf<number>();
    });
  });

  describe("parity with the reference", () => {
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
            const expected = rapidhashV1Reference(input, seed);
            if (
              hasher.toBigint(input, { seed }) !== expected ||
              hasher.toSigned64(input, { seed }) !==
                BigInt.asIntN(64, expected) ||
              hasher.toSafeInteger(input, { seed }) !==
                Number(BigInt.asUintN(53, expected))
            ) {
              mismatches.push({ length, seed });
            }
          }
        }

        expect(mismatches).toStrictEqual([]);
      }
    );

    it("should match with a non-ascii character at every position", () => {
      const mismatches: string[] = [];
      for (let length = 1; length <= 40; length++) {
        for (let pos = 0; pos < length; pos++) {
          for (const char of ["\u0080", "é", "漢", "\uD83D"]) {
            const input = "a".repeat(pos) + char + "b".repeat(length - pos - 1);
            if (hasher.toBigint(input) !== rapidhashV1Reference(input)) {
              mismatches.push(input);
            }
          }
        }
      }

      expect(mismatches).toStrictEqual([]);
    });
  });

  describe("seeds and options", () => {
    it("should use the provided defaultSeed when none is passed", () => {
      const seed = 2n ** 40n + 42n;
      const withDefault = create({ defaultSeed: seed });

      expect(withDefault.toBigint("abc")).toBe(
        rapidhashV1Reference("abc", seed)
      );
    });

    it("explicit seed should override the defaultSeed", () => {
      const withDefault = create({ defaultSeed: 42n });

      expect(withDefault.toBigint("abc", { seed: 0n })).toBe(
        hasher.toBigint("abc")
      );
      expect(withDefault.toBigint("abc")).not.toBe(hasher.toBigint("abc"));
    });

    it("should support hashers with different seeds used in turn", () => {
      const other = create({ defaultSeed: 42n });
      const hashes = Array.from({ length: 3 }, () => [
        hasher.toBigint("abc"),
        other.toBigint("abc"),
      ]);
      const expected = [
        rapidhashV1Reference("abc"),
        rapidhashV1Reference("abc", 42n),
      ];

      expect(hashes).toStrictEqual([expected, expected, expected]);
    });
  });
});
