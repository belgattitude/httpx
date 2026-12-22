/**
 * Read the low 53 bits of a 64-bit big-endian hash, as a safe integer.
 *
 * Same as `Number(BigInt.asUintN(53, hash))`, but faster: no BigInt is created.
 */
export const readSafeInteger = (hash: DataView): number =>
  // The low 21 bits of the high word, then the low word
  // oxlint-disable-next-line no-bitwise
  (hash.getUint32(0) & 0x1f_ff_ff) * 0x1_00_00_00_00 + hash.getUint32(4);
