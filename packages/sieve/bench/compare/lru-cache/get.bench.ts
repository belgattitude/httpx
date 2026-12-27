import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getSieveCaches } from "../../get-sieve-caches";

const { maxSize } = benchSeeds;

const seeds = benchSeeds.getSeeds();

describe(`@httpx/sieve.get() - ${seeds.length} items / maxSize: ${maxSize}`, () => {
  test(`@httpx/sieve.get() - ${seeds.length} items / maxSize: ${maxSize}`, async ({
    bench,
  }) => {
    const caches = getSieveCaches({
      maxSize,
      prepopulate: seeds,
    });

    await bench.compare(
      bench(`@httpx/sieve.get()`, () => {
        for (const { key } of seeds) {
          caches["@httpx/sieve"].cache.get(key);
        }
      }),
      bench(`@httpx/time-sieve.get()`, () => {
        for (const { key } of seeds) {
          caches["@httpx/time-sieve"].cache.get(key);
        }
      }),
      bench(`@httpx/time-sieve(clockCacheMs: 1).get()`, () => {
        for (const { key } of seeds) {
          caches["@httpx/time-sieve-resolution"].cache.get(key);
        }
      }),
      bench(`quick-lru@${caches["quick-lru"].version}.get()`, () => {
        for (const { key } of seeds) {
          caches["quick-lru"].cache.get(key);
        }
      }),
      bench(`lru-cache@${caches["lru-cache"].version}.get()`, () => {
        for (const { key } of seeds) {
          caches["lru-cache"].cache.get(key);
        }
      }),
      benchOptions
    );
  });
});
