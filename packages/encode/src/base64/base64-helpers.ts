import { __httpx_encode_base64_cache } from "../cache/__httpx_encode_base64_cache.ts";
import { base64Alphabet, base64UrlAlphabet } from "./base64-alphabet";
import type {
  Base64DecodeOptions,
  Base64DecodeTextOptions,
  Base64EncodeOptions,
} from "./base64.types";

// ASCII whitespace, the ones skipped by Uint8Array.fromBase64
export const whitespaceRegexp = /[\t\n\f\r ]/g;
const charsRegexps = {
  any: /^[\w+/-]*={0,2}$/,
  base64: /^[\d+/A-Za-z]*={0,2}$/,
  base64url: /^[\w-]*={0,2}$/,
} as const;

export const invalidBase64Error = (reason: string, cause?: unknown): Error =>
  new Error(
    `Invalid Base64 input: ${reason}`,
    cause === undefined ? {} : { cause }
  );

/**
 * Number of trailing `=` padding characters, at most 2.
 */
export const countPadding = (input: string): number => {
  const { length } = input;
  if (input.codePointAt(length - 1) !== 61) {
    return 0;
  }
  return input.codePointAt(length - 2) === 61 ? 2 : 1;
};

/**
 * Applies the encode options to a padded, standard alphabet, base64 string.
 */
export const formatBase64Output = (
  base64: string,
  options?: Base64EncodeOptions
): string => {
  let output =
    options?.omitPadding === true
      ? base64.slice(0, base64.length - countPadding(base64))
      : base64;
  if (options?.alphabet === "base64url") {
    output = output.replaceAll("+", "-").replaceAll("/", "_");
  }
  return output;
};

/**
 * Applies the padding and `lastChunkHandling` rules of Uint8Array.fromBase64
 * to base64 data that only contains alphabet characters.
 *
 * @param dataLength - number of characters, padding excluded
 * @param padding - number of trailing `=` (0 to 2)
 * @param lastChar - last data character, checked in strict mode
 * @returns the number of characters to decode
 * @throws Error when the padding or the last chunk are not valid
 */
export const getDecodeLength = (
  dataLength: number,
  padding: number,
  lastChar: string,
  lastChunkHandling: Base64DecodeOptions["lastChunkHandling"] = "loose"
): number => {
  const remainder = dataLength % 4;

  if (padding === 0) {
    if (remainder === 0) {
      return dataLength;
    }
    if (lastChunkHandling === "stop-before-partial") {
      return dataLength - remainder;
    }
    if (remainder === 1 || lastChunkHandling === "strict") {
      throw invalidBase64Error("incomplete last chunk, padding is missing");
    }
    return dataLength;
  }

  if (remainder < 2 || (remainder === 3 && padding === 2)) {
    throw invalidBase64Error("unexpected padding");
  }
  if (remainder === 2 && padding === 1) {
    // ie: "Zm9vYg=", the second padding character is missing
    if (lastChunkHandling === "stop-before-partial") {
      return dataLength - remainder;
    }
    throw invalidBase64Error("incomplete padding");
  }
  // The 4 (or 2) low bits of the last character are not part of the output.
  // Index in both alphabets: '-' and '_' are at 126 and 127, same low bits
  // as '+' (62) and '/' (63).
  if (
    lastChunkHandling === "strict" &&
    (base64Alphabet + base64UrlAlphabet).indexOf(lastChar) %
      (remainder === 2 ? 16 : 4) !==
      0
  ) {
    throw invalidBase64Error("non-zero padding bits");
  }
  return dataLength;
};

/**
 * Validates the input with the same rules as Uint8Array.fromBase64 and
 * returns the data to decode: standard alphabet, without whitespace or
 * padding. The result is safe to pass to lenient decoders (Buffer, atob...).
 *
 * @throws Error when the input is not valid base64
 */
export const prepareBase64Input = (
  input: string,
  options?: Base64DecodeOptions
): string => {
  const alphabet = options?.alphabet;
  const charsRegexp = charsRegexps[alphabet ?? "any"];
  let compact = input;
  if (!charsRegexp.test(input)) {
    // the input may contain whitespace (ie: MIME line breaks)
    compact = input.replaceAll(whitespaceRegexp, "");
    if (compact === input || !charsRegexp.test(compact)) {
      throw invalidBase64Error("invalid character found");
    }
  }
  if (alphabet !== "base64") {
    compact = compact.replaceAll("-", "+").replaceAll("_", "/");
  }
  // the regexp guarantees at most 2 trailing '='
  const padding = countPadding(compact);
  const dataLength = compact.length - padding;
  return compact.slice(
    0,
    getDecodeLength(
      dataLength,
      padding,
      compact.charAt(dataLength - 1),
      options?.lastChunkHandling
    )
  );
};

/**
 * Decodes with the native Uint8Array.fromBase64 (node 25+, bun, deno,
 * recent browsers).
 *
 * @throws Error when the input is not valid base64
 */
export const fromBase64Native = (
  input: string,
  options?: Base64DecodeOptions
): Uint8Array<ArrayBuffer> => {
  // fromBase64() only accepts one alphabet at a time, both are accepted when
  // none is specified: without '+' or '/' the url alphabet decodes the input
  // as is, otherwise '-' and '_' are normalized. Scanning is cheaper than
  // replacing.
  const alphabet =
    options?.alphabet ??
    (input.includes("+") || input.includes("/") ? undefined : "base64url");
  try {
    return Uint8Array.fromBase64(
      alphabet ? input : input.replaceAll("-", "+").replaceAll("_", "/"),
      { alphabet, lastChunkHandling: options?.lastChunkHandling }
    );
  } catch (error) {
    throw invalidBase64Error(
      error instanceof Error ? error.message : String(error),
      error
    );
  }
};

// Created on first use, most callers never need it
let fatalUtf8TextDecoder: TextDecoder | undefined;

/**
 * Decodes utf-8 bytes, with the `fatal` option: invalid sequences throw
 * instead of being replaced by U+FFFD. A leading BOM is always kept.
 *
 * @throws Error when `fatal` is true and the bytes are not valid utf-8
 */
export const decodeUtf8 = (
  bytes: Uint8Array,
  options?: Base64DecodeTextOptions
): string => {
  if (options?.fatal !== true) {
    return __httpx_encode_base64_cache.utf8TextDecoder.decode(bytes);
  }
  fatalUtf8TextDecoder ??= new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  });
  try {
    return fatalUtf8TextDecoder.decode(bytes);
  } catch (error) {
    throw new Error("Invalid UTF-8: the decoded data is not valid utf-8", {
      cause: error,
    });
  }
};
