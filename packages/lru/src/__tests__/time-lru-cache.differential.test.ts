import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TimeLruCache } from "../time-lru-cache";
import type { ClockCacheMs } from "../types";
import { ReferenceTimeLruCache } from "./reference/time-lru-cache.reference";

/** Deterministic PRNG (Park-Miller) so a failure is reproducible from its seed */
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
};

type Config = {
  maxSize: number;
  touchOnHas: boolean;
  defaultTTL: number;
  maxTTL?: number;
  keySpace: number;
  clockCacheMs?: ClockCacheMs;
};

const configs: Config[] = [
  { maxSize: 1, touchOnHas: false, defaultTTL: 50, keySpace: 4 },
  { maxSize: 2, touchOnHas: true, defaultTTL: 30, keySpace: 6 },
  { maxSize: 5, touchOnHas: false, defaultTTL: 100, maxTTL: 40, keySpace: 12 },
  { maxSize: 17, touchOnHas: true, defaultTTL: 60, keySpace: 40 },
  // larger than the initial typed array capacity (growth path)
  { maxSize: 100, touchOnHas: false, defaultTTL: 200, keySpace: 300 },
];

describe("TimeLruCache (index based) vs reference (linked nodes)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ...configs,
    ...configs.map((config) => {
      return { ...config, clockCacheMs: 1 as const };
    }),
  ])(
    "behaves identically for %o",
    (config) => {
      const random = createRandom(1234 + config.maxSize);
      const refEvents: string[] = [];
      const newEvents: string[] = [];
      // eslint-disable-next-line prefer-const -- assigned right after, used by callbacks
      let reference: ReferenceTimeLruCache;
      // eslint-disable-next-line prefer-const -- idem
      let actual: TimeLruCache;
      const params = {
        maxSize: config.maxSize,
        touchOnHas: config.touchOnHas,
        defaultTTL: config.defaultTTL,
        ...(config.maxTTL === undefined ? {} : { maxTTL: config.maxTTL }),
      };
      reference = new ReferenceTimeLruCache({
        ...params,
        onEviction: (k, v) => {
          refEvents.push(
            `${k}:${JSON.stringify(v)}@${reference.size}/${[...reference].length}`
          );
        },
      });
      actual = new TimeLruCache({
        ...params,
        clockCacheMs: config.clockCacheMs,
        onEviction: (k, v) => {
          newEvents.push(
            `${k}:${JSON.stringify(v)}@${actual.size}/${[...actual].length}`
          );
        },
      });

      const randomKey = () =>
        `key${Math.floor(random() ** 2 * config.keySpace)}`;
      const randomTtl = () => {
        const r = random();
        if (r < 0.5) {
          return undefined;
        }
        return r < 0.8
          ? 1 + Math.floor(random() * 20)
          : 1 + Math.floor(random() * 300);
      };

      // Each step returns [new implementation result, reference result]
      const step = (i: number): [unknown, unknown] => {
        const key = randomKey();
        const op = random();
        if (op < 0.22) {
          const ttl = randomTtl();
          return [
            actual.set(key, `v${i}`, ttl),
            reference.set(key, `v${i}`, ttl),
          ];
        }
        if (op < 0.45) {
          return [actual.get(key), reference.get(key)];
        }
        if (op < 0.57) {
          const touch = random() < 0.5 ? undefined : random() < 0.5;
          const options = touch === undefined ? undefined : { touch };
          return [actual.has(key, options), reference.has(key, options)];
        }
        if (op < 0.67) {
          const ttl = randomTtl();
          const opts = {
            forceRevalidate: random() < 0.2,
            ...(ttl === undefined ? {} : { ttl }),
          };
          const compute = () => `computed${i}`;
          return [
            actual.getOrSet(key, compute, opts),
            reference.getOrSet(key, compute, opts),
          ];
        }
        if (op < 0.75) {
          return [actual.peek(key), reference.peek(key)];
        }
        if (op < 0.8) {
          return [actual.expiresAt(key), reference.expiresAt(key)];
        }
        if (op < 0.9) {
          return [actual.delete(key), reference.delete(key)];
        }
        if (op < 0.905) {
          return [actual.clear(), reference.clear()];
        }
        return [[...actual], [...reference]];
      };

      for (let i = 0; i < 20_000; i++) {
        if (random() < 0.3) {
          vi.advanceTimersByTime(Math.floor(random() * 15));
        }
        const [actualResult, referenceResult] = step(i);

        expect(actualResult).toStrictEqual(referenceResult);
        expect(actual.size).toBe(reference.size);
        expect(actual.size).toBeLessThanOrEqual(config.maxSize);
      }

      expect([...actual]).toStrictEqual([...reference]);
      expect(newEvents).toStrictEqual(refEvents);
      expect(actual.params).toStrictEqual({
        ...reference.params,
        ...(config.clockCacheMs === undefined
          ? {}
          : { clockCacheMs: config.clockCacheMs }),
      });
      // the run must actually exercise evictions and expiries
      expect(refEvents.length).toBeGreaterThan(100);
    },
    30_000
  );

  describe("mutating the cache while iterating", () => {
    const keys = ["a", "b", "c", "d"];
    const scenarios: Record<
      string,
      (cache: TimeLruCache<number> | ReferenceTimeLruCache<number>) => string[]
    > = {
      "deleting a later entry": (cache) => {
        const seen: string[] = [];
        for (const [key] of cache) {
          seen.push(key);
          if (key === "a") {
            cache.delete("b");
          }
        }
        return seen;
      },
      "deleting the yielded entry": (cache) => {
        const seen: string[] = [];
        for (const [key] of cache) {
          seen.push(key);
          cache.delete(key);
        }
        return seen;
      },
      "clearing the cache": (cache) => {
        const seen: string[] = [];
        for (const [key] of cache) {
          seen.push(key);
          if (key === "a") {
            cache.clear();
          }
        }
        return seen;
      },
      "deleting a later entry then setting a new key (slot reuse)": (cache) => {
        const seen: string[] = [];
        for (const [key] of cache) {
          seen.push(key);
          if (key === "a") {
            cache.delete("b");
            cache.set("z", 1);
          }
        }
        return seen;
      },
      "deleting several later entries": (cache) => {
        const seen: string[] = [];
        for (const [key] of cache) {
          seen.push(key);
          if (key === "a") {
            cache.delete("b");
            cache.delete("c");
          }
        }
        return seen;
      },
    };

    it.each(Object.entries(scenarios))(
      "behaves like the reference when %s",
      (_, run) => {
        const params = { maxSize: 10, defaultTTL: 1000 };
        const cache = new TimeLruCache<number>(params);
        const reference = new ReferenceTimeLruCache<number>(params);
        for (const key of keys) {
          cache.set(key, 1);
          reference.set(key, 1);
        }

        expect(run(cache)).toStrictEqual(run(reference));
      }
    );
  });
});
