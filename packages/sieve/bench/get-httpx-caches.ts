import type * as LruSources from "@httpx/lru";

import type * as SieveSources from "../src";

/**
 * The built files of both packages (`pnpm build` in packages/sieve and
 * packages/lru), not the package names: they resolve to the sources through
 * the `httpx-monorepo-source` condition, and vitest runs the sources through
 * the vite module runner, where every internal import is a getter that adds
 * overhead to the measures.
 * @link https://vitest.dev/guide/benchmarking#module-runner-overhead
 */
const importBuilt = async <T>(path: string, name: string): Promise<T> =>
  (await import(/* @vite-ignore */ path).catch((error: unknown) => {
    throw new Error(`The benchmarks require ${name} to be built (pnpm build)`, {
      cause: error,
    });
  })) as T;

const { SieveCache, TimeSieveCache } = await importBuilt<typeof SieveSources>(
  "../dist/index.js",
  "@httpx/sieve"
);
// through the workspace link of the `@httpx/lru` devDependency
const { LruCache, TimeLruCache } = await importBuilt<typeof LruSources>(
  "../node_modules/@httpx/lru/dist/index.js",
  "@httpx/lru"
);

const EIGHT_SECONDS = 8000;

export const getHttpxCaches = (params: {
  maxSize: number;
  prepopulate?: { key: string; value: string }[];
}) => {
  const { maxSize, prepopulate } = params;
  const caches = {
    sieve: new SieveCache<string>({ maxSize }),
    lru: new LruCache<string>({ maxSize }),
    timeSieve: new TimeSieveCache<string>({
      maxSize,
      defaultTTL: EIGHT_SECONDS,
    }),
    timeSieveResolution: new TimeSieveCache<string>({
      maxSize,
      defaultTTL: EIGHT_SECONDS,
      ttlResolution: 1,
    }),
    timeLru: new TimeLruCache<string>({ maxSize, defaultTTL: EIGHT_SECONDS }),
  };
  for (const { key, value } of prepopulate ?? []) {
    for (const cache of Object.values(caches)) {
      cache.set(key, value);
    }
  }
  return caches;
};

/**
 * Skewed access stream: ~80% of the accesses on 20% of the keys (fixed seed).
 */
export const getSkewedKeys = (params: {
  accesses: number;
  distinctKeys: number;
}): string[] => {
  const { accesses, distinctKeys } = params;
  const hot = Math.floor(distinctKeys / 5);
  let seed = 42;
  const random = () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    return seed / 2_147_483_648;
  };
  return Array.from({ length: accesses }, () =>
    random() < 0.8
      ? `key-${Math.floor(random() * hot)}`
      : `key-${hot + Math.floor(random() * (distinctKeys - hot))}`
  );
};
