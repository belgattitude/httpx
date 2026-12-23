/* oxlint-disable no-bitwise, unicorn/prefer-math-trunc, unicorn/prefer-code-point, typescript/no-non-null-assertion -- hot path on 32-bit integers, the indexes are always in range */

/**
 * Rapidhash V1 on pairs of 32-bit integers (low, high), BigInt arithmetic
 * being much slower. Intermediate values are signed (`| 0`) to remain int32 in
 * the js engines, `>>> 0` is only used when the magnitude matters.
 *
 * Based on rapidhash, Copyright (C) 2024 Nicolas De Carli, BSD 2-Clause License,
 * itself based on wyhash, by Wang Yi.
 *
 * @see https://github.com/Nicoshev/rapidhash/blob/rapidhash_v1.0/rapidhash.h
 */

// The default secret
const S0L = 0xaa_6c_78_a5 | 0;
const S0H = 0x2d_35_8d_cc | 0;
const S1L = 0x96_2e_ac_c9 | 0;
const S1H = 0x8b_b8_4b_93 | 0;
const S2L = 0xd4_33_d4_a3 | 0;
const S2H = 0x4b_33_a6_2e | 0;

/** Low 32 bits of a product */
const mul = Math.imul;

/**
 * High 32 bits of the 64-bit product of two unsigned integers.
 *
 * `a * b` might exceed 2^53, but once the exact low word is subtracted the
 * rounding error is below 2^-20 of the high word: adding 0.5 before truncating
 * always gives the exact result.
 */
const mulHigh = (a: number, b: number): number =>
  (((a >>> 0) * (b >>> 0) - (mul(a, b) >>> 0)) / 4_294_967_296 + 0.5) | 0;

/**
 * Carry of a 32-bit addition, given the sum and one of its operands.
 *
 * `| 0` rather than `? 1 : 0`: the js engines compile the latter to a branch,
 * which the cpu can't predict on hashed data.
 */
const carry = (sum: number, operand: number): number =>
  ((sum >>> 0 < operand >>> 0) as unknown as number) | 0;

/** Up to this length, a js loop is faster than the native TextEncoder */
const MAX_ASCII_LOOP = 32;
/** Up to this length, the shared buffer is used: no allocation */
const MAX_SHARED = 1024;

const encoder = new TextEncoder();
// An utf-16 code unit takes at most 3 bytes in utf-8
const shared = new Uint8Array(MAX_SHARED * 3);
const sharedView = new DataView(shared.buffer);
/** The 3 lanes of the stripes, or the last output of `mix` or `multiply` */
const state = new Int32Array(6);
/** Holds the seed, then the hash */
const result = new DataView(new ArrayBuffer(8));

/** 128-bit product of (al, ah) * (bl, bh), as 4 words in `state` */
const multiply = (al: number, ah: number, bl: number, bh: number): void => {
  const x = mul(al, bh);
  const y = mul(ah, bl);
  const z = mul(ah, bh);
  let r1 = (mulHigh(al, bl) + x) | 0;
  let c = carry(r1, x);
  r1 = (r1 + y) | 0;
  c += carry(r1, y);
  const t = mulHigh(al, bh);
  let r2 = (t + mulHigh(ah, bl)) | 0;
  let d = carry(r2, t);
  r2 = (r2 + z) | 0;
  d += carry(r2, z);
  r2 = (r2 + c) | 0;
  d += carry(r2, c);
  state[0] = mul(al, bl);
  state[1] = r1;
  state[2] = r2;
  state[3] = mulHigh(ah, bh) + d;
};

/**
 * Xor both halves of the 128-bit product (al, ah) * (bl, bh), in the `lane`
 * and `lane + 1` words of `state`.
 *
 * Doesn't use `multiply`: the js engines don't optimize the writes away.
 */
const mix = (
  al: number,
  ah: number,
  bl: number,
  bh: number,
  lane: number
): void => {
  const x = mul(al, bh);
  const y = mul(ah, bl);
  const z = mul(ah, bh);
  let r1 = (mulHigh(al, bl) + x) | 0;
  let c = carry(r1, x);
  r1 = (r1 + y) | 0;
  c += carry(r1, y);
  const t = mulHigh(al, bh);
  let r2 = (t + mulHigh(ah, bl)) | 0;
  let d = carry(r2, t);
  r2 = (r2 + z) | 0;
  d += carry(r2, z);
  r2 = (r2 + c) | 0;
  d += carry(r2, c);
  state[lane] = mul(al, bl) ^ r2;
  state[lane + 1] = r1 ^ (mulHigh(ah, bh) + d);
};

let lastSeed: bigint | undefined;
let mixedLow = 0;
let mixedHigh = 0;

