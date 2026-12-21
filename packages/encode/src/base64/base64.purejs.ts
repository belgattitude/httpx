import { __httpx_encode_base64_cache } from "../cache/__httpx_encode_base64_cache.ts";
import { base64Alphabet, base64UrlAlphabet } from "./base64-alphabet";
import {
  countPadding,
  decodeUtf8,
  getDecodeLength,
  invalidBase64Error,
  whitespaceRegexp,
} from "./base64-helpers";
import type {
  Base64Alphabet,
  Base64DecodeOptions,
  Base64DecodeTextOptions,
  Base64EncodeOptions,
  Base64Encoder,
} from "./base64.types";

const isLittleEndian = new Uint8Array(Uint16Array.of(1).buffer)[0] === 1;

// The encoder writes 2 characters at once: each 12 bits value maps to a
// pair of char codes, stored as one uint16 in the platform byte order
// (~1.4x faster than a 6 bits lookup on large inputs)
const createPairs = (alphabet: string): Uint16Array => {
  const pairs = new Uint16Array(4096);
  for (let i = 0; i < 4096; i++) {
    const first = alphabet.charCodeAt(i >> 6);
    const second = alphabet.charCodeAt(i & 0x3f);
    pairs[i] = isLittleEndian ? first | (second << 8) : (first << 8) | second;
  }
  return pairs;
};

// Created on first use, 8kb each
let base64Pairs: Uint16Array | undefined;
let base64UrlPairs: Uint16Array | undefined;

// One character followed by '=', or '=='
const withPadding = (code: number): number =>
  isLittleEndian ? code | 0x3d_00 : (code << 8) | 0x3d;
const doublePadding = 0x3d_3d;

const bytesToBase64 = (
  bytes: Uint8Array,
  options?: Base64EncodeOptions
): string => {
  const isUrl = options?.alphabet === "base64url";
  const pairs = isUrl
    ? (base64UrlPairs ??= createPairs(base64UrlAlphabet))
    : (base64Pairs ??= createPairs(base64Alphabet));
  const { length } = bytes;
  const remainder = length % 3;
  const fullLength = length - remainder;
  const output = new Uint16Array(Math.ceil(length / 3) * 2);
  let j = 0;
  let i = 0;

  for (; i < fullLength; i += 3) {
    const chunk =
      ((bytes[i] as number) << 16) |
      ((bytes[i + 1] as number) << 8) |
      (bytes[i + 2] as number);
    output[j++] = pairs[chunk >> 12] as number;
    output[j++] = pairs[chunk & 0xf_ff] as number;
  }

  if (remainder > 0) {
    const chunk =
      ((bytes[i] as number) << 16) |
      (remainder === 2 ? (bytes[i + 1] as number) << 8 : 0);
    output[j++] = pairs[chunk >> 12] as number;
    output[j] =
      remainder === 2
        ? withPadding(
            (isUrl ? base64UrlAlphabet : base64Alphabet).charCodeAt(
              (chunk >> 6) & 0x3f
            )
          )
        : doublePadding;
  }

  // The output only contains ascii characters, valid utf-8
  const base64 = __httpx_encode_base64_cache.utf8TextDecoder.decode(output);
  return options?.omitPadding === true && remainder > 0
    ? base64.slice(0, remainder - 3)
    : base64;
};

// Char code to sextet, 255 for the characters outside of the alphabet
const createLookup = (...alphabets: string[]): Uint8Array => {
  const lookup = new Uint8Array(256).fill(255);
  for (const alphabet of alphabets) {
    for (let i = 0; i < 64; i++) {
      lookup[alphabet.charCodeAt(i)] = i;
    }
  }
  return lookup;
};

const lookups: Record<Base64Alphabet | "any", Uint8Array> = {
  any: createLookup(base64Alphabet, base64UrlAlphabet),
  base64: createLookup(base64Alphabet),
  base64url: createLookup(base64UrlAlphabet),
};

/**
 * Decodes the first `length` characters, returns undefined when one of
 * them is not in the alphabet (whitespace and '=' included).
 */
const decodeChars = (
  input: string,
  length: number,
  lookup: Uint8Array
): Uint8Array<ArrayBuffer> | undefined => {
  const remainder = length % 4;
  const fullLength = length - remainder;
  const output = new Uint8Array((length * 3) >> 2);
  // Any invalid character sets bits above the 6 lowest ones, char codes
  // above 255 are out of the lookup bounds
  let invalid = 0;
  let j = 0;
  let i = 0;

  for (; i < fullLength; i += 4) {
    const a = lookup[input.charCodeAt(i)] ?? 255;
    const b = lookup[input.charCodeAt(i + 1)] ?? 255;
    const c = lookup[input.charCodeAt(i + 2)] ?? 255;
    const d = lookup[input.charCodeAt(i + 3)] ?? 255;
    invalid |= a | b | c | d;
    const chunk = (a << 18) | (b << 12) | (c << 6) | d;
    output[j++] = chunk >> 16;
    output[j++] = (chunk >> 8) & 0xff;
    output[j++] = chunk & 0xff;
  }

  if (remainder > 0) {
    // a dangling character is validated too, the length rules come after
    const a = lookup[input.charCodeAt(i)] ?? 255;
    const b = remainder > 1 ? (lookup[input.charCodeAt(i + 1)] ?? 255) : 0;
    const c = remainder > 2 ? (lookup[input.charCodeAt(i + 2)] ?? 255) : 0;
    invalid |= a | b | c;
    const chunk = (a << 18) | (b << 12) | (c << 6);
    if (remainder > 1) {
      output[j++] = chunk >> 16;
    }
    if (remainder > 2) {
      output[j] = (chunk >> 8) & 0xff;
    }
  }

  return invalid > 0x3f ? undefined : output;
};

