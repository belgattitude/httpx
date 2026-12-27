import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getHttpxCaches, getSkewedKeys } from "../../get-httpx-caches";

// Each variant has its own closure, so that every call site stays monomorphic.
const { maxSize, maxSizeHalf } = benchSeeds;
const keys = getSkewedKeys({
  accesses: maxSize * 10,
  distinctKeys: maxSize * 2,
});
const title = `get(), set() on miss: ${keys.length} skewed accesses over ${maxSize * 2} keys / maxSize ${maxSizeHalf}`;
const cacheParams = { maxSize: maxSizeHalf };

describe(`@httpx/sieve vs @httpx/lru: ${title}`, () => {
  test(`@httpx/sieve vs @httpx/lru: ${title}`, async ({ bench }) => {
    const caches = getHttpxCaches(cacheParams);
    await bench.compare(
      bench(`@httpx/sieve`, () => {
        for (const key of keys) {
          if (caches.sieve.get(key) === undefined) {
            caches.sieve.set(key, key);
          }
        }
      }),
      bench(`@httpx/lru`, () => {
        for (const key of keys) {
          if (caches.lru.get(key) === undefined) {
            caches.lru.set(key, key);
          }
        }
      }),
      bench(`@httpx/time-sieve`, () => {
        for (const key of keys) {
          if (caches.timeSieve.get(key) === undefined) {
            caches.timeSieve.set(key, key);
          }
        }
      }),
      bench(`@httpx/time-sieve(clockCacheMs: 1)`, () => {
        for (const key of keys) {
          if (caches.timeSieveResolution.get(key) === undefined) {
            caches.timeSieveResolution.set(key, key);
          }
        }
      }),
      bench(`@httpx/time-lru`, () => {
        for (const key of keys) {
          if (caches.timeLru.get(key) === undefined) {
            caches.timeLru.set(key, key);
          }
        }
      }),
      benchOptions
    );
  });
});
