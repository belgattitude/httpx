/**
 * Internal helpers shared by the opt-in codec subpaths (zstd, brotli).
 */
export type ZlibCallback = (err: Error | null, result: Uint8Array) => void;

export type Runner = (data: Uint8Array) => Promise<Uint8Array>;

/**
 * Whether the runtime accepts the given format in CompressionStream or
 * DecompressionStream (constructing the stream throws otherwise).
 */
export const hasStreamSupport = (
  ctor: typeof CompressionStream | typeof DecompressionStream | undefined,
  format: string
): boolean => {
  if (ctor === undefined) {
    return false;
  }
  try {
    const instance = new ctor(format as CompressionFormat);
    return instance !== undefined;
  } catch {
    return false;
  }
};

let zlibPromise: Promise<Record<string, unknown> | null> | undefined;

/**
 * Lazily load node:zlib (node, bun, deno), null if unavailable.
 * The specifier is hidden from bundlers so browser builds never try to resolve it.
 */
export const loadNodeZlib = (): Promise<Record<string, unknown> | null> => {
  zlibPromise ??= (async () => {
    try {
      const specifier = "node:zlib";
      return (await import(
        /* webpackIgnore: true */ /* @vite-ignore */ specifier
      )) as Record<string, unknown>;
    } catch {
      return null;
    }
  })();
  return zlibPromise;
};

export const runStream = async (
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

export const runZlib = (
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