/** The first step only depends on the seed: kept, as it rarely changes */
const mixSeed = (seed: bigint): void => {
  // Wraps the seed to 64 bits
  result.setBigInt64(0, seed);
  const high = result.getInt32(0);
  const low = result.getInt32(4);
  mix(low ^ S0L, high ^ S0H, S1L, S1H, 0);
  mixedLow = low ^ state[0]!;
  mixedHigh = high ^ state[1]!;
  lastSeed = seed;
};

/**
 * Consume the bytes remaining after the stripes and write the result.
 *
 * `pos` is the position of the first one, `low` and `high` the current seed.
 */
const finish = (
  view: DataView,
  length: number,
  pos: number,
  low: number,
  high: number
): DataView => {
  let l = low;
  let h = high;
  let al = 0;
  let ah = 0;
  let bl = 0;
  let bh = 0;
  if (length > 16) {
    const left = length - pos;
    if (left > 16) {
      mix(
        view.getInt32(pos, true) ^ S2L,
        view.getInt32(pos + 4, true) ^ S2H,
        view.getInt32(pos + 8, true) ^ l ^ S1L,
        view.getInt32(pos + 12, true) ^ h ^ S1H,
        0
      );
      l = state[0]!;
      h = state[1]!;
      if (left > 32) {
        mix(
          view.getInt32(pos + 16, true) ^ S2L,
          view.getInt32(pos + 20, true) ^ S2H,
          view.getInt32(pos + 24, true) ^ l,
          view.getInt32(pos + 28, true) ^ h,
          0
        );
        l = state[0]!;
        h = state[1]!;
      }
    }
    // The last 16 bytes, some of them might have been consumed already
    al = view.getInt32(length - 16, true);
    ah = view.getInt32(length - 12, true);
    bl = view.getInt32(length - 8, true);
    bh = view.getInt32(length - 4, true);
  } else if (length > 3) {
    const last = length - 4;
    // 4 from 8 bytes, else 0
    const delta = (length & 24) >> (length >> 3);
    ah = view.getInt32(0, true);
    al = view.getInt32(last, true);
    bh = view.getInt32(delta, true);
    bl = view.getInt32(last - delta, true);
  } else if (length > 0) {
    // The first, middle and last bytes
    ah = (view.getUint8(0) << 24) | view.getUint8(length >> 1);
    al = view.getUint8(length - 1);
  }

  multiply(al ^ S1L, ah ^ S1H, bl ^ l, bh ^ h);
  mix(
    state[0]! ^ S0L ^ length,
    state[1]! ^ S0H,
    state[2]! ^ S1L,
    state[3]! ^ S1H,
    0
  );
  result.setInt32(0, state[1]!);
  result.setInt32(4, state[0]!);
  return result;
};

/**
 * Hash the utf-8 bytes of a string.
 *
 * @returns a view of the 64-bit hash (big-endian). It's shared: read it before
 *   the next call.
 */
export const rapidhashV1 = (input: string, seed: bigint): DataView => {
  if (seed !== lastSeed) {
    mixSeed(seed);
  }

  let view = sharedView;
  let { length } = input;
  let pos = 0;

  // Encode in utf-8, `pos` reaches the length when the js loop is enough
  if (length <= MAX_ASCII_LOOP) {
    for (; pos < length; pos++) {
      const code = input.charCodeAt(pos);
      if (code > 127) {
        break;
      }
      shared[pos] = code;
    }
  }
  if (length > MAX_SHARED) {
    const bytes = encoder.encode(input);
    ({ length } = bytes);
    view = new DataView(bytes.buffer, bytes.byteOffset);
  } else if (pos < length) {
    length = encoder.encodeInto(input, shared).written;
  }
  pos = 0;

  let l = mixedLow ^ length;
  let h = mixedHigh;

  if (length > 48) {
    state.fill(l);
    state[1] = h;
    state[3] = h;
    state[5] = h;
    // Stripes of 48 bytes
    do {
      mix(
        view.getInt32(pos, true) ^ S0L,
        view.getInt32(pos + 4, true) ^ S0H,
        view.getInt32(pos + 8, true) ^ state[0]!,
        view.getInt32(pos + 12, true) ^ state[1],
        0
      );
      mix(
        view.getInt32(pos + 16, true) ^ S1L,
        view.getInt32(pos + 20, true) ^ S1H,
        view.getInt32(pos + 24, true) ^ state[2]!,
        view.getInt32(pos + 28, true) ^ state[3],
        2
      );
      mix(
        view.getInt32(pos + 32, true) ^ S2L,
        view.getInt32(pos + 36, true) ^ S2H,
        view.getInt32(pos + 40, true) ^ state[4]!,
        view.getInt32(pos + 44, true) ^ state[5],
        4
      );
      pos += 48;
    } while (pos + 48 <= length);
    l = state[0]! ^ state[2]! ^ state[4]!;
    h = state[1] ^ state[3] ^ state[5];
  }

  return finish(view, length, pos, l, h);
};
