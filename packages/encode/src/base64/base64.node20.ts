// import { Buffer } from 'node:buffer';

import { __httpx_encode_base64_cache } from "../cache/__httpx_encode_base64_cache.ts";
import {
  countPadding,
  decodeUtf8,
  fromBase64Native,
  getDecodeLength,
  prepareBase64Input,
} from "./base64-helpers";
import type {
  Base64DecodeOptions,
  Base64DecodeTextOptions,
  Base64EncodeOptions,
  Base64Encoder,
} from "./base64.types";

// Buffer.from(input, 'base64') never throws: it silently skips characters
// outside of the base64 / base64url alphabets, which can produce corrupted
// output (ie: 'SGV$bG8=' decodes to 'He[\x1b').
// Uint8Array.fromBase64 (node 25+) validates natively, older versions
// need to check the input upfront.
const isUint8ArrayBase64Supported = typeof Uint8Array.fromBase64 === "function";

const base64ToBufferStrict = isUint8ArrayBase64Supported
  ? (input: string, options?: Base64DecodeOptions): Buffer => {
      const bytes = fromBase64Native(input, options);
      return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
    }
  : (input: string, options?: Base64DecodeOptions): Buffer =>
      Buffer.from(prepareBase64Input(input, options), "base64");

/**
 * Fast path when no alphabet is specified (both are accepted, like Buffer).
 *
 * Each character Buffer skips (invalid, whitespace, '=' in the data) makes
 * the output shorter than the input length implies: a matching length proves
 * every character was decoded, without scanning the input with a regexp
 * (~2-4x faster). With k skipped characters out of n, floor(3n / 4) and
 * floor(3(n - k) / 4) only meet when k = 1 and n % 4 = 1, a length that is
 * never valid: it takes the strict path. Only for ascii input: node <= 24
 * truncates char codes above 255 (ie: 'Ł' is read as 'A').
 */
const base64ToBuffer = (
  input: string,
  options?: Base64DecodeOptions
): Buffer => {
  const padding = countPadding(input);
  const dataLength = input.length - padding;
  if (options?.alphabet !== undefined || dataLength % 4 === 1) {
    return base64ToBufferStrict(input, options);
  }
  const buffer = Buffer.from(input, "base64");
  if (
    buffer.length !== Math.floor((dataLength * 3) / 4) ||
    Buffer.byteLength(input, "utf8") !== input.length
  ) {
    // validates (throws) and handles whitespace
    return base64ToBufferStrict(input, options);
  }
  const length = getDecodeLength(
    dataLength,
    padding,
    input.charAt(dataLength - 1),
    options?.lastChunkHandling
  );
  // A partial last chunk was dropped ("stop-before-partial")
  return length === dataLength
    ? buffer
    : buffer.subarray(0, Math.floor((length * 3) / 4));
};

// Buffer encodes base64url natively, without padding
const bufferToBase64 = (
  buffer: Buffer,
  options?: Base64EncodeOptions
): string => {
  const omitPadding = options?.omitPadding === true;
  if (options?.alphabet === "base64url") {
    const base64 = buffer.toString("base64url");
    return omitPadding ? base64 : base64 + "==".slice((buffer.length + 2) % 3);
  }
  const base64 = buffer.toString("base64");
  return omitPadding
    ? base64.slice(0, base64.length - countPadding(base64))
    : base64;
};

// On node 25+, TextEncoder + toBase64() is ~30% faster than Buffer and
// supports the options natively
const stringToBase64 = isUint8ArrayBase64Supported
  ? (input: string, options?: Base64EncodeOptions): string =>
      __httpx_encode_base64_cache.utf8TextEncoder
        .encode(input)
        .toBase64(options)
  : (input: string, options?: Base64EncodeOptions): string =>
      bufferToBase64(Buffer.from(input, "utf8"), options);

