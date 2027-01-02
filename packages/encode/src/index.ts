import {
  createChunkDecoder,
  createChunkEncoder,
  decodeChunks,
  encodeChunks,
} from "./base64/base64.chunks";
import { Base64Node20 } from "./base64/base64.node20";
import { Base64Purejs } from "./base64/base64.purejs";
import { hasNativeBase64 } from "./base64/base64.select";
import type {
  Base64ChunkDecoder,
  Base64ChunkDecoderOptions,
  Base64ChunkEncoder,
  Base64ChunkEncoderOptions,
  Base64ChunkSource,
  Base64DecodeOptions,
  Base64EncodeOptions,
  Base64Encoder,
} from "./base64/base64.types";
import { Base64Uint8Array } from "./base64/base64.uint8array";

/**
 * Picks the fastest implementation for the detected runtime features
 * (see bench/, 11 kB utf-8 string):
 *
 * 1. Uint8Array.fromBase64 / toBase64: native, fastest or on par everywhere.
 * 2. Buffer (node < 25): ~1.5x faster than the js alternatives.
 * 3. Otherwise pure js, faster than btoa() / atob().
 */
const getFastestBase64 = (): Base64Encoder => {
  if (hasNativeBase64()) {
    return Base64Uint8Array;
  }
  if (typeof globalThis.Buffer === "function") {
    return Base64Node20;
  }
  return Base64Purejs;
};

export const Base64: Base64Encoder = getFastestBase64();

export type {
  Base64Alphabet,
  Base64ChunkDecoder,
  Base64ChunkDecoderOptions,
  Base64ChunkEncoder,
  Base64ChunkEncoderOptions,
  Base64ChunkSource,
  Base64DecodeOptions,
  Base64DecodeTextOptions,
  Base64EncodeOptions,
  Base64Encoder,
} from "./base64/base64.types";

/**
 * Create an encoder for bytes received in chunks (files, streams...).
 * Concatenating the outputs gives the same base64 as `Base64.fromUint8Array()`
 * of all the bytes.
 *
 * @example
 * ```typescript
 * import { createBase64ChunkEncoder } from '@httpx/encode';
 *
 * const encoder = createBase64ChunkEncoder({ alphabet: 'base64url' });
 * let base64 = encoder.update(new Uint8Array([0xfb]));  // ""
 * base64 += encoder.update(new Uint8Array([0xff, 0])); // "-_8A"
 * base64 += encoder.end(); // ""
 *
 * // to resume elsewhere: 0 to 2 bytes
 * const state = encoder.exportState();
 * createBase64ChunkEncoder({ alphabet: 'base64url', state });
 * ```
 *
 * @throws TypeError if the `state` option is invalid
 */
export const createBase64ChunkEncoder = (
  options?: Base64ChunkEncoderOptions
): Base64ChunkEncoder => createChunkEncoder(Base64, options);

/**
 * Create a decoder for base64 text received in chunks. Concatenating the
 * outputs gives the same bytes as `Base64.toUint8Array()` of all the text,
 * with the same validation.
 *
 * @example
 * ```typescript
 * import { createBase64ChunkDecoder } from '@httpx/encode';
 *
 * const decoder = createBase64ChunkDecoder();
 * decoder.update("+/"); // Uint8Array []
 * decoder.update("8=");  // Uint8Array []: the padded group waits for end()
 * decoder.end();        // Uint8Array [0xfb, 0xff]
 * ```
 *
 * @throws TypeError if the `state` option is invalid
 */
export const createBase64ChunkDecoder = (
  options?: Base64ChunkDecoderOptions
): Base64ChunkDecoder => createChunkDecoder(Base64, options);

/**
 * Encode all the chunks of an array, a (async) generator, a node stream or a
 * web `ReadableStream` of bytes to a base64 string.
 *
 * @example
 * ```typescript
 * import { base64EncodeChunks } from '@httpx/encode';
 *
 * const base64 = await base64EncodeChunks(file.stream());
 * ```
 *
 * @throws TypeError if a chunk is not a Uint8Array
 */
export const base64EncodeChunks = (
  chunks: Base64ChunkSource<Uint8Array>,
  options?: Base64EncodeOptions
): Promise<string> => encodeChunks(Base64, chunks, options);

/**
 * Decode all the chunks of an array, a (async) generator, a node stream or a
 * web `ReadableStream` of base64 text to bytes.
 *
 * @example
 * ```typescript
 * import { base64DecodeChunks } from '@httpx/encode';
 *
 * const response = await fetch(url);
 * const bytes = await base64DecodeChunks(
 *   response.body!.pipeThrough(new TextDecoderStream())
 * );
 * ```
 *
 * @throws Error when the text is not valid base64
 */
export const base64DecodeChunks = (
  chunks: Base64ChunkSource<string>,
  options?: Base64DecodeOptions
): Promise<Uint8Array<ArrayBuffer>> => decodeChunks(Base64, chunks, options);
