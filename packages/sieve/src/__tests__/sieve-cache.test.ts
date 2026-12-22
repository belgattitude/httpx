import { expectTypeOf } from "vitest";

import { SieveCache, type SieveCacheParams } from "../sieve-cache";
import { TimeSieveCache } from "../time-sieve-cache";

const falsyValues = [
  ["false", false],
  ["null", null],
  ["zero", 0],
  ["empty string", ""],
] as const;

const caches = [
  ["SieveCache", (params: SieveCacheParams) => new SieveCache(params)],
  [
    "TimeSieveCache",
    (params: SieveCacheParams) =>
      new TimeSieveCache({ ...params, defaultTTL: 5000 }),
  ],
] as const;

describe.each(caches)("Common operations", (cacheType, createCache) => {
  describe(`${cacheType}.set()`, () => {
    it("should set a value and return true when created", () => {
      const cache = createCache({ maxSize: 1 });

      expect(cache.set("key", "value")).toBe(true);
      expect(cache.get("key")).toBe("value");
      expect(cache.size).toBe(1);
    });

    it("should overwrite a value and return false", () => {
      const cache = createCache({ maxSize: 1 });
      cache.set("key", "value");

      expect(cache.set("key", "newValue")).toBe(false);
      expect(cache.get("key")).toBe("newValue");
      expect(cache.size).toBe(1);
    });

    it.each(falsyValues)("should set a '%s' (falsy) value", (_, falsy) => {
      const cache = createCache({ maxSize: 2 });
      cache.set("key", falsy);

      expect(cache.get("key")).toBe(falsy);
      expect(cache.has("key")).toBe(true);
    });

    it("should support number keys", () => {
      const cache = new SieveCache<string, number>({ maxSize: 2 });
      cache.set(1, "one");

      expect(cache.get(1)).toBe("one");
      expect(cache.get(2)).toBeUndefined();
    });
  });

  describe(`${cacheType} constructor`, () => {
    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
      "should throw on invalid maxSize (%s)",
      (maxSize) => {
        expect(() => createCache({ maxSize })).toThrow("Invalid maxSize");
      }
    );

    it("should expose maxSize in params", () => {
      expect(createCache({ maxSize: 7 }).params.maxSize).toBe(7);
    });
  });

  describe(`${cacheType}.has() / peek()`, () => {
    it("should not alter eviction order by default", () => {
      const cache = createCache({ maxSize: 2 });
      cache.set("a", 1);
      cache.set("b", 2);

      expect(cache.has("a")).toBe(true);
      expect(cache.peek("a")).toBe(1);

      cache.set("c", 3);

      // `a` was neither visited by has nor by peek
      expect(cache.has("a")).toBe(false);
    });

    it("should protect the item with touch option", () => {
      const cache = createCache({ maxSize: 2 });
      cache.set("a", 1);
      cache.set("b", 2);

      expect(cache.has("a", { touch: true })).toBe(true);

      cache.set("c", 3);

      expect([...cache].map(([k]) => k)).toStrictEqual(["a", "c"]);
    });

    it("should protect the item with touchOnHas, unless touch is false", () => {
      const cache = createCache({ maxSize: 2, touchOnHas: true });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.has("a");
      cache.has("b", { touch: false });
      cache.set("c", 3);

      expect([...cache].map(([k]) => k)).toStrictEqual(["a", "c"]);
    });
  });

  describe(`${cacheType}.getOrSet()`, () => {
    it("should compute once, and revalidate on demand", () => {
      const cache = createCache({ maxSize: 2 });
      const fn = vi.fn<() => string>(() => "computed");

      expect(cache.getOrSet("k", fn)).toBe("computed");
      expect(cache.getOrSet("k", fn)).toBe("computed");
      expect(fn).toHaveBeenCalledOnce();
      expect(cache.getOrSet("k", "plain", { forceRevalidate: true })).toBe(
        "plain"
      );
      expect(cache.get("k")).toBe("plain");
    });
  });

  describe(`${cacheType}.delete() / clear()`, () => {
    it("should delete and report existence", () => {
      const cache = createCache({ maxSize: 3 });
      cache.set("a", 1);

      expect(cache.delete("a")).toBe(true);
      expect(cache.delete("a")).toBe(false);
      expect(cache.size).toBe(0);
    });

    it("should not call onEviction on delete or clear", () => {
      const onEviction = vi.fn<(key: string, value: unknown) => void>();
      const cache = createCache({ maxSize: 3, onEviction });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.delete("a");

      expect(cache.clear()).toBe(1);
      expect(cache.size).toBe(0);
      expect(onEviction).not.toHaveBeenCalled();
    });

    it("should be reusable after clear", () => {
      const cache = createCache({ maxSize: 2 });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.get("a");
      cache.clear();
      cache.set("c", 3);
      cache.set("d", 4);
      cache.set("e", 5);

      expect([...cache]).toStrictEqual([
        ["d", 4],
        ["e", 5],
      ]);
    });
  });

  describe(`${cacheType} onEviction re-entering the cache`, () => {
    it("should keep one entry per key when the callback sets the key being inserted", () => {
      const cache = createCache({
        maxSize: 1,
        onEviction: (key) => {
          if (key === "a") {
            cache.set("b", "from-callback");
          }
        },
      });
      cache.set("a", "1");
      cache.set("b", "3");

      expect(cache.size).toBe(1);
      // the callback runs last: its write overwrites the committed entry
      expect([...cache]).toStrictEqual([["b", "from-callback"]]);
      expect(cache.get("b")).toBe("from-callback");
    });

    it("should never exceed maxSize when the callback sets another key", () => {
      const cache = createCache({
        maxSize: 1,
        onEviction: (key) => {
          if (key === "a") {
            cache.set("x", "from-callback");
          }
        },
      });
      cache.set("a", "1");
      cache.set("b", "2");

      expect(cache.size).toBeLessThanOrEqual(1);
      expect([...cache]).toHaveLength(cache.size);
    });

    it("should call the callback after the new entry is committed", () => {
      const seen: boolean[] = [];
      const cache = createCache({
        maxSize: 1,
        onEviction: () => {
          seen.push(cache.has("b"));
        },
      });
      cache.set("a", "1");
      cache.set("b", "2");

      expect(seen).toStrictEqual([true]);
    });
  });

  describe(`${cacheType} iteration while mutating`, () => {
    it("should not yield the entries removed by clear()", () => {
      const cache = createCache({ maxSize: 5 });
      cache.set("a", 1);
      cache.set("b", 2);
      const iterator = cache[Symbol.iterator]();

      expect(iterator.next().value).toStrictEqual(["a", 1]);

      cache.clear();

      expect(iterator.next().done).toBe(true);
    });

    it("should visit every entry when deleting the yielded one", () => {
      const cache = createCache({ maxSize: 5 });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("c", 3);
      const visited: string[] = [];
      for (const [key] of cache) {
        visited.push(key);
        cache.delete(key);
      }

      expect(visited).toStrictEqual(["a", "b", "c"]);
      expect(cache.size).toBe(0);
    });

    it("should iterate oldest first", () => {
      const cache = createCache({ maxSize: 5 });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("c", 3);
      cache.delete("a");
      cache.set("a", 4);

      expect([...cache].map(([key]) => key)).toStrictEqual(["b", "c", "a"]);
    });
  });

  describe(`${cacheType} SIEVE eviction`, () => {
    it("should evict the oldest unvisited item", () => {
      const onEviction = vi.fn<(key: string, value: unknown) => void>();
      const cache = createCache({ maxSize: 3, onEviction });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("c", 3);
      cache.set("d", 4);

      expect(onEviction).toHaveBeenCalledExactlyOnceWith("a", 1);
      expect([...cache].map(([k]) => k)).toStrictEqual(["b", "c", "d"]);
    });

    it("should give a second chance to visited items without reordering them", () => {
      const onEviction = vi.fn<(key: string, value: unknown) => void>();
      const cache = createCache({ maxSize: 3, onEviction });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("c", 3);
      cache.get("a");
      cache.set("d", 4);

      // a survives (bit cleared), b is the victim; a keeps its place (oldest)
      expect(onEviction).toHaveBeenCalledExactlyOnceWith("b", 2);
      expect([...cache].map(([k]) => k)).toStrictEqual(["a", "c", "d"]);
    });

    it("should clear the visited bit so a once-visited item is evicted at the next pass", () => {
      const cache = createCache({ maxSize: 2 });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.get("a");
      cache.set("c", 3); // scan: a visited (bit cleared), b evicted, hand wraps

      expect([...cache].map(([k]) => k)).toStrictEqual(["a", "c"]);

      cache.set("d", 4); // a is now unvisited and is the oldest: evicted

      expect([...cache].map(([k]) => k)).toStrictEqual(["c", "d"]);

      cache.set("e", 5); // hand moved on to c

      expect([...cache].map(([k]) => k)).toStrictEqual(["d", "e"]);
    });

    it("should evict the oldest item when all are visited", () => {
      const cache = createCache({ maxSize: 3 });
      for (const k of ["a", "b", "c"]) {
        cache.set(k, 1);
        cache.get(k);
      }
      cache.set("d", 4);

      expect([...cache].map(([k]) => k)).toStrictEqual(["b", "c", "d"]);
    });

    it("should mark overwritten items as visited", () => {
      const cache = createCache({ maxSize: 2 });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("a", 11);
      cache.set("c", 3);

      expect([...cache]).toStrictEqual([
        ["a", 11],
        ["c", 3],
      ]);
    });

    it("should keep a stale hand safe when deleting the item it points to", () => {
      const cache = createCache({ maxSize: 3 });
      cache.set("a", 1);
      cache.set("b", 2);
      cache.set("c", 3);
      cache.get("a");
      cache.set("d", 4); // evicts b; hand points to c
      cache.delete("c");
      cache.set("e", 5);
      cache.set("f", 6);
      cache.set("g", 7);

      expect(cache.size).toBe(3);

      for (let i = 0; i < 20; i++) {
        cache.set(`x${i}`, i);

        expect(cache.size).toBeLessThanOrEqual(3);
      }
    });

    it("should work with a single slot", () => {
      const cache = createCache({ maxSize: 1 });
      cache.set("a", 1);
      cache.get("a");
      cache.set("b", 2);

      expect([...cache]).toStrictEqual([["b", 2]]);
    });

    it("should resist a scan: a hot item survives a burst of one-hit items", () => {
      const cache = createCache({ maxSize: 10 });
      cache.set("hot", 1);
      for (let i = 0; i < 1000; i++) {
        cache.get("hot");
        cache.set(`scan-${i}`, i);
      }

      expect(cache.has("hot")).toBe(true);
    });
  });
});

describe("Types", () => {
  it("should type values and keys", () => {
    const cache = new SieveCache<{ props: boolean }>({ maxSize: 2 });
    cache.set("k", { props: true });

    expectTypeOf(cache.get("k")).toEqualTypeOf<
      { props: boolean } | undefined
    >();

    // @ts-expect-error - wrong value type
    cache.set("k", true);
    // @ts-expect-error - promises are not supported values
    new SieveCache({ maxSize: 1 }).set("k", Promise.resolve(1));
  });
});
