import { rapidhashV1 as rapidhashV1PureJs } from "../rapidhash-purejs/rapidhash-v1";
import type { Hash64 } from "../utils/create-wasm-hash";
import { compileRapidhashV1, getRapidhashV1 } from "./get-rapidhash-v1";

const { Module, Instance } = WebAssembly;

const isWasmAllowed = (): boolean => {
  try {
    // The smallest valid module
    return Boolean(new Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0)));
  } catch {
    return false;
  }
};

const inputs = ["", "abc", "é漢😀\uD83D", "long string".repeat(200)];
const seeds = [0n, 2n ** 40n + 7n, -1n];

const hashAll = (hash: Hash64) =>
  inputs.flatMap((input) =>
    seeds.map((seed) => BigInt.asUintN(64, hash(input, seed)))
  );

const expected = hashAll((input, seed) =>
  rapidhashV1PureJs(input, seed).getBigUint64(0)
);

describe("compileRapidhashV1", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should use wasm when the runtime allows it", () => {
    const instantiate = vi.fn<() => void>();
    vi.stubGlobal("WebAssembly", {
      Module,
      Instance: class extends Instance {
        constructor(module: WebAssembly.Module) {
          super(module);
          instantiate();
        }
      },
    });
    const hashes = hashAll(compileRapidhashV1());

    expect(instantiate).toHaveBeenCalledTimes(isWasmAllowed() ? 1 : 0);
    expect(hashes).toStrictEqual(expected);
  });

  it("should fallback to pure js when compiling is refused", () => {
    // oxlint-disable-next-line prefer-arrow-callback -- called with new
    const refuse = vi.fn<() => void>(function refuseToCompile() {
      throw new Error("Wasm code generation disallowed by embedder");
    });
    vi.stubGlobal("WebAssembly", { Module: refuse });
    const hashes = hashAll(compileRapidhashV1());

    expect(refuse).toHaveBeenCalledOnce();
    expect(hashes).toStrictEqual(expected);
  });

  it("should fallback to pure js without WebAssembly", () => {
    vi.stubGlobal("WebAssembly", undefined);

    expect(hashAll(compileRapidhashV1())).toStrictEqual(expected);
  });
});

describe("getRapidhashV1", () => {
  it("should compile once", () => {
    expect(getRapidhashV1()).toBe(getRapidhashV1());
  });
});
