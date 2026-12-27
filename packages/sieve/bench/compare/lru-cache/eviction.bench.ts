import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getSieveCaches } from "../../get-sieve-caches";

const { maxSizeHalf } = benchSeeds;

const seeds = benchSeeds.getSeeds();
const benchTtl = 6000; // 6 seconds
describe(`@httpx/sieve.set() ${seeds.length} items / maxSize: ${maxSizeHalf}`, () => {
  test(`@httpx/sieve.set() ${seeds.length} items / maxSize: ${maxSizeHalf}`, async ({
    bench,
  }) => {
    const caches = getSieveCaches({
      maxSize: maxSizeHalf,
    });

    await bench.compare(
      bench(`@httpx/sieve.set()`, () => {
        for (const { key, value } of seeds) {
          caches["@httpx/sieve"].cache.set(key, value);
        }
      }),
      bench(`@httpx/time-sieve.set()`, () => {
        for (const { key, value } of seeds) {
          caches["@httpx/time-sieve"].cache.set(key, value, benchTtl);
        }
      }),
      bench(`@httpx/time-sieve(clockCacheMs: 1).set()`, () => {
        for (const { key, value } of seeds) {
          caches["@httpx/time-sieve-resolution"].cache.set(
            key,
            value,
            benchTtl
          );
        }
      }),
      bench(`quick-lru@${caches["quick-lru"].version}.set()`, () => {
        for (const { key, value } of seeds) {
          caches["quick-lru"].cache.set(key, value, { maxAge: benchTtl });
        }
      }),
      bench(`lru-cache@${caches["lru-cache"].version}.set()`, () => {
        for (const { key, value } of seeds) {
          caches["lru-cache"].cache.set(key, value);
        }
      }),
      bench(`lru-cache@${caches["lru-cache"].version}.set(/with ttl/)`, () => {
        for (const { key, value } of seeds) {
          caches["lru-cache"].cache.set(key, value, { ttl: benchTtl });
        }
      }),
      benchOptions
    );
  });
});
