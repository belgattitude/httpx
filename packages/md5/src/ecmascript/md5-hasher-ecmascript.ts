import type { ResumableMd5Hasher } from "../types.ts";
import { assertUint8Array } from "../utils/assert-uint8array.ts";
import {
  hex,
  md5cycle,
  type NumberQuadlets,
  type SixteenNumberArray,
} from "./md5-ecmascript.ts";

const UINT32 = 4_294_967_296;

/** Little-endian 32-bit word at `offset` */
const readWord = (bytes: Uint8Array, offset: number): number =>
  bytes[offset]! |
  (bytes[offset + 1]! << 8) |
  (bytes[offset + 2]! << 16) |
  (bytes[offset + 3]! << 24);

/**
 * Create a md5 hasher whose progress can be saved with `exportState()`, and
 * resumed later by passing the state back. Pure javascript on all runtimes,
 * gives the same hashes as `md5()` and `node:crypto`.
 *
 * @example
 * ```typescript
 * import { createResumableMd5Hasher } from '@httpx/md5';
 *
 * const hasher = createResumableMd5Hasher();
 * hasher.update(firstPart);
 * const state = hasher.exportState(); // Uint8Array, 24 to 87 bytes
 *
 * // later, maybe elsewhere
 * const resumed = createResumableMd5Hasher(state);
 * resumed.update(secondPart);
 * resumed.digest(); // same as md5 of firstPart + secondPart
 * ```
 *
 * @throws TypeError if the state is invalid
 */
export const createResumableMd5Hasher = (
  state?: Uint8Array
): ResumableMd5Hasher => {
  const words = Array.from<number>({ length: 16 }) as SixteenNumberArray;
  // bytes waiting for a complete 64-byte block: length % 64 of them
  const block = new Uint8Array(64);
  let quad: NumberQuadlets = [
    1_732_584_193, -271_733_879, -1_732_584_194, 271_733_878,
  ];
  let length = 0;

  const cycle = (
    target: NumberQuadlets,
    bytes: Uint8Array,
    offset: number
  ): void => {
    for (let i = 0; i < 16; i++) {
      words[i] = readWord(bytes, offset + i * 4);
    }
    md5cycle(target, words);
  };

  if (state !== undefined) {
    assertUint8Array(state);
    const hi = state.length >= 24 ? readWord(state, 20) >>> 0 : 0;
    length = state.length >= 24 ? (readWord(state, 16) >>> 0) + hi * UINT32 : 0;
    // 2^53 bytes at most, and the buffered bytes must match the length
    if (hi >= 2_097_152 || state.length !== 24 + (length % 64)) {
      throw new TypeError("Invalid md5 state");
    }
    quad = [0, 4, 8, 12].map((offset) =>
      readWord(state, offset)
    ) as NumberQuadlets;
    block.set(state.subarray(24));
  }

  const hasher: ResumableMd5Hasher = {
    update: (bytes) => {
      assertUint8Array(bytes);
      const size = bytes.length;
      const filled = length % 64;
      let pos = 0;
      length += size;
      if (filled > 0) {
        pos = Math.min(64 - filled, size);
        block.set(bytes.subarray(0, pos), filled);
        if (filled + pos < 64) {
          return hasher;
        }
        cycle(quad, block, 0);
      }
      for (; pos + 64 <= size; pos += 64) {
        cycle(quad, bytes, pos);
      }
      block.set(bytes.subarray(pos));
      return hasher;
    },

    digest: () => {
      const result = [...quad] as NumberQuadlets;
      const filled = length % 64;
      const tail = new Uint8Array(64);
      tail.set(block.subarray(0, filled));
      tail[filled] = 0x80;
      if (filled > 55) {
        cycle(result, tail, 0);
        tail.fill(0);
      }
      // the length in bits, as a little-endian 64-bit integer
      const bits = length * 8;
      for (let i = 0; i < 14; i++) {
        words[i] = readWord(tail, i * 4);
      }
      words[14] = bits | 0;
      words[15] = Math.floor(bits / UINT32);
      md5cycle(result, words);
      return hex(result);
    },

    exportState: () => {
      const filled = length % 64;
      const out = new Uint8Array(24 + filled);
      const view = new DataView(out.buffer);
      for (let i = 0; i < 4; i++) {
        view.setInt32(i * 4, quad[i]!, true);
      }
      view.setUint32(16, length % UINT32, true);
      view.setUint32(20, Math.floor(length / UINT32), true);
      out.set(block.subarray(0, filled), 24);
      return out;
    },
  };
  return hasher;
};
