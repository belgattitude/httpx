import type { Md5ChunkSource, Md5Hasher } from "../types.ts";

/** Feed all the chunks to the hasher, return its digest */
export const hashChunks = async (
  hasher: Md5Hasher,
  chunks: Md5ChunkSource
): Promise<string> => {
  // Safari can't iterate a ReadableStream with for await. A string (invalid)
  // isn't an object: `in` would throw, update() gives a clearer TypeError.
  if (
    typeof chunks === "object" &&
    "getReader" in chunks &&
    !(Symbol.asyncIterator in chunks)
  ) {
    const reader = (chunks as ReadableStream<Uint8Array>).getReader();
    try {
      for (let r = await reader.read(); !r.done; r = await reader.read()) {
        hasher.update(r.value);
      }
    } catch (error) {
      // like for await: cancel the source, keep the original error
      await reader.cancel(error).catch(() => undefined);
      throw error;
    } finally {
      reader.releaseLock();
    }
  } else {
    for await (const chunk of chunks as AsyncIterable<Uint8Array>) {
      hasher.update(chunk);
    }
  }
  return hasher.digest();
};
