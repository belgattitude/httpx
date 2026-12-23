import { rapidhashV1 as rapidhashV1PureJs } from "../rapidhash-purejs/rapidhash-v1";
import { createWasmHash, type Hash64 } from "../utils/create-wasm-hash";
import { rapidhashV1Base64 } from "./rapidhash-v1-base64";

/** Compile the inlined wasm, or return the pure js version if it's refused */
export const compileRapidhashV1 = (): Hash64 => {
  try {
    return createWasmHash(
      new WebAssembly.Module(
        Uint8Array.from(
          atob(rapidhashV1Base64),
          (char) => char.codePointAt(0) ?? 0
        )
      )
    );
  } catch {
    // Not allowed everywhere, e.g. with a strict CSP
    return (input, seed) => rapidhashV1PureJs(input, seed).getBigInt64(0);
  }
};

let rapidhashV1: Hash64 | undefined;

/** Same as `compileRapidhashV1`, compiled once */
export const getRapidhashV1 = (): Hash64 => {
  rapidhashV1 ??= compileRapidhashV1();
  return rapidhashV1;
};
