/**
 * "No slot": end of the FIFO queue, empty hand or empty free list.
 * @internal
 */
export const NIL = -1;

/**
 * Initial capacity of the slot arrays, they grow by doubling up to maxSize.
 * @internal
 */
export const INITIAL_CAPACITY = 16;

/**
 * Slot indexes are stored in Int32Arrays (exclusive upper bound of maxSize).
 * @internal
 */
export const MAX_SLOTS = 2_147_483_647;

/**
 * @internal
 */
export const resize = <T extends Float64Array | Int32Array | Uint8Array>(
  array: T,
  length: number
): T => {
  const resized = new (array.constructor as new (length: number) => T)(length);
  resized.set(array);
  return resized;
};

/**
 * @internal
 * @throws TypeError when not an integer in [1, max)
 */
export const assertPositiveInteger = (
  value: number,
  name: string,
  max = Infinity
): void => {
  if (!Number.isSafeInteger(value) || value < 1 || value >= max) {
    throw new TypeError(`Invalid ${name}`);
  }
};