const bytesToBase64 = isUint8ArrayBase64Supported
  ? (bytes: Uint8Array, options?: Base64EncodeOptions): string =>
      bytes.toBase64(options)
  : (bytes: Uint8Array, options?: Base64EncodeOptions): string =>
      bufferToBase64(
        Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength),
        options
      );

// Returns a plain Uint8Array: small Buffers are slices of a shared memory
// pool, exposing their `.buffer` would leak (and allow to corrupt) the
// other allocations. Pooled buffers are small, the copy is cheap.
// Buffer.from(string, "base64") is always backed by an ArrayBuffer (never a
// SharedArrayBuffer).
const bufferToUint8Array = (buffer: Buffer): Uint8Array<ArrayBuffer> =>
  buffer.byteLength === buffer.buffer.byteLength
    ? new Uint8Array(
        buffer.buffer as ArrayBuffer,
        buffer.byteOffset,
        buffer.byteLength
      )
    : new Uint8Array(buffer);

export const Base64Node20 = {
  /**
   * Encode a string (utf-8) to base64.
   *
   * @example
   * ```typescript
   * Base64Node20.encode("🌸"); // "8J+MuA=="
   * Base64Node20.encode("🌸", { alphabet: "base64url" }); // "8J-MuA=="
   * Base64Node20.encode("🌸", { omitPadding: true }); // "8J+MuA"
   * Base64Node20.encode("🌸", { alphabet: "base64url", omitPadding: true }); // "8J-MuA"
   * ```
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64#options
   */
  encode: (input: string, options?: Base64EncodeOptions): string =>
    stringToBase64(input, options),

  /**
   * Decode a base64 (or base64url) string to a string (utf-8).
   *
   * @example
   * ```typescript
   * Base64Node20.decode("8J+MuA=="); // "🌸"
   * Base64Node20.decode("8J-MuA"); // "🌸" (base64url and missing padding accepted)
   * Base64Node20.decode("8J+MuA==", { alphabet: "base64url" }); // throws
   * Base64Node20.decode("Zm9vYg", { lastChunkHandling: "strict" }); // throws
   * Base64Node20.decode("Zm9vYg", { lastChunkHandling: "stop-before-partial" }); // "foo"
   * Base64Node20.decode("/w=="); // "\uFFFD" (0xff is not valid utf-8)
   * Base64Node20.decode("/w==", { fatal: true }); // throws
   * ```
   *
   * @throws Error when the input is not valid base64 according to the options,
   * or when `fatal` is true and the decoded bytes are not valid utf-8
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64#options
   * @see https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal
   */
  decode: (input: string, options?: Base64DecodeTextOptions): string => {
    const buffer = base64ToBuffer(input, options);
    // Buffer#toString has no fatal mode
    return options?.fatal === true
      ? decodeUtf8(buffer, options)
      : buffer.toString("utf8");
  },
  /**
   * Encode bytes to base64.
   *
   * @example
   * ```typescript
   * Base64Node20.fromUint8Array(new Uint8Array([0xfb, 0xff])); // "+/8="
   * Base64Node20.fromUint8Array(new Uint8Array([0xfb, 0xff]), { alphabet: "base64url" }); // "-_8="
   * Base64Node20.fromUint8Array(new Uint8Array([0xfb, 0xff]), { omitPadding: true }); // "+/8"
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
   * Base64Node20.toUint8Array("+/8="); // Uint8Array [0xfb, 0xff]
   * Base64Node20.toUint8Array("-_8"); // Uint8Array [0xfb, 0xff] (base64url and missing padding accepted)
   * Base64Node20.toUint8Array("-_8=", { alphabet: "base64" }); // throws
   * Base64Node20.toUint8Array("+/8", { lastChunkHandling: "strict" }); // throws
   * ```
   *
   * @throws Error when the input is not valid base64 according to the options
   * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/fromBase64#options
   */
  toUint8Array: (
    input: string,
    options?: Base64DecodeOptions
  ): Uint8Array<ArrayBuffer> =>
    bufferToUint8Array(base64ToBuffer(input, options)),
} as const satisfies Base64Encoder;
