import type { BaseCacheKeyTypes } from "./types";

/**
 * Entry of the FIFO queue. `prev` points to a newer entry, `next` to an older one.
 * @internal
 */
export class SieveNode<TValue, TKey extends BaseCacheKeyTypes = string> {
  readonly key: TKey;
  value: TValue;
  visited = false;
  prev: SieveNode<TValue, TKey> | null = null;
  next: SieveNode<TValue, TKey> | null = null;
  constructor(key: TKey, value: TValue) {
    this.key = key;
    this.value = value;
  }
}

export class SieveNodeWithExpiry<
  TValue,
  TKey extends BaseCacheKeyTypes = string,
> extends SieveNode<TValue, TKey> {
  expiry: number;
  constructor(key: TKey, value: TValue, expiry: number) {
    super(key, value);
    this.expiry = expiry;
  }
}
