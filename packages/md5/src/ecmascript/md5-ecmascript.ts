/*
 * Implementation adapted from the fastest md5 implementation around (JKM md5).
 * Original author: Joseph Myers
 *
 * @see http://www.myersdaily.org/joseph/javascript/md5-text.html
 */

import { md5Bytes } from "./md5-core.ts";

const utf8Encoder = new TextEncoder();

/**
 * Up to this length, ascii strings are copied to a buffer: faster than
 * `TextEncoder.encode()` (see bench/).
 */
const MAX_ASCII_LOOP = 64;
const asciiBuffer = new Uint8Array(MAX_ASCII_LOOP);

/**
 * Create a MD5 hash of a string.
 *
 * @example
 * ```typescript
 * import { md5 } from '@httpx/md5';
 *
 * const hash = md5('Hello: 🌍🚀✨🦄');
 *
 * // Hexadecimal RFC1321 / NodeJs string
 * // '8f11a08695d43b4f737a9706dffbf208'
 * ```
 *
 * @returns The MD5 hash of the input string as a hexadecimal string.
 * @throws TypeError if the input is not a string
 */
export function md5(text: string): string {
  if (typeof text != "string") {
    throw new TypeError("Expected a string");
  }
  const { length } = text;
  if (length <= MAX_ASCII_LOOP) {
    let i = 0;
    for (; i < length; i++) {
      const code = text.charCodeAt(i);
      if (code > 127) {
        break;
      }
      asciiBuffer[i] = code;
    }
    if (i === length) {
      return md5Bytes(asciiBuffer, length);
    }
  }
  return md5Bytes(utf8Encoder.encode(text));
}
