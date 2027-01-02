/**
 * Computes a md5 hash from bytes received in chunks.
 *
 * @see createMd5Hasher
 */
export interface Md5Hasher {
  /**
   * Add bytes to the hash. To hash a string, encode it first, ie: with
   * `new TextEncoder().encode(text)` or a `TextEncoderStream`.
   *
   * @throws TypeError if the input is not a Uint8Array
   */
  update: (bytes: Uint8Array) => this;
  /**
   * Return the hash of all the bytes added so far, as an hexadecimal string.
   * The hasher is not reset: more bytes can still be added.
   */
  digest: () => string;
}

/**
 * A md5 hasher whose progress can be saved, and resumed later.
 *
 * @see createResumableMd5Hasher
 */
export interface ResumableMd5Hasher extends Md5Hasher {
  /**
   * Save the progress of the hasher: 24 to 87 bytes. Give them to
   * `createResumableMd5Hasher(state)` to continue hashing, ie: in another
   * request or process. The format is stable across versions and runtimes.
   */
  exportState: () => Uint8Array<ArrayBuffer>;
}

/**
 * Chunks accepted by `md5FromChunks`: an array, a (async) generator, a node
 * stream or a web `ReadableStream` of bytes.
 */
export type Md5ChunkSource =
  | Iterable<Uint8Array>
  | AsyncIterable<Uint8Array>
  | ReadableStream<Uint8Array>;
