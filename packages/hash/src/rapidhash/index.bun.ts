/**
 * Bun has a native rapidhash V1: same hashes, faster than wasm. Older versions
 * use the inlined wasm. Selected by the "bun" export condition.
 */
import type { RapidHashV1DefaultOptions } from "../types/rapidhash.type";
import type { Hash64 } from "../utils/create-wasm-hash";
import { getRapidhashV1 } from "./get-rapidhash-v1";
import { RapidHashV1 } from "./rapidhash-v1";

export type {
  RapidHashV1DefaultOptions,
  RapidHashV1Options,
} from "../types/rapidhash.type";
export type { RapidHashV1 } from "./rapidhash-v1";

// The part of the Bun global used here, to not depend on its types
declare const Bun: {
  version: string;
  semver?: { satisfies: (version: string, range: string) => boolean };
  hash: { rapidhash: Hash64 };
};

let rapidhashV1: Hash64 | undefined;

/**
 * Before 1.3.0 the native hash can't be used: depending on the version it's
 * missing or differs on some lone surrogates.
 */
const isNativeSupported = (): boolean =>
  Bun.semver?.satisfies(Bun.version, ">=1.3.0") === true;

export const createRapidHashV1 = (
  options?: RapidHashV1DefaultOptions
): RapidHashV1 => {
  // checked once
  rapidhashV1 ??= isNativeSupported() ? Bun.hash.rapidhash : getRapidhashV1();
  return new RapidHashV1(rapidhashV1, options);
};
