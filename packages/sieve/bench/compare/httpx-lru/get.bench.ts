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
      bench(`@httpx/sieve`, () => {
        for (const { key } of seeds) {
          caches.sieve.get(key);
        }
      }),
      bench(`@httpx/lru`, () => {
        for (const { key } of seeds) {
          caches.lru.get(key);
        }
      }),
      bench(`@httpx/time-sieve`, () => {
        for (const { key } of seeds) {
          caches.timeSieve.get(key);
        }
      }),
      bench(`@httpx/time-sieve(clockCacheMs: 1)`, () => {
        for (const { key } of seeds) {
          caches.timeSieveResolution.get(key);
        }
      }),
      bench(`@httpx/time-lru`, () => {
        for (const { key } of seeds) {
          caches.timeLru.get(key);
        }
      }),
      benchOptions
    );
  });
});
