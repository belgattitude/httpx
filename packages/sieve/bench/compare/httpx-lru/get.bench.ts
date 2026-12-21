import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getHttpxCaches } from "../../get-httpx-caches";

// Each variant has its own closure, so that every call site stays monomorphic.
const seeds = benchSeeds.getSeeds();
const { maxSize } = benchSeeds;
const title = `get() ${seeds.length} hits / maxSize ${maxSize}`;
const cacheParams = { maxSize, prepopulate: seeds };

describe(`@httpx/sieve vs @httpx/lru: ${title}`, () => {
  test(`@httpx/sieve vs @httpx/lru: ${title}`, async ({ bench }) => {
    const caches = getHttpxCaches(cacheParams);
    await bench.compare(
      bench(`SieveCache`, () => {
        for (const { key } of seeds) {
          caches.sieve.get(key);
        }
      }),
      bench(`LruCache`, () => {
        for (const { key } of seeds) {
          caches.lru.get(key);
        }
      }),
      bench(`TimeSieveCache`, () => {
        for (const { key } of seeds) {
          caches.timeSieve.get(key);
        }
      }),
      bench(`TimeSieveCache(ttlResolution: 1)`, () => {
        for (const { key } of seeds) {
          caches.timeSieveResolution.get(key);
        }
      }),
      bench(`TimeLruCache`, () => {
        for (const { key } of seeds) {
          caches.timeLru.get(key);
        }
      }),
      benchOptions
    );
  });
});
