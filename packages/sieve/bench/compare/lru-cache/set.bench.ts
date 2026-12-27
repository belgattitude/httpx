import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getSieveCaches } from "../../get-sieve-caches";

const seeds = benchSeeds.getSeeds();

describe(`@httpx/sieve.set() ${seeds.length} items / maxSize: ${seeds.length}`, () => {
  test(`@httpx/sieve.set() ${seeds.length} items / maxSize: ${seeds.length}`, async ({
    bench,
  }) => {
    const caches = getSieveCaches({
      maxSize: seeds.length,
    });

    await bench.compare(
      bench(`@httpx/sieve.set()`, () => {
        for (const { key, value } of seeds) {
          caches["@httpx/sieve"].cache.set(key, value);
        }
      }),
      bench(`quick-lru@${caches["quick-lru"].version}.set()`, () => {
        for (const { key, value } of seeds) {
          caches["quick-lru"].cache.set(key, value);
        }
      }),
      bench(`lru-cache@${caches["lru-cache"].version}.set()`, () => {
        for (const { key, value } of seeds) {
          caches["lru-cache"].cache.set(key, value);
        }
      }),
      benchOptions
    );
  });
});
