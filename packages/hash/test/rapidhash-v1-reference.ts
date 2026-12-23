/* oxlint-disable no-bitwise -- 64-bit arithmetic */
/**
 * Direct translation of the C code with bigints, to compare our implementations
 * with: slow, but easy to check.
 *
 * @see https://github.com/Nicoshev/rapidhash/blob/rapidhash_v1.0/rapidhash.h
 */
const secret = [
  0x2d_35_8d_cc_aa_6c_78_a5n,
  0x8b_b8_4b_93_96_2e_ac_c9n,
  0x4b_33_a6_2e_d4_33_d4_a3n,
] as const;

const u64 = (value: bigint): bigint => BigInt.asUintN(64, value);
const mix = (a: bigint, b: bigint): bigint => u64(a * b) ^ ((a * b) >> 64n);

export const rapidhashV1Reference = (input: string, rawSeed = 0n): bigint => {
  const bytes = new TextEncoder().encode(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const read64 = (pos: number) => view.getBigUint64(pos, true);
  const read32 = (pos: number) => BigInt(view.getUint32(pos, true));
  const read8 = (pos: number) => BigInt(view.getUint8(pos));
  const { length } = bytes;

  let seed = u64(rawSeed);
  seed ^= mix(seed ^ secret[0], secret[1]) ^ BigInt(length);
  let a = 0n;
  let b = 0n;

  if (length <= 16) {
    if (length >= 4) {
      const last = length - 4;
      const delta = (length & 24) >> (length >> 3);
      a = (read32(0) << 32n) | read32(last);
      b = (read32(delta) << 32n) | read32(last - delta);
    } else if (length > 0) {
      a = (read8(0) << 56n) | (read8(length >> 1) << 32n) | read8(length - 1);
    }
  } else {
    let pos = 0;
    let left = length;
    if (left > 48) {
      let see1 = seed;
      let see2 = seed;
      do {
        seed = mix(read64(pos) ^ secret[0], read64(pos + 8) ^ seed);
        see1 = mix(read64(pos + 16) ^ secret[1], read64(pos + 24) ^ see1);
        see2 = mix(read64(pos + 32) ^ secret[2], read64(pos + 40) ^ see2);
        pos += 48;
        left -= 48;
      } while (left >= 48);
      seed ^= see1 ^ see2;
    }
    if (left > 16) {
      seed = mix(read64(pos) ^ secret[2], read64(pos + 8) ^ seed ^ secret[1]);
      if (left > 32) {
        seed = mix(read64(pos + 16) ^ secret[2], read64(pos + 24) ^ seed);
      }
    }
    a = read64(length - 16);
    b = read64(length - 8);
  }

  const product = (a ^ secret[1]) * (b ^ seed);
  return mix(
    u64(product) ^ secret[0] ^ BigInt(length),
    (product >> 64n) ^ secret[1]
  );
};
