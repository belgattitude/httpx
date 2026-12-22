/* oxlint-disable no-bitwise, unicorn/prefer-math-trunc, unicorn/prefer-code-point, typescript/no-non-null-assertion -- hot path on 32-bit integers, the indexes are always in range */

/**
 * XXH64 on pairs of 32-bit integers (low, high), BigInt arithmetic being
 * much slower. Intermediate values are signed (`| 0`) to remain int32 in the
 * js engines, `>>> 0` is only used when the magnitude matters.
 *
 * @see https://github.com/Cyan4973/xxHash/blob/dev/doc/xxhash_spec.md
 */

const P1L = 0x85_eb_ca_87 | 0;
const P1H = 0x9e_37_79_b1 | 0;
const P2L = 0x27_d4_eb_4f | 0;
const P2H = 0xc2_b2_ae_3d | 0;
const P3L = 0x9e_37_79_f9 | 0;
const P3H = 0x16_56_67_b1 | 0;
const P4L = 0xc2_b2_ae_63 | 0;
const P4H = 0x85_eb_ca_77 | 0;
const P5L = 0x16_56_67_c5 | 0;
const P5H = 0x27_d4_eb_2f | 0;

/** Low 32 bits of a product */
const mul = Math.imul;

/**
 * High 32 bits of the 64-bit product (al, ah) * (bl, bh).
 *
 * `al * bl` might exceed 2^53, but once the exact low word is subtracted the
 * rounding error is below 2^-20 of the high word: adding 0.5 before truncating
 * always gives the exact result.
 */
const mulHigh = (al: number, ah: number, bl: number, bh: number): number =>
  (((((al >>> 0) * (bl >>> 0) - (mul(al, bl) >>> 0)) / 4_294_967_296 + 0.5) |
    0) +
    mul(al, bh) +
    mul(ah, bl)) |
  0;

/** Carry of a 32-bit addition, given the sum and one of its operands */
const carry = (sum: number, operand: number): number =>
  sum >>> 0 < operand >>> 0 ? 1 : 0;

/** Up to this length, a js loop is faster than the native TextEncoder */
const MAX_ASCII_LOOP = 32;
/** Up to this length, the shared buffer is used: no allocation */
const MAX_SHARED = 1024;

const encoder = new TextEncoder();
// An utf-16 code unit takes at most 3 bytes in utf-8
const shared = new Uint8Array(MAX_SHARED * 3);
const sharedView = new DataView(shared.buffer);
const accumulators = new Int32Array(8);
const result = new DataView(new ArrayBuffer(8));

/** Encode the input in the shared buffer and return its length in bytes */
const writeShared = (input: string): number => {
  const { length } = input;
  if (length <= MAX_ASCII_LOOP) {
    let i = 0;
    for (; i < length; i++) {
      const code = input.charCodeAt(i);
      if (code > 127) {
        break;
      }
      shared[i] = code;
    }
    if (i === length) {
      return length;
    }
  }
  return encoder.encodeInto(input, shared).written;
};

/**
 * Hash the utf-8 bytes of a string.
 *
 * @returns a view on the 64-bit hash in little-endian. It's shared: read it
 *   before the next call.
 */
