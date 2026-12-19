import { Base64 } from "@httpx/encode";

import { globalCache } from "./global-cache";
import {
  type EncodeStringOptions,
  supportedStringEncodings,
} from "./string-encodings";

type ZlibCallback = (err: Error | null, result: Uint8Array) => void;

type ZlibZstd = {
  zstdCompress: (
    buf: Uint8Array,
    options: { params: Record<number, number> },
    cb: ZlibCallback
  ) => void;
  zstdDecompress: (buf: Uint8Array, cb: ZlibCallback) => void;
  constants: { ZSTD_c_compressionLevel: number };
};

const hasStreamSupport = (
  ctor: typeof CompressionStream | typeof DecompressionStream | undefined
): boolean => {
  if (ctor === undefined) {
    return false;
  }
  try {
    const instance = new ctor("zstd" as CompressionFormat);
    return instance !== undefined;
  } catch {
    return false;
  }
};

let zlibPromise: Promise<ZlibZstd | null> | undefined;

/**
 * Lazily load node:zlib (node, bun, deno), only if it exposes zstd.
 * The specifier is hidden from bundlers so browser builds never try to resolve it.
 */
const loadNodeZlib = (): Promise<ZlibZstd | null> => {
  zlibPromise ??= (async () => {
    try {
      const specifier = "node:zlib";
      const mod = (await import(
        /* webpackIgnore: true */ /* @vite-ignore */ specifier
      )) as Partial<ZlibZstd>;
      return typeof mod.zstdCompress === "function" &&
        typeof mod.zstdDecompress === "function" &&
        typeof mod.constants?.ZSTD_c_compressionLevel === "number"
        ? (mod as ZlibZstd)
        : null;
    } catch {
      return null;
    }
  })();
  return zlibPromise;
};

type Runner = (data: Uint8Array) => Promise<Uint8Array>;

const resolveRunner = async (
  kind: "compress" | "decompress",
  level?: number
): Promise<Runner> => {
  // CompressionStream has no option, a level requires node:zlib.
  if (
    level === undefined &&
    kind === "compress" &&
    hasStreamSupport(globalThis.CompressionStream)
  ) {
    return (data) =>
      runStream(new CompressionStream("zstd" as CompressionFormat), data);
  }
  if (
    kind === "decompress" &&
    hasStreamSupport(globalThis.DecompressionStream)
  ) {
    return (data) =>
      runStream(new DecompressionStream("zstd" as CompressionFormat), data);
  }
  const zlib = await loadNodeZlib();
  if (zlib === null) {
    throw new Error(
      level === undefined
        ? "zstd is not supported in this runtime"
        : "zstd compression level is not supported in this runtime"
    );
  }
  if (kind === "compress") {
    const options = {
      params: {
        [zlib.constants.ZSTD_c_compressionLevel]: level ?? 0,
      },
    };
    return (data) =>
      runZlib(
        // oxlint-disable-next-line promise/prefer-await-to-callbacks
        (buf, cb) => zlib.zstdCompress(buf, options, cb),
        data
      );
  }
  return (data) => runZlib(zlib.zstdDecompress, data);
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
    hasStreamSupport(globalThis.CompressionStream) &&
    hasStreamSupport(globalThis.DecompressionStream)
  ) {
    return true;
  }
  return (await loadNodeZlib()) !== null;
};

const runStream = async (
  stream: CompressionStream | DecompressionStream,
  data: Uint8Array
): Promise<Uint8Array> => {
  const readable = new ReadableStream({
    start(controller) {
      controller.enqueue(data);
      controller.close();
    },
  });
  return new Uint8Array(
    await new Response(readable.pipeThrough(stream)).arrayBuffer()
  );
};

const runZlib = (
  fn: (buf: Uint8Array, cb: ZlibCallback) => void,
  data: Uint8Array
): Promise<Uint8Array> =>
  // oxlint-disable-next-line promise/avoid-new
  new Promise((resolve, reject) => {
    // oxlint-disable-next-line promise/prefer-await-to-callbacks
    fn(data, (err, result) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(new Uint8Array(result));
    });
  });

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
   * @param options.level zstd compression level (integer, higher compresses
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
    const run = await resolveRunner("compress", this.#level);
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
  /**
   * @throws Error if zstd is not supported in the runtime or data is invalid
   */
  fromUint8Array = async (data: Uint8Array): Promise<Uint8Array> => {
    const run = await resolveRunner("decompress");
    return await run(data);
  };

  /**
   * @throws TypeError if the encoding is not supported
   * @throws Error if zstd is not supported in the runtime or data is invalid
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
