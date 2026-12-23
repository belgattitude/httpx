import { Base64 } from "@httpx/encode";

import {
  hasStreamSupport,
  loadNodeZlib,
  runStream,
  runZlib,
  type Runner,
  type ZlibCallback,
} from "./codec-utils";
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

type ZlibBrotli = {
  brotliCompress: (
    buf: Uint8Array,
    options: { params?: Record<number, number> },
    cb: ZlibCallback
  ) => void;
  brotliDecompress: (
    buf: Uint8Array,
    options: { maxOutputLength: number },
    cb: ZlibCallback
  ) => void;
  constants: { BROTLI_PARAM_QUALITY: number };
};

/** node:zlib, only if it exposes brotli */
const loadBrotliZlib = async (): Promise<ZlibBrotli | null> => {
  const mod = (await loadNodeZlib()) as Partial<ZlibBrotli> | null;
  return typeof mod?.brotliCompress === "function" &&
    typeof mod.brotliDecompress === "function" &&
    typeof mod.constants?.BROTLI_PARAM_QUALITY === "number"
    ? (mod as ZlibBrotli)
    : null;
};

const hasBrotliStream = (
  ctor: typeof CompressionStream | typeof DecompressionStream | undefined
) => hasStreamSupport(ctor, "brotli");

const resolveCompressor = async (quality?: number): Promise<Runner> => {
  // CompressionStream does not support a compression quality option.
  if (quality === undefined && hasBrotliStream(globalThis.CompressionStream)) {
    return (data) => runStream(new CompressionStream("brotli"), data);
  }
  const zlib = await loadBrotliZlib();
  if (zlib === null) {
    throw new Error(
      quality === undefined
        ? "brotli is not supported in this runtime"
        : "brotli compression quality is not supported in this runtime"
    );
  }
  const options =
    quality === undefined
      ? {}
      : { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: quality } };
  return (data) =>
    runZlib(
      // oxlint-disable-next-line promise/prefer-await-to-callbacks
      (buf, cb) => zlib.brotliCompress(buf, options, cb),
      data
    );
};

const resolveDecompressor = async (
  maxOutputLength: number
): Promise<Runner> => {
  if (hasBrotliStream(globalThis.DecompressionStream)) {
    return (data) =>
      runDecompressionStream(
        new DecompressionStream("brotli"),
        data,
        maxOutputLength
      );
  }
  const zlib = await loadBrotliZlib();
  if (zlib === null) {
    throw new Error("brotli is not supported in this runtime");
  }
  return (data) =>
    runZlib(
      // oxlint-disable-next-line promise/prefer-await-to-callbacks
      (buf, cb) => zlib.brotliDecompress(buf, { maxOutputLength }, cb),
      data
    );
};

/**
 * Check whether brotli compression and decompression are available in the
 * current runtime, either through CompressionStream('brotli') or node:zlib.
 *
 * ```typescript
 * import { isBrotliSupported } from '@httpx/compress/brotli';
 *
 * const algorithm = (await isBrotliSupported()) ? 'brotli' : 'gzip';
 * ```
 */
export const isBrotliSupported = async (): Promise<boolean> => {
  if (
    hasBrotliStream(globalThis.CompressionStream) &&
    hasBrotliStream(globalThis.DecompressionStream)
  ) {
    return true;
  }
  return (await loadBrotliZlib()) !== null;
};

const BROTLI_MIN_QUALITY = 0;
const BROTLI_MAX_QUALITY = 11;

export type BrotliCompressorOptions = {
  /** Compression quality, an integer from 0 (fastest) to 11 (smallest, default) */
  quality?: number;
};

/**
 * Brotli compressor. Not available everywhere: it relies on
 * CompressionStream('brotli') (node 24+, bun, deno, firefox, safari) or
 * node:zlib (node, bun, deno).
 *
 * ```typescript
 * import { BrotliCompressor } from '@httpx/compress/brotli';
 *
 * const compressor = new BrotliCompressor({ quality: 6 }); // quality is optional
 * const binary = await compressor.toUint8Array('Hello, World! 🦆');
 * ```
 */
export class BrotliCompressor {
  readonly #quality: number | undefined;

  /**
   * @param options.quality - brotli quality (integer from 0 to 11, higher
   * compresses more but is slower, brotli default is 11). Setting it forces
   * the node:zlib backend since CompressionStream has no options.
   * Out-of-range values are clamped to 0..11.
   * @throws TypeError if quality is not an integer
   */
  constructor(options?: BrotliCompressorOptions) {
    const quality = options?.quality;
    if (quality !== undefined && !Number.isInteger(quality)) {
      throw new TypeError(`Invalid brotli quality: ${quality}`);
    }
    // Clamp here: zlib wraps values outside the signed 32-bit range
    this.#quality =
      quality === undefined
        ? undefined
        : Math.min(BROTLI_MAX_QUALITY, Math.max(BROTLI_MIN_QUALITY, quality));
  }

  /**
   * @throws Error if brotli (or the requested quality) is not supported in the runtime
   */
  toUint8Array = async <T extends string | Uint8Array>(
    data: T
  ): Promise<Uint8Array> => {
    const input: Uint8Array =
      typeof data === "string"
        ? globalCache.utf8TextEncoder.encode(data)
        : data;
    const run = await resolveCompressor(this.#quality);
    return await run(input);
  };

  /**
   * @throws TypeError if the encoding is not supported
   * @throws Error if brotli is not supported in the runtime
   */
  toEncodedString = async <T extends string | Uint8Array>(
    data: T,
    options?: EncodeStringOptions
  ): Promise<string> => {
    const { encoding = "base64" } = options ?? {};
    if (!supportedStringEncodings.includes(encoding)) {
      throw new TypeError(`Unsupported string encoding: ${encoding}`);
    }
    const urlSafe = encoding === "base64_urlsafe";
    return Base64.fromUint8Array(await this.toUint8Array(data), {
      alphabet: urlSafe ? "base64url" : "base64",
      omitPadding: urlSafe,
    });
  };
}

/**
 * Brotli decompressor, see {@link BrotliCompressor} for runtime support.
 */
export class BrotliDecompressor {
  readonly #maxOutputLength: number;

  constructor(options?: DecompressorOptions) {
    this.#maxOutputLength = getMaxOutputLength(options);
  }

  /**
   * @throws Error if brotli is unsupported, data is invalid, or output exceeds the limit
   */
  fromUint8Array = async (data: Uint8Array): Promise<Uint8Array> => {
    const run = await resolveDecompressor(this.#maxOutputLength);
    return await run(data);
  };

  /**
   * @throws TypeError if the encoding is not supported
   * @throws Error if brotli is unsupported, data is invalid, or output exceeds the limit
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
