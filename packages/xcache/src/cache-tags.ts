type CacheTagValue = string | number | bigint;

/**
 * Tag definitions by name: `true` for a static tag, or a function returning
 * the value to append to the name.
 */
export type CacheTagDefinitions = Record<
  string,
  true | ((...args: never[]) => CacheTagValue)
>;

/**
 * Typed tags created by defineCacheTags: static tags are strings, the others
 * are functions returning the tag.
 */
export type CacheTags<TDefinitions extends CacheTagDefinitions> = {
  readonly [
    K in keyof TDefinitions & (string | number)
  ]: TDefinitions[K] extends (...args: infer TArgs) => infer TValue
    ? (...args: TArgs) => `${K}:${TValue & CacheTagValue}`
    : `${K}`;
};

/**
 * Reject the definitions being either static or a function (ie: a
 * condition), as the type of the tag can't be known.
 */
type UnambiguousDefinitions<TDefinitions extends CacheTagDefinitions> = {
  [K in keyof TDefinitions]: true extends TDefinitions[K]
    ? true
    : TDefinitions[K];
};

/**
 * Union of the tags created by defineCacheTags, to type the tags of a cache.
 *
 * @example
 * ```typescript
 * const tags = defineCacheTags({ users: true, user: (id: number) => id });
 * type AppTag = InferCacheTag<typeof tags>; // "users" | `user:${number}`
 * const xMemCache = new XMemCache<AppTag>({ lru });
 * ```
 */
export type InferCacheTag<TTags> = {
  [K in keyof TTags]: TTags[K] extends (...args: never[]) => infer TTag
    ? TTag
    : TTags[K];
}[keyof TTags] &
  string;

/**
 * Define typed cache tags. The names are the tags (`true`), or their prefix
 * when a function returns the value to append (`name:value`).
 *
 * @example
 * ```typescript
 * import { defineCacheTags, XMemCache, type InferCacheTag } from '@httpx/xcache';
 *
 * const tags = defineCacheTags({
 *   users: true,
 *   user: (id: number) => id,
 * });
 * tags.users; // "users"
 * tags.user(1); // "user:1"
 *
 * const xMemCache = new XMemCache<InferCacheTag<typeof tags>>({
 *   lru: { maxSize: 50, defaultTTL: 5000 },
 * });
 * xMemCache.invalidateTags(tags.user(1));
 * ```
 */
export const defineCacheTags = <const TDefinitions extends CacheTagDefinitions>(
  definitions: TDefinitions & UnambiguousDefinitions<TDefinitions>
): CacheTags<TDefinitions> =>
  Object.fromEntries(
    Object.entries(definitions).map(([name, definition]) => [
      name,
      definition === true
        ? name
        : (...args: never[]) => `${name}:${definition(...args)}`,
    ])
  ) as CacheTags<TDefinitions>;
