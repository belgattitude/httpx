export function assertUint8Array(bytes: unknown): asserts bytes is Uint8Array {
  if (!(bytes instanceof Uint8Array)) {
    throw new TypeError("Expected a Uint8Array");
  }
}