const base64ToBytes = (
  input: string,
  options?: Base64DecodeOptions
): Uint8Array<ArrayBuffer> => {
  const padding = countPadding(input);
  const dataLength = input.length - padding;
  const output = decodeChars(
    input,
    dataLength,
    lookups[options?.alphabet ?? "any"]
  );
  if (output === undefined) {
    // Whitespace (ie: MIME line breaks) is allowed, retried once without it
    const compact = input.replaceAll(whitespaceRegexp, "");
    if (compact === input) {
      throw invalidBase64Error("invalid character found");
    }
    return base64ToBytes(compact, options);
  }
  const length = getDecodeLength(
    dataLength,
    padding,
    input.charAt(dataLength - 1),
    options?.lastChunkHandling
  );
  // A partial last chunk was dropped ("stop-before-partial")
  return length === dataLength ? output : output.slice(0, (length * 3) >> 2);
};

export const Base64Purejs = {
  /**
   * Encode a string (utf-8) to base64.
   *
   * @example
   * ```typescript
   * Base64Purejs.encode("🌸"); // "8J+MuA=="
   * Base64Purejs.encode("🌸", { alphabet: "base64url" }); // "8J-MuA=="
   * Base64Purejs.encode("🌸", { omitPadding: true }); // "8J+MuA"
   * Base64Purejs.encode("🌸", { alphabet: "base64url", omitPadding: true }); // "8J-MuA"
   * ```
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64#options
   */
  encode: (input: string, options?: Base64EncodeOptions): string =>
    bytesToBase64(
      __httpx_encode_base64_cache.utf8TextEncoder.encode(input),
      options
    ),

  /**
   * Decode a base64 (or base64url) string to a string (utf-8).
   *
   * @example
   * ```typescript
   * Base64Purejs.decode("8J+MuA=="); // "🌸"
   * Base64Purejs.decode("8J-MuA"); // "🌸" (base64url and missing padding accepted)
   * Base64Purejs.decode("8J+MuA==", { alphabet: "base64url" }); // throws
   * Base64Purejs.decode("Zm9vYg", { lastChunkHandling: "strict" }); // throws
   * Base64Purejs.decode("Zm9vYg", { lastChunkHandling: "stop-before-partial" }); // "foo"
   * Base64Purejs.decode("/w=="); // "\uFFFD" (0xff is not valid utf-8)
   * Base64Purejs.decode("/w==", { fatal: true }); // throws
   * ```
   *
   * @throws Error when the input is not valid base64 according to the options,
   * or when `fatal` is true and the decoded bytes are not valid utf-8
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64#options
   * @see https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal
   */
  decode: (input: string, options?: Base64DecodeTextOptions): string =>
    decodeUtf8(base64ToBytes(input, options), options),
  /**
   * Encode bytes to base64.
   *
   * @example
   * ```typescript
   * Base64Purejs.fromUint8Array(new Uint8Array([0xfb, 0xff])); // "+/8="
   * Base64Purejs.fromUint8Array(new Uint8Array([0xfb, 0xff]), { alphabet: "base64url" }); // "-_8="
   * Base64Purejs.fromUint8Array(new Uint8Array([0xfb, 0xff]), { omitPadding: true }); // "+/8"
   * ```
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64#options
   */
  fromUint8Array: (bytes: Uint8Array, options?: Base64EncodeOptions): string =>
    bytesToBase64(bytes, options),
  /**
   * Decode a base64 (or base64url) string to bytes.
   *
   * @example
   * ```typescript
   * Base64Purejs.toUint8Array("+/8="); // Uint8Array [0xfb, 0xff]
   * Base64Purejs.toUint8Array("-_8"); // Uint8Array [0xfb, 0xff] (base64url and missing padding accepted)
   * Base64Purejs.toUint8Array("-_8=", { alphabet: "base64" }); // throws
   * Base64Purejs.toUint8Array("+/8", { lastChunkHandling: "strict" }); // throws
   * ```
   *
   * @throws Error when the input is not valid base64 according to the options
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64#options
   */
  toUint8Array: (
    input: string,
    options?: Base64DecodeOptions
  ): Uint8Array<ArrayBuffer> => base64ToBytes(input, options),
} as const satisfies Base64Encoder;
