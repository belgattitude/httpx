export type DecompressorOptions = {
  /**
   * Maximum decompressed bytes per call, before text decoding.
   * An integer from 1 to 2,147,483,647. Defaults to 64 MiB.
   */
  maxOutputLength?: number;
};

export const getMaxOutputLength = (options?: DecompressorOptions): number => {
  const limit = options?.maxOutputLength ?? 64 * 1024 * 1024;
  if (!Number.isInteger(limit) || limit < 1 || limit > 2_147_483_647) {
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
  const input = new ReadableStream({
    pull(controller) {
      // Give the decoder bounded writes so one transform does not eagerly
      // expand the entire compressed input before we can check its output.
      const end = Math.min(offset + 1024, data.byteLength);
      if (offset < end) {
        controller.enqueue(data.subarray(offset, end));
        offset = end;
      }
      if (offset === data.byteLength) {
        controller.close();
      }
    },
  });

  let remaining = limit;
  const capped = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      remaining -= chunk.byteLength;
      if (remaining < 0) {
        controller.error();
        return;
      }
      controller.enqueue(chunk);
    },
  });
  const output = input.pipeThrough(stream).pipeThrough(capped);
  try {
    return new Uint8Array(await new Response(output).arrayBuffer());
  } catch (error) {
    // Some runtimes replace the stream error when reading a Response body.
    if (remaining < 0) {
      throw new RangeError("Decompressed output exceeds maxOutputLength", {
        cause: error,
      });
    }
    throw error;
  }
};
