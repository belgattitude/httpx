import { describe, test } from "vitest";

import { benchOptions, benchSeeds } from "../../bench-options";
import { getSieveCaches } from "../../get-sieve-caches";

const seeds = benchSeeds.getSeeds();

describe(`@httpx/sieve iterator - ${seeds.length} items`, () => {
  test(`@httpx/sieve iterator - ${seeds.length} items`, async ({ bench }) => {
    const caches = getSieveCaches({
      maxSize: seeds.length,
      prepopulate: seeds,
    });

    await bench.compare(
      bench(`@httpx/sieve - forEach`, () => {
        const results: string[] = [];
        for (const [key, _value] of caches["@httpx/sieve"].cache) {
          results.push(key);
        }
      }),
      bench(`quick-lru@${caches["quick-lru"].version} - forEach`, () => {
        const results: string[] = [];
        for (const [key, _value] of caches[
          "quick-lru"
        ].cache.entriesAscending()) {
          results.push(key as string);
        }
      }),
      bench(`lru-cache@${caches["lru-cache"].version} - forEach`, () => {
        const results: string[] = [];
        for (const [key, _value] of caches["lru-cache"].cache.entries()) {
          results.push(key as string);
        }
      }),
      benchOptions
    );
  });
});
