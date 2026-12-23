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

type ZlibZstd = {
  zstdCompress: (
    buf: Uint8Array,
    options: { params: Record<number, number>; pledgedSrcSize: number },
    cb: ZlibCallback
  ) => void;
  zstdDecompress: (
    buf: Uint8Array,
    options: { maxOutputLength: number },
    cb: ZlibCallback
  ) => void;
  constants: { ZSTD_c_compressionLevel: number };
};

/** node:zlib, only if it exposes zstd */
const loadZstdZlib = async (): Promise<ZlibZstd | null> => {
  const mod = (await loadNodeZlib()) as Partial<ZlibZstd> | null;
  return typeof mod?.zstdCompress === "function" &&
    typeof mod.zstdDecompress === "function" &&
    typeof mod.constants?.ZSTD_c_compressionLevel === "number"
    ? (mod as ZlibZstd)
    : null;
};

const hasZstdStream = (
  ctor: typeof CompressionStream | typeof DecompressionStream | undefined
) => hasStreamSupport(ctor, "zstd");

const resolveCompressor = async (level?: number): Promise<Runner> => {
  // CompressionStream does not support a compression level option.
  if (level === undefined && hasZstdStream(globalThis.CompressionStream)) {
    return (data) =>
      runStream(new CompressionStream("zstd" as CompressionFormat), data);
  }
  const zlib = await loadZstdZlib();
  if (zlib === null) {
    throw new Error(
      level === undefined
        ? "zstd is not supported in this runtime"
        : "zstd compression level is not supported in this runtime"
    );
  }
  const params = {
    [zlib.constants.ZSTD_c_compressionLevel]: level ?? 0,
  };
  return (data) =>
    runZlib(
      // oxlint-disable-next-line promise/prefer-await-to-callbacks
      (buf, cb) => {
        // Without the size, zstd expects a huge input and high levels
        // allocate for it: up to several GB with level 22 on node 22
        const options = { params, pledgedSrcSize: buf.byteLength };
        zlib.zstdCompress(buf, options, cb);
      },
      data
    );
};

const resolveDecompressor = async (
  maxOutputLength: number
): Promise<Runner> => {
  if (hasZstdStream(globalThis.DecompressionStream)) {
    return (data) =>
      runDecompressionStream(
        new DecompressionStream("zstd" as CompressionFormat),
        data,
        maxOutputLength
      );
  }
  const zlib = await loadZstdZlib();
  if (zlib === null) {
    throw new Error("zstd is not supported in this runtime");
  }
  return (data) =>
    runZlib(
      // oxlint-disable-next-line promise/prefer-await-to-callbacks
      (buf, cb) => zlib.zstdDecompress(buf, { maxOutputLength }, cb),
      data
    );
};

/**
 * Check whether zstd compression and decompression are available in the
 * current runtime, either through CompressionStream('zstd') or node:zlib.
 *
 * ```typescript
 * import { isZstdSupported } from '@httpx/compress/zstd';
 *
 * const algorithm = (await isZstdSupported()) ? 'zstd' : 'gzip';
 * ```
 */
export const isZstdSupported = async (): Promise<boolean> => {
  if (
    hasZstdStream(globalThis.CompressionStream) &&
    hasZstdStream(globalThis.DecompressionStream)
  ) {
    return true;
  }
  return (await loadZstdZlib()) !== null;
};

const ZSTD_MIN_LEVEL = -131_072;
const ZSTD_MAX_LEVEL = 22;

export type ZstdCompressorOptions = {
  /** Compression level, an integer (zstd default is 3, up to 22) */
  level?: number;
};

/**
 * Zstandard compressor. Not available everywhere: it relies on
 * CompressionStream('zstd') (bun, future browsers) or node:zlib (node).
 *
 * ```typescript
 * import { ZstdCompressor } from '@httpx/compress/zstd';
 *
 * const compressor = new ZstdCompressor({ level: 10 }); // level is optional
 * const binary = await compressor.toUint8Array('Hello, World! 🦆');
 * ```
 */
export class ZstdCompressor {
  readonly #level: number | undefined;

  /**
   * @param options.level - zstd compression level (integer, higher compresses
   * more but is slower, zstd default is 3). Setting it forces the node:zlib
   * backend since CompressionStream has no options. Out-of-range values are
   * clamped to the zstd range (-131072 to 22).
   * @throws TypeError if level is not an integer
   */
  constructor(options?: ZstdCompressorOptions) {
    const level = options?.level;
    if (level !== undefined && !Number.isInteger(level)) {
      throw new TypeError(`Invalid zstd level: ${level}`);
    }
    // Clamp here: zlib wraps values outside the signed 32-bit range
    // before zstd gets a chance to clamp them.
    this.#level =
      level === undefined
        ? undefined
        : Math.min(ZSTD_MAX_LEVEL, Math.max(ZSTD_MIN_LEVEL, level));
  }

  /**
   * @throws Error if zstd (or the requested level) is not supported in the runtime
   */
  toUint8Array = async <T extends string | Uint8Array>(
    data: T
  ): Promise<Uint8Array> => {
    const input: Uint8Array =
      typeof data === "string"
        ? globalCache.utf8TextEncoder.encode(data)
        : data;
    const run = await resolveCompressor(this.#level);
    return await run(input);
  };

  /**
   * @throws TypeError if the encoding is not supported
   * @throws Error if zstd is not supported in the runtime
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
 * Zstandard decompressor, see {@link ZstdCompressor} for runtime support.
 */
export class ZstdDecompressor {
  readonly #maxOutputLength: number;

  constructor(options?: DecompressorOptions) {
    this.#maxOutputLength = getMaxOutputLength(options);
  }

  /**
   * @throws Error if zstd is unsupported, data is invalid, or output exceeds the limit
   */
  fromUint8Array = async (data: Uint8Array): Promise<Uint8Array> => {
    const run = await resolveDecompressor(this.#maxOutputLength);
    return await run(data);
  };

  /**
   * @throws TypeError if the encoding is not supported
   * @throws Error if zstd is unsupported, data is invalid, or output exceeds the limit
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
