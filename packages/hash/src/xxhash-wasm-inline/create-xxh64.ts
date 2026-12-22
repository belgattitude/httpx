/** Hash the utf-8 bytes of a string, as a signed or unsigned 64-bit integer */
export type Xxh64 = (input: string, seed: bigint) => bigint;

type Xxh64Exports = {
  /** memory */
  m: WebAssembly.Memory;
  /** xxh64 */
  h: (pos: number, length: number, seed: bigint) => bigint;
};

const PAGE_SIZE = 65_536;

/** Up to this length, a js loop is faster than the native TextEncoder */
const MAX_ASCII_LOOP = 32;

export const createXxh64 = (module: WebAssembly.Module): Xxh64 => {
  const { m: memory, h: hash } = new WebAssembly.Instance(module)
    .exports as Xxh64Exports;
  const encoder = new TextEncoder();
  let bytes = new Uint8Array(memory.buffer);

  return (input, seed) => {
    const { length } = input;
    let pos = 0;
    if (length <= MAX_ASCII_LOOP) {
      for (; pos < length; pos++) {
        // oxlint-disable-next-line unicorn/prefer-code-point -- hot path
        const code = input.charCodeAt(pos);
        if (code > 127) {
          break;
        }
        bytes[pos] = code;
      }
      if (pos === length) {
        return hash(0, length, seed);
      }
    }
    // An utf-16 code unit takes at most 3 bytes in utf-8
    const missing = length * 3 - bytes.length;
    if (missing > 0) {
      memory.grow(Math.ceil(missing / PAGE_SIZE));
      // growing detaches the previous buffer
      bytes = new Uint8Array(memory.buffer);
    }
    return hash(0, encoder.encodeInto(input, bytes).written, seed);
  };
};
