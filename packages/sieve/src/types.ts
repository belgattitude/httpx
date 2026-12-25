export type BaseCacheKeyTypes = string | number;
export type Milliseconds = number;
/** How long the time is reused: whole milliseconds, from 1 to 10 */
export type ClockCacheMs = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
type PositiveNumberGreaterThanZero = number;
export type EpochTimeInMilliseconds = PositiveNumberGreaterThanZero;

export interface SieveCacheHasOptions {
  /**
   * If true, the item will be marked as visited (protected from the next eviction pass).
   * @default option touchOnHas in the constructor
   */
  touch?: boolean;
}

type BaseCacheValueTypes =
  | string
  | number
  | bigint
  | boolean
  | null
  | unknown[]
  // objects or functions, but not promises
  // oxlint-disable-next-line typescript/no-invalid-void-type -- public type, `void` makes any `then` property incompatible
  | (object & { then?: void })
  | Record<string | number | symbol, unknown>;

export type SupportedCacheValues =
  | Readonly<BaseCacheValueTypes>
  | BaseCacheValueTypes;
