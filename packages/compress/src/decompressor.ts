import { Base64 } from "@httpx/encode";

import type { SupportedCompressionAlgorithm } from "./compression-algorithm";
import {
  type DecompressorOptions,
  getMaxOutputLength,
  runDecompressionStream,
} from "./decompression-limit";
import { globalCache } from "./global-cache";
import {
  type EncodeStringOptions,
  supportedStringEncodings,
} from "./string-encodings";

export class Decompressor {
  readonly #algorithm: SupportedCompressionAlgorithm;

  readonly #maxOutputLength: number;

  constructor(
    algorithm: SupportedCompressionAlgorithm,
    options?: DecompressorOptions
  ) {
    this.#algorithm = algorithm;
    this.#maxOutputLength = getMaxOutputLength(options);
  }

  /**
   * Decompress a compressed Uint8Array and return it as a Uint8Array
   *
   * ```typescript
   * import { Decompressor } from '@httpx/compress';
   * const decompressor = new Decompressor('gzip');
   * const decompressed = await decompressor.fromUint8Array(compressedData);
   * ```
   *
   * @throws Error
   */
  fromUint8Array = async (data: Uint8Array): Promise<Uint8Array> =>
    await runDecompressionStream(
      new DecompressionStream(this.#algorithm),
      data,
      this.#maxOutputLength
    );

  /**
   * Decompress a compressed string and return it as a string
   *
   * ```typescript
   * import { Decompressor } from '@httpx/compress';
   *
   * const decompressor = new Decompressor('gzip');
   *
   * // Previously compressed with Compressor.toEncodedString()
   * const compressedString = 'H4sIAAAAAAAAAwvJLS5R4gUAFvQ7FwAAAA==';
   *
   * const decompressedString = await decompressor.fromEncodedString(compressedString);
   * ```
   *
   * @throws Error
   */
  fromEncodedString = async (
    compressedString: string,
    options?: EncodeStringOptions
  ): Promise<string> => {
    const { encoding = "base64" } = options ?? {};
    if (!supportedStringEncodings.includes(encoding)) {
      throw new TypeError(`Unsupported string encoding: ${encoding}`);
    }
    return globalCache.utf8TextDecoder.decode(
      await this.fromUint8Array(Base64.toUint8Array(compressedString))
    );
  };
}
