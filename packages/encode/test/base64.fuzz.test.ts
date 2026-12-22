import type { Base64DecodeOptions } from "../src/base64/base64.types";
import { isUint8ArrayBase64Supported, testRealms } from "./test-realms";

// Seeded, reproducible pseudo random numbers (Park-Miller, exact in doubles)
const createRandom = (seed: number) => {
  let state = seed;
  return (max: number): number => {
    state = (state * 16_807) % 2_147_483_647;
    return Math.floor((state / 2_147_483_647) * max);
  };
};

const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/-_";
// Whitespace, padding, invalid ascii, latin1 and characters above 0xff whose
// low byte is a valid base64 character (ie: 'Ł' is 0x141, 'A' is 0x41)
const noise = [
  " ",
  "\n",
  "\r",
  "\t",
  "=",
  "==",
  "$",
  ".",
  "*",
  "é",
  "\u00A0",
  "Ł",
  "ű",
  "\u012B",
  "\u0100",
  "😊",
];

const random = createRandom(42);

// Valid base64 of random bytes, then 0 to 2 random mutations
const inputs = Array.from({ length: 1500 }, () => {
  const bytes = Uint8Array.from({ length: random(20) }, () => random(256));
  // btoa() rather than Buffer, also available in browsers
  const base64 = btoa(String.fromCodePoint(...bytes));
  let input =
    random(2) === 0
      ? base64
      : base64.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  for (let mutations = random(3); mutations > 0; mutations--) {
    const position = random(input.length + 1);
    const char =
      random(3) === 0
        ? alphabet.charAt(random(alphabet.length))
        : (noise[random(noise.length)] ?? "");
    const remove = random(3); // 0: insert, 1-2: replace
    input =
      input.slice(0, position) +
      char +
      input.slice(position + (remove === 0 ? 0 : 1));
  }
  return input;
});

const optionsList: Base64DecodeOptions[] = [
  undefined,
  "base64",
  "base64url",
].flatMap((alphabet) =>
  ([undefined, "loose", "strict", "stop-before-partial"] as const).map(
    (lastChunkHandling) => {
      return {
        ...(alphabet === undefined
          ? {}
          : { alphabet: alphabet as "base64" | "base64url" }),
        ...(lastChunkHandling === undefined ? {} : { lastChunkHandling }),
      };
    }
  )
);

const outcome = (fn: () => Uint8Array): string => {
  try {
    return fn().join(",");
  } catch {
    return "error";
  }
};

// Native decoder when available, otherwise atob() with the regexp based
// validation (independent of the fast paths of the other implementations)
const atobRealm = testRealms.find(([name]) => name === "atob")?.[1];
const reference = (input: string, options: Base64DecodeOptions): string => {
  if (atobRealm !== undefined && !isUint8ArrayBase64Supported) {
    return outcome(() => atobRealm.toUint8Array(input, options));
  }
  return outcome(() =>
    Uint8Array.fromBase64(
      options?.alphabet === undefined
        ? input.replaceAll("-", "+").replaceAll("_", "/")
        : input,
      {
        alphabet: options?.alphabet ?? "base64",
        lastChunkHandling: options?.lastChunkHandling ?? "loose",
      }
    )
  );
};

describe.runIf(isUint8ArrayBase64Supported || atobRealm !== undefined)(
  "Base64 decode fuzzing",
  () => {
    describe.each(testRealms)("%s", (realm, encoder) => {
      it.each(optionsList)("toUint8Array with %j", (options) => {
        const mismatches = inputs.filter(
          (input) =>
            outcome(() => encoder.toUint8Array(input, options)) !==
            reference(input, options)
        );

        expect(mismatches).toStrictEqual([]);
      });
    });
  }
);

describe.each(testRealms)("Characters above 0xff (%s)", (realm, encoder) => {
  it.each(["Zm9vŁmFy", "ŁŁŁŁ", "Zm9vYmFŁ", "Zm9v\u0141g==", "Zm9vYmF\u0179"])(
    "should reject %j (low byte is a base64 character)",
    (input) => {
      expect(() => encoder.toUint8Array(input)).toThrow(/Invalid Base64 input/);
      expect(() => encoder.decode(input)).toThrow(/Invalid Base64 input/);
    }
  );
});
