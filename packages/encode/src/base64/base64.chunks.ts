import { invalidBase64Error, whitespaceRegexp } from "./base64-helpers";
import type {
  Base64Alphabet,
  Base64ChunkDecoder,
  Base64ChunkDecoderOptions,
  Base64ChunkEncoder,
  Base64ChunkEncoderOptions,
  Base64ChunkSource,
  Base64Encoder,
} from "./base64.types";

// Chunked base64 on top of any Base64Encoder implementation: only complete
// groups (3 bytes, 4 characters) are given to it, the rest waits for the
// next chunk. Used by the index files, with the implementation they select.

/** The alphabet only: padding and last chunk rules apply to the end */
const getGroupOptions = (options?: {
  alphabet?: Base64Alphabet;
}): { alphabet?: Base64Alphabet } =>
  options?.alphabet === undefined ? {} : { alphabet: options.alphabet };

/**
 * Whether the value is a Uint8Array (or a node Buffer), also from another
 * realm (iframe, node:vm) where `instanceof Uint8Array` is false.
 */
const isUint8Array = (value: unknown): value is Uint8Array =>
  ArrayBuffer.isView(value) &&
  Object.prototype.toString.call(value) === "[object Uint8Array]";

/** Call `fn` with every chunk of the source */
const forEachChunk = async <T>(
  chunks: Base64ChunkSource<T>,
  fn: (chunk: T) => void
): Promise<void> => {
  // Safari can't iterate a ReadableStream with for await. A string source
  // is iterable but not an object: `in` would throw.
  if (
    typeof chunks === "object" &&
    "getReader" in chunks &&
    !(Symbol.asyncIterator in chunks)
  ) {
    const reader = (chunks as ReadableStream<T>).getReader();
    try {
      for (let r = await reader.read(); !r.done; r = await reader.read()) {
        fn(r.value);
      }
    } catch (error) {
      // like for await: cancel the source, keep the original error
      await reader.cancel(error).catch(() => undefined);
      throw error;
    } finally {
      reader.releaseLock();
    }
  } else {
    for await (const chunk of chunks as AsyncIterable<T>) {
      fn(chunk);
    }
  }
};

export const createChunkEncoder = (
  base64: Base64Encoder,
  options?: Base64ChunkEncoderOptions
): Base64ChunkEncoder => {
  const state = options?.state;
  if (state !== undefined && !(isUint8Array(state) && state.length < 3)) {
    throw new TypeError("Invalid base64 encoder state");
  }
  // padding is only added by end()
  const groupOptions = getGroupOptions(options);
  let pending =
    state === undefined ? new Uint8Array(0) : Uint8Array.from(state);

  return {
    update: (bytes) => {
      if (!isUint8Array(bytes)) {
        throw new TypeError("Expected a Uint8Array");
      }
      let output = "";
      let pos = 0;
      if (pending.length > 0) {
        // complete the pending group with the first bytes
        pos = Math.min(3 - pending.length, bytes.length);
        const group = new Uint8Array(pending.length + pos);
        group.set(pending);
        group.set(bytes.subarray(0, pos), pending.length);
        if (group.length < 3) {
          pending = group;
          return "";
        }
        output = base64.fromUint8Array(group, groupOptions);
      }
      const end = bytes.length - ((bytes.length - pos) % 3);
      if (end > pos) {
        output += base64.fromUint8Array(bytes.subarray(pos, end), groupOptions);
      }
      // a copy: Buffer.slice() returns a view, the caller may reuse the buffer
      pending = new Uint8Array(bytes.subarray(end));
      return output;
    },
    end: () => {
      const rest = pending;
      pending = new Uint8Array(0);
      return rest.length > 0 ? base64.fromUint8Array(rest, options) : "";
    },
    exportState: () => Uint8Array.from(pending),
  };
};

export const createChunkDecoder = (
  base64: Base64Encoder,
  options?: Base64ChunkDecoderOptions
): Base64ChunkDecoder => {
  const state = options?.state ?? "";
  if (typeof state !== "string" || state.length > 4) {
    throw new TypeError("Invalid base64 decoder state");
  }
  const groupOptions = getGroupOptions(options);
  let pending = state;

  return {
    update: (text) => {
      if (typeof text !== "string") {
        throw new TypeError("Expected a string");
      }
      const data = pending + text.replaceAll(whitespaceRegexp, "");
      let end = data.length - (data.length % 4);
      const paddingAt = data.indexOf("=");
      if (paddingAt !== -1) {
        // the group with the padding must be the last one: keep it for end()
        end = paddingAt - (paddingAt % 4);
        if (data.length - end > 4) {
          throw invalidBase64Error("unexpected data after the padding");
        }
      }
      pending = data.slice(end);
      return base64.toUint8Array(data.slice(0, end), groupOptions);
    },
    end: () => {
      const rest = pending;
      pending = "";
      return base64.toUint8Array(rest, options);
    },
    exportState: () => pending,
  };
};

export const encodeChunks = async (
  base64: Base64Encoder,
  chunks: Base64ChunkSource<Uint8Array>,
  options?: Base64ChunkEncoderOptions
): Promise<string> => {
  const encoder = createChunkEncoder(base64, options);
  let output = "";
  await forEachChunk(chunks, (chunk) => {
    output += encoder.update(chunk);
  });
  return output + encoder.end();
};

export const decodeChunks = async (
  base64: Base64Encoder,
  chunks: Base64ChunkSource<string>,
  options?: Base64ChunkDecoderOptions
): Promise<Uint8Array<ArrayBuffer>> => {
  const decoder = createChunkDecoder(base64, options);
  const parts: Uint8Array[] = [];
  let length = 0;
  const push = (part: Uint8Array): void => {
    parts.push(part);
    length += part.length;
  };
  await forEachChunk(chunks, (chunk) => {
    push(decoder.update(chunk));
  });
  push(decoder.end());
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
};
