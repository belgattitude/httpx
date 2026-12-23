import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LruCache } from "../lru-cache";
import { TimeLruCache } from "../time-lru-cache";

type Cache = LruCache<number> | TimeLruCache<number>;
type OnEviction = (key: string, value: number, cache: Cache) => unknown;

const TTL = 50;

const factories = {
  LruCache: (maxSize: number, onEviction: OnEviction): Cache => {
    const cache = new LruCache<number>({
      maxSize,
      onEviction: (key, value) => {
        onEviction(key, value, cache);
      },
    });
    return cache;
  },
  TimeLruCache: (maxSize: number, onEviction: OnEviction): Cache => {
    const cache = new TimeLruCache<number>({
      maxSize,
      defaultTTL: TTL,
      onEviction: (key, value) => {
        onEviction(key, value, cache);
      },
    });
    return cache;
  },
};

/** Keys, limited to detect a cycle */
const getKeys = (cache: Cache): string[] => {
  const keys: string[] = [];
  for (const [key] of cache) {
    keys.push(key);
    if (keys.length > 1000) {
      throw new Error("Endless iteration");
    }
  }
  return keys;
};

const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
};

describe("onEviction", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe.each(Object.entries(factories))("%s", (name, create) => {
    it("should be called when the entry is already removed", () => {
      const calls: unknown[] = [];
      const cache = create(2, (key, value, c) => {
        calls.push([key, value, c.peek(key), c.size]);
      });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("c", 3);

      expect(calls).toStrictEqual([["a", 1, undefined, 2]]);
    });

    it.each<[string, OnEviction]>([
      ["get", (key, _value, c) => c.get(key)],
      ["has", (key, _value, c) => c.has(key, { touch: true })],
      ["delete", (key, _value, c) => c.delete(key)],
    ])("should stay limited to maxSize with %s", (_name, onEviction) => {
      const cache = create(3, onEviction);
      for (let i = 0; i < 100; i++) {
        cache.set(`k${i}`, i);
      }

      expect(cache.size).toBe(3);
      expect(getKeys(cache)).toStrictEqual(["k97", "k98", "k99"]);
    });

    it("should allow to keep an entry by adding it again", () => {
      const cache = create(3, (key, value, c) => {
        if (key === "pinned") {
          c.set(key, value);
        }
      });
      cache.set("pinned", 42);
      for (let i = 0; i < 100; i++) {
        cache.set(`k${i}`, i);

        expect(cache.peek("pinned")).toBe(42);
        expect(cache.size).toBeLessThanOrEqual(3);
      }

      expect(getKeys(cache)).toHaveLength(3);
    });

    it("should stay valid when it throws", () => {
      const cache = create(3, () => {
        throw new Error("callback");
      });
      for (let i = 0; i < 3; i++) {
        cache.set(`k${i}`, i);
      }
      for (let i = 3; i < 100; i++) {
        expect(() => cache.set(`k${i}`, i)).toThrow("callback");
        expect(cache.peek(`k${i}`)).toBe(i);
      }

      expect(cache.size).toBe(3);
      expect(getKeys(cache)).toStrictEqual(["k97", "k98", "k99"]);
    });

    it("should not corrupt the order when it moves the neighbour of the entry", () => {
      let calls = 0;
      const cache = create(2, (key, _value, c) => {
        if (calls++ === 0) {
          c.get("a");
          c.get(key);
          c.delete("a");
        }
      });
      for (const key of "bacd") {
        cache.set(key, 1);
      }

      expect(getKeys(cache)).toStrictEqual(["c", "d"]);

      cache.delete("d");

      expect(getKeys(cache)).toStrictEqual(["c"]);
    });

    it("should stay consistent whatever the callback does", () => {
      const errors: string[] = [];
      for (let seed = 1; seed <= 1500; seed++) {
        const random = createRandom(seed * 7919);
        const maxSize = 1 + Math.floor(random() * 6);
        const randomKey = () => `k${Math.floor(random() * (maxSize * 2 + 1))}`;
        const run = (cache: Cache, key: string) => {
          const op = random();
          if (op < 0.4) {
            cache.set(key, op);
          } else if (op < 0.6) {
            cache.get(key);
          } else if (op < 0.75) {
            cache.has(key, { touch: true });
          } else if (op < 0.95) {
            cache.delete(key);
          } else {
            cache.clear();
          }
        };
        let depth = 0;
        const cache = create(maxSize, (key, _value, c) => {
          if (depth < 2) {
            depth++;
            for (let i = Math.floor(random() * 4); i > 0; i--) {
              run(c, random() < 0.4 ? key : randomKey());
            }
            depth--;
          }
        });
        for (let i = 0; i < 40; i++) {
          vi.advanceTimersByTime(Math.floor(random() * 10));
          run(cache, randomKey());
          const keys = getKeys(cache);
          if (
            cache.size > maxSize ||
            keys.length !== cache.size ||
            new Set(keys).size !== keys.length
          ) {
            errors.push(
              `${name}: seed ${seed}, step ${i}, keys ${keys.join(",")}`
            );
          }
        }
      }

      expect(errors).toStrictEqual([]);
    });
  });

  describe("expired entry of TimeLruCache", () => {
    const createExpired = (onEviction: OnEviction) => {
      const spy = vi.fn<OnEviction>(onEviction);
      const cache = factories.TimeLruCache(3, spy) as TimeLruCache<number>;
      cache.set("a", 1);
      vi.advanceTimersByTime(TTL + 1);
      return { cache, spy };
    };

    it.each<[string, OnEviction]>([
      ["get", (key, _value, c) => c.get(key)],
      ["has", (key, _value, c) => c.has(key)],
    ])("should be called once when it calls %s", (_name, onEviction) => {
      const { cache, spy } = createExpired(onEviction);

      expect(cache.get("a")).toBeUndefined();
      expect(spy).toHaveBeenCalledOnce();
      expect(cache.size).toBe(0);
    });

    it.each<[string, OnEviction]>([
      ["set", (key, _value, c) => c.set(key, 2)],
      ["getOrSet", (key, _value, c) => c.getOrSet(key, () => 2)],
    ])("should keep the value refreshed with %s", (_name, onEviction) => {
      const { cache, spy } = createExpired(onEviction);

      expect(cache.has("a")).toBe(false);
      expect(cache.get("a")).toBe(2);
      expect(spy).toHaveBeenCalledOnce();
    });

    it("should remove the entry when it throws", () => {
      const { cache } = createExpired(() => {
        throw new Error("callback");
      });

      expect(() => cache.get("a")).toThrow("callback");
      expect(cache.get("a")).toBeUndefined();
      expect(cache.size).toBe(0);
    });
  });
});
