/**
 * Whether the value is a Uint8Array (or a node Buffer), also from another
 * realm (iframe, node:vm) where `instanceof Uint8Array` is false.
 */
export const isUint8Array = (value: unknown): value is Uint8Array =>
  ArrayBuffer.isView(value) &&
  Object.prototype.toString.call(value) === "[object Uint8Array]";

export function assertUint8Array(bytes: unknown): asserts bytes is Uint8Array {
  if (!isUint8Array(bytes)) {
    throw new TypeError("Expected a Uint8Array");
  }
}
