import { type Runner, runZlib, type ZlibCallback } from "./codec-utils";

export type DecompressorOptions = {
  /**
   * Maximum size of the decompressed data in bytes, before text decoding, or
   * `false` to disable the check.
   *
   * It protects against decompression bombs (a few KB expanding to several GB).
   * Only disable it for data you trust.
   *
   * @default 209_715_200 (200 MiB)
   */
  maxOutputLength?: number | false;
};

/** Limit in bytes, Infinity when disabled */
export const getMaxOutputLength = (options?: DecompressorOptions): number => {
  const limit = options?.maxOutputLength ?? 209_715_200;
  if (limit === false) {
    return Infinity;
  }
  // also rejects NaN
  if (!(limit >= 1)) {
    throw new RangeError("Invalid maxOutputLength");
  }
  return limit;
};

export const runDecompressionStream = async (
  stream: DecompressionStream,
  data: Uint8Array,
  limit: number
): Promise<Uint8Array> => {
  let offset = 0;
  // Some runtimes expand a whole input chunk before the output can be read:
  // slices bound what's expanded above the limit.
  const input = new ReadableStream({
    pull(controller) {
      controller.enqueue(data.subarray(offset, offset + 65_536));
      offset += 65_536;
      if (offset >= data.length) {
        controller.close();
      }
    },
  });
  // The output is read directly: counting the bytes in a TransformStream makes
  // the decompression twice slower.
  const reader = input.pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let result = await reader.read();
  while (!result.done) {
    size += result.value.length;
    if (size > limit) {
      // Not awaited: the error to report is the limit
      reader.cancel().catch(Boolean);
      throw new RangeError("Decompressed output exceeds maxOutputLength");
    }
    chunks.push(result.value);
    // oxlint-disable-next-line no-await-in-loop -- chunks are sequential
    result = await reader.read();
  }
  const output = new Uint8Array(size);
  size = 0;
  for (const chunk of chunks) {
    output.set(chunk, size);
    size += chunk.length;
  }
  return output;
};

export const createZlibDecompressor =
  (
    decompress: (
      buf: Uint8Array,
      options: { maxOutputLength?: number },
      cb: ZlibCallback
    ) => void,
    limit: number
  ): Runner =>
  async (data) => {
    const run = (options: { maxOutputLength?: number }) =>
      // oxlint-disable-next-line promise/prefer-await-to-callbacks
      runZlib((buf, cb) => {
        decompress(buf, options, cb);
      }, data);
    if (limit === Infinity) {
      return await run({});
    }
    try {
      return await run({ maxOutputLength: limit });
    } catch (error) {
      // Above what the runtime supports (i.e. 128 MiB in Cloudflare Workers):
      // its own limit, which is lower, applies.
      if ((error as { code?: string }).code === "ERR_OUT_OF_RANGE") {
        return await run({});
      }
      throw error;
    }
  };
