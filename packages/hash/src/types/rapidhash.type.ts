export type RapidHashV1DefaultOptions = {
  /**
   * The seed to use for hashing, wrapped to 64 bits. If not provided, a default
   * 0n seed will be used: same as `Bun.hash.rapidhash`.
   *
   * The `rapidhash()` function of the C library uses `0xbdd89aa982704029n`.
   */
  defaultSeed?: bigint;
};

export type RapidHashV1Options = {
  /**
   * The seed to use for hashing, wrapped to 64 bits. If not provided, the
   * `defaultSeed` of the hasher will be used.
   */
  seed?: bigint;
};