export const xxh64 = (
  input: string,
  seedLow: number,
  seedHigh: number
): DataView => {
  let view = sharedView;
  let length: number;
  if (input.length > MAX_SHARED) {
    const bytes = encoder.encode(input);
    ({ length } = bytes);
    view = new DataView(bytes.buffer, bytes.byteOffset, length);
  } else {
    length = writeShared(input);
  }

  const acc = accumulators;
  let pos = 0;
  let l: number;
  let h: number;

  if (length >= 32) {
    // seed + P1 + P2, seed + P2, seed, seed - P1
    l = (seedLow + P2L) | 0;
    h = (seedHigh + P2H + carry(l, P2L)) | 0;
    acc[2] = l;
    acc[3] = h;
    acc[0] = l + P1L;
    acc[1] = h + P1H + carry(l + P1L, P1L);
    acc[4] = seedLow;
    acc[5] = seedHigh;
    acc[6] = seedLow - P1L;
    acc[7] = seedHigh - P1H - carry(seedLow, P1L);

    // Stripes of 32 bytes
    while (pos + 32 <= length) {
      for (let i = 0; i < 8; i += 2) {
        const a = view.getInt32(pos, true);
        const b = view.getInt32(pos + 4, true);
        const x = mul(a, P2L);
        l = (acc[i]! + x) | 0;
        h = (acc[i + 1]! + mulHigh(a, b, P2L, P2H) + carry(l, x)) | 0;
        const rl = (l << 31) | (h >>> 1);
        const rh = (h << 31) | (l >>> 1);
        acc[i] = mul(rl, P1L);
        acc[i + 1] = mulHigh(rl, rh, P1L, P1H);
        pos += 8;
      }
    }

    // Converge: rotate by 1, 7, 12, 18 and sum
    l = 0;
    h = 0;
    for (let i = 0; i < 8; i += 2) {
      const a = acc[i]!;
      const b = acc[i + 1]!;
      const r = i * 3 + (i < 3 ? 1 : 0);
      const x = (a << r) | (b >>> (32 - r));
      l = (l + x) | 0;
      h = (h + ((b << r) | (a >>> (32 - r))) + carry(l, x)) | 0;
    }

    // Merge the accumulators
    for (let i = 0; i < 8; i += 2) {
      const a = acc[i]!;
      const x = mul(a, P2L);
      const y = mulHigh(a, acc[i + 1]!, P2L, P2H);
      const rl = (x << 31) | (y >>> 1);
      const rh = (y << 31) | (x >>> 1);
      l ^= mul(rl, P1L);
      h ^= mulHigh(rl, rh, P1L, P1H);
      const m = mul(l, P1L);
      h = mulHigh(l, h, P1L, P1H);
      l = (m + P4L) | 0;
      h = (h + P4H + carry(l, m)) | 0;
    }
  } else {
    l = (seedLow + P5L) | 0;
    h = (seedHigh + P5H + carry(l, P5L)) | 0;
  }

  l = (l + length) | 0;
  h = (h + carry(l, length)) | 0;

  // Remaining bytes, by 8, 4 then 1
  for (; pos + 8 <= length; pos += 8) {
    const a = view.getInt32(pos, true);
    const x = mul(a, P2L);
    const y = mulHigh(a, view.getInt32(pos + 4, true), P2L, P2H);
    let rl = (x << 31) | (y >>> 1);
    let rh = (y << 31) | (x >>> 1);
    l ^= mul(rl, P1L);
    h ^= mulHigh(rl, rh, P1L, P1H);
    rl = (l << 27) | (h >>> 5);
    rh = (h << 27) | (l >>> 5);
    const m = mul(rl, P1L);
    l = (m + P4L) | 0;
    h = (mulHigh(rl, rh, P1L, P1H) + P4H + carry(l, m)) | 0;
  }
  if (pos + 4 <= length) {
    const a = view.getInt32(pos, true);
    l ^= mul(a, P1L);
    h ^= mulHigh(a, 0, P1L, P1H);
    const rl = (l << 23) | (h >>> 9);
    const rh = (h << 23) | (l >>> 9);
    const m = mul(rl, P2L);
    l = (m + P3L) | 0;
    h = (mulHigh(rl, rh, P2L, P2H) + P3H + carry(l, m)) | 0;
    pos += 4;
  }
  for (; pos < length; pos++) {
    const a = view.getUint8(pos);
    l ^= mul(a, P5L);
    h ^= mulHigh(a, 0, P5L, P5H);
    const rl = (l << 11) | (h >>> 21);
    const rh = (h << 11) | (l >>> 21);
    l = mul(rl, P1L);
    h = mulHigh(rl, rh, P1L, P1H);
  }

  // Avalanche
  l ^= h >>> 1;
  h = mulHigh(l, h, P2L, P2H);
  l = mul(l, P2L);
  l ^= (l >>> 29) | (h << 3);
  h ^= h >>> 29;
  h = mulHigh(l, h, P3L, P3H);
  l = mul(l, P3L);

  result.setInt32(0, l ^ h, true);
  result.setInt32(4, h, true);
  return result;
};
