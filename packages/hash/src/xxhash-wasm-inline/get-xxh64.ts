import { xxh64 as xxh64PureJs } from "../xxhash-purejs/xxh64";
import { createXxh64, type Xxh64 } from "./create-xxh64";
import { xxh64Base64 } from "./xxh64-base64";

/** Compile the inlined wasm, or return the pure js version if it's refused */
export const compileXxh64 = (): Xxh64 => {
  try {
    return createXxh64(
      new WebAssembly.Module(
        Uint8Array.from(atob(xxh64Base64), (char) => char.codePointAt(0) ?? 0)
      )
    );
  } catch {
    // Not allowed everywhere, ie: Cloudflare Workers or a strict CSP
    return (input, seed) => xxh64PureJs(input, seed).getBigInt64(0);
  }
};

let xxh64: Xxh64 | undefined;

/** Same as `compileXxh64`, compiled once */
export const getXxh64 = (): Xxh64 => {
  xxh64 ??= compileXxh64();
  return xxh64;
};
