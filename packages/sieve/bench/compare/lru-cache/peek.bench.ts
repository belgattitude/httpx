import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getSieveCaches } from "../../get-sieve-caches";

const seeds = benchSeeds.getSeeds();

describe(`@httpx/sieve.peek() - ${seeds.length} items / maxSize: ${seeds.length}`, () => {
  test(`@httpx/sieve.peek() - ${seeds.length} items / maxSize: ${seeds.length}`, async ({
    bench,
  }) => {
    const caches = getSieveCaches({
      maxSize: seeds.length,
      prepopulate: seeds,
    });

    await bench.compare(
      bench(`@httpx/sieve.peek()`, () => {
        for (const { key } of seeds) {
          caches["@httpx/sieve"].cache.peek(key);
        }
      }),
      bench(`quick-lru@${caches["quick-lru"].version}.peek()`, () => {
        for (const { key } of seeds) {
          caches["quick-lru"].cache.peek(key);
        }
      }),
      bench(`lru-cache@${caches["lru-cache"].version}.peek()`, () => {
        for (const { key } of seeds) {
          caches["lru-cache"].cache.peek(key);
        }
      }),
      benchOptions
    );
  });
});
