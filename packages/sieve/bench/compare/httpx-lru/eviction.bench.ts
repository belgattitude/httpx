import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getHttpxCaches } from "../../get-httpx-caches";

// Each variant has its own closure, so that every call site stays monomorphic.
const seeds = benchSeeds.getSeeds();
const { maxSizeHalf } = benchSeeds;
const title = `set() ${seeds.length} items / maxSize ${maxSizeHalf} (evicting)`;
const cacheParams = { maxSize: maxSizeHalf };

describe(`@httpx/sieve vs @httpx/lru: ${title}`, () => {
  test(`@httpx/sieve vs @httpx/lru: ${title}`, async ({ bench }) => {
    const caches = getHttpxCaches(cacheParams);
    await bench.compare(
      bench(`@httpx/sieve`, () => {
        for (const { key, value } of seeds) {
          caches.sieve.set(key, value);
        }
      }),
      bench(`@httpx/lru`, () => {
        for (const { key, value } of seeds) {
          caches.lru.set(key, value);
        }
      }),
      bench(`@httpx/time-sieve`, () => {
        for (const { key, value } of seeds) {
          caches.timeSieve.set(key, value);
        }
      }),
      bench(`@httpx/time-sieve(clockCacheMs: 1)`, () => {
        for (const { key, value } of seeds) {
          caches.timeSieveResolution.set(key, value);
        }
      }),
      bench(`@httpx/time-lru`, () => {
        for (const { key, value } of seeds) {
          caches.timeLru.set(key, value);
        }
      }),
      benchOptions
    );
  });
});
