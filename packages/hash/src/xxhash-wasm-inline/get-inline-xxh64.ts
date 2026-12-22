import { createXxh64, type Xxh64 } from "./create-xxh64";
import { xxh64Base64 } from "./xxh64-base64";

let xxh64: Xxh64 | undefined;

/** Compile the inlined wasm module, once */
export const getInlineXxh64 = (): Xxh64 => {
  xxh64 ??= createXxh64(
    new WebAssembly.Module(
      Uint8Array.from(atob(xxh64Base64), (char) => char.codePointAt(0) ?? 0)
    )
  );
  return xxh64;
};
