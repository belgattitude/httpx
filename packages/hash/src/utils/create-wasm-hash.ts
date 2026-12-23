/** Hash the utf-8 bytes of a string, as a signed or unsigned 64-bit integer */
export type Hash64 = (input: string, seed: bigint) => bigint;

type WasmExports = {
  /** memory */
  m: WebAssembly.Memory;
  /** hash the first `length` bytes of the memory */
  h: (length: number, seed: bigint) => bigint;
};

const PAGE_SIZE = 65_536;

/** Up to this length, a js loop is faster than the native TextEncoder */
const MAX_ASCII_LOOP = 32;

/** Wrap a module compiled by scripts/build-wasm.ts */
export const createWasmHash = (module: WebAssembly.Module): Hash64 => {
  const { m: memory, h: hash } = new WebAssembly.Instance(module)
    .exports as WasmExports;
  const encoder = new TextEncoder();
  let bytes = new Uint8Array(memory.buffer);

  /** Write the utf-8 bytes at the start of the memory, return their length */
  const encode = (input: string): number => {
    // An utf-16 code unit takes at most 3 bytes in utf-8
    const missing = input.length * 3 - bytes.length;
    if (missing > 0) {
      memory.grow(Math.ceil(missing / PAGE_SIZE));
      // growing detaches the previous buffer
      bytes = new Uint8Array(memory.buffer);
    }
    return encoder.encodeInto(input, bytes).written;
  };

  return (input, seed) => {
    const { length } = input;
    let pos = 0;
    // Benchmark changes with mixed inputs, not only ascii: once longer or
    // non-ascii strings have been hashed, V8 might stay 2 to 3 times slower on
    // this loop. The local variable and writing 1 character at once avoid it.
    if (length <= MAX_ASCII_LOOP) {
      const target = bytes;
      for (; pos < length; pos++) {
        // oxlint-disable-next-line unicorn/prefer-code-point -- hot path
        const code = input.charCodeAt(pos);
        if (code > 127) {
          break;
        }
        target[pos] = code;
      }
    }
    // A single call to `hash` is faster than one per case
    return hash(pos === length ? length : encode(input), seed);
  };
};
