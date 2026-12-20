/* oxlint-disable promise/prefer-await-to-callbacks, unicorn/no-useless-spread, prefer-const, arrow-body-style, typescript/parameter-properties -- adversarial test code: callbacks re-enter the cache under test, and copies guard against live iteration */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LruCache } from "../lru-cache";
import { TimeLruCache } from "../time-lru-cache";
import { ReferenceTimeLruCache } from "./reference/time-lru-cache.reference";

const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
};

type AnyCache = {
  size: number;
  get: (k: string) => number | undefined;
  set: (k: string, v: number, ttl?: number) => boolean;
  has: (k: string, o?: { touch?: boolean }) => boolean;
  peek: (k: string) => number | undefined;
  delete: (k: string) => boolean;
  clear: () => number;
  getOrSet: (k: string, v: unknown, o?: Record<string, unknown>) => unknown;
  [Symbol.iterator]: () => IterableIterator<[string, number]>;
};

/** Naive array based model: items[0] is the least recently used */
class Model {
  items: { key: string; value: number; expiry: number }[] = [];
  evicted: string[] = [];
  constructor(
    readonly max: number,
    readonly touchOnHas: boolean,
    readonly ttl: number,
    readonly timed: boolean
  ) {}
  #find(k: string) {
    return this.items.find((i) => i.key === k);
  }
  #remove(i: { key: string }) {
    this.items.splice(this.items.indexOf(i as never), 1);
  }
  #touch(i: (typeof this.items)[number]) {
    this.#remove(i);
    this.items.push(i);
  }
  #expired(i: { expiry: number }) {
    return this.timed && i.expiry < Date.now();
  }
  get size() {
    return this.items.length;
  }
  get(k: string) {
    const i = this.#find(k);
    if (!i) {
      return undefined;
    }
    if (this.#expired(i)) {
      this.evicted.push(k);
      this.#remove(i);
      return undefined;
    }
    this.#touch(i);
    return i.value;
  }
  set(k: string, value: number, ttl?: number) {
    const expiry = Date.now() + (ttl ?? this.ttl);
    const i = this.#find(k);
    if (i) {
      i.value = value;
      i.expiry = expiry;
      this.#touch(i);
      return false;
    }
    this.items.push({ key: k, value, expiry });
    if (this.items.length > this.max) {
      this.evicted.push(this.items[0]!.key);
      this.items.shift();
    }
    return true;
  }
  has(k: string, o?: { touch?: boolean }) {
    const i = this.#find(k);
    if (!i) {
      return false;
    }
    if (this.#expired(i)) {
      this.evicted.push(k);
      this.#remove(i);
      return false;
    }
    if (o?.touch ?? this.touchOnHas) {
      this.#touch(i);
    }
    return true;
  }
  peek(k: string) {
    const i = this.#find(k);
    return !i || this.#expired(i) ? undefined : i.value;
  }
  delete(k: string) {
    const i = this.#find(k);
    if (!i) {
      return false;
    }
    this.#remove(i);
    return true;
  }
  clear() {
    const n = this.items.length;
    this.items = [];
    return n;
  }
  getOrSet(k: string, v: unknown, o?: Record<string, unknown>) {
    const val = this.get(k);
    if (val === undefined || o?.forceRevalidate === true) {
      const value = typeof v === "function" ? (v as () => number)() : v;
      this.set(k, value as number, o?.ttl as number | undefined);
      return value;
    }
    return val;
  }
  entries() {
    return this.items.map((i) => [i.key, i.value]);
  }
}

const factories = {
  LruCache: (c: {
    maxSize: number;
    touchOnHas: boolean;
    onEviction: (k: string) => void;
  }) => new LruCache<number>(c) as unknown as AnyCache,
  TimeLruCache: (c: {
    maxSize: number;
    touchOnHas: boolean;
    onEviction: (k: string) => void;
  }) =>
    new TimeLruCache<number>({ ...c, defaultTTL: 50 }) as unknown as AnyCache,
  "Reference TimeLruCache": (c: {
    maxSize: number;
    touchOnHas: boolean;
    onEviction: (k: string) => void;
  }) =>
    new ReferenceTimeLruCache<number>({
      ...c,
      defaultTTL: 50,
    }) as unknown as AnyCache,
} as const;

describe("fuzz against a naive LRU model", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe.each(Object.entries(factories))("%s", (name, create) => {
    const timed = name !== "LruCache";

    it("matches the model for every maxSize from 1 to 40 (8 seeds each)", () => {
      for (let maxSize = 1; maxSize <= 40; maxSize++) {
        for (let seed = 1; seed <= 8; seed++) {
          const rnd = createRandom(maxSize * 1000 + seed);
          const touchOnHas = rnd() < 0.5;
          const evicted: string[] = [];
          const cache = create({
            maxSize,
            touchOnHas,
            onEviction: (k) => {
              evicted.push(k);
            },
          });
          const model = new Model(maxSize, touchOnHas, 50, timed);
          const keySpace = Math.max(2, Math.floor(maxSize * (0.5 + rnd() * 3)));
          for (let i = 0; i < 250; i++) {
            if (timed && rnd() < 0.15) {
              vi.advanceTimersByTime(Math.floor(rnd() * 30));
            }
            const k = `k${Math.floor(rnd() ** 1.5 * keySpace)}`;
            const r = rnd();
            const ttl =
              timed && rnd() < 0.3 ? 1 + Math.floor(rnd() * 60) : undefined;
            const touch = rnd() < 0.5 ? undefined : { touch: rnd() < 0.5 };
            let actual: unknown;
            let expected: unknown;
            if (r < 0.25) {
              [actual, expected] = [cache.get(k), model.get(k)];
            } else if (r < 0.5) {
              [actual, expected] = [cache.set(k, i, ttl), model.set(k, i, ttl)];
            } else if (r < 0.58) {
              [actual, expected] = [cache.has(k, touch), model.has(k, touch)];
            } else if (r < 0.64) {
              [actual, expected] = [cache.peek(k), model.peek(k)];
            } else if (r < 0.74) {
              [actual, expected] = [cache.delete(k), model.delete(k)];
            } else if (r < 0.77) {
              [actual, expected] = [cache.clear(), model.clear()];
            } else if (r < 0.9) {
              const force = rnd() < 0.3;
              const opts = { forceRevalidate: force, ...(ttl ? { ttl } : {}) };
              [actual, expected] = [
                cache.getOrSet(k, () => i, opts),
                model.getOrSet(k, () => i, opts),
              ];
            } else {
              [actual, expected] = [[...cache], model.entries()];
            }
            expect(
              actual,
              `${name} maxSize=${maxSize} seed=${seed} op#${i} r=${r}`
            ).toStrictEqual(expected);
            expect(cache.size).toBe(model.size);
          }
          expect(evicted).toStrictEqual(model.evicted);
          expect([...cache]).toStrictEqual(model.entries());
        }
      }
    }, 30_000);
  });
});

describe("re-entrant callbacks and factories", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const consistent = (c: AnyCache, maxSize: number) => {
    const entries = [...c];
    const keys = entries.map(([k]) => k);
    expect(new Set(keys).size).toBe(keys.length); // no duplicates
    expect(entries).toHaveLength(c.size);
    for (const [k, v] of entries) {
      expect(c.peek(k)).toBe(v);
    }
    expect(c.size).toBeLessThanOrEqual(maxSize);
  };

  const scenarios: Record<
    string,
    (
      make: (cb: (k: string, c: AnyCache) => void, max: number) => AnyCache
    ) => void
  > = {
    "onEviction sets another key": (make) => {
      let c: AnyCache;
      let depth = 0;
      c = make((k) => {
        if (depth++ < 5) {
          c.set(`from-cb-${k}`, 1);
        }
      }, 3);
      for (let i = 0; i < 50; i++) {
        c.set(`k${i}`, i);
        consistent(c, 3);
      }
    },
    "onEviction deletes the evicted key": (make) => {
      let c: AnyCache;
      c = make((k) => {
        c.delete(k);
      }, 3);
      for (let i = 0; i < 50; i++) {
        c.set(`k${i}`, i);
        consistent(c, 3);
      }
    },
    "onEviction deletes other keys": (make) => {
      let c: AnyCache;
      c = make(() => {
        for (const [k] of [...c]) {
          c.delete(k);
          break;
        }
      }, 4);
      for (let i = 0; i < 50; i++) {
        c.set(`k${i}`, i);
        consistent(c, 4);
      }
    },
    "onEviction clears the cache": (make) => {
      let c: AnyCache;
      let clears = 0;
      c = make(() => {
        if (clears++ < 3) {
          c.clear();
        }
      }, 3);
      for (let i = 0; i < 50; i++) {
        c.set(`k${i}`, i);
        consistent(c, 3);
      }
    },
    "onEviction reads (get/has) other keys": (make) => {
      let c: AnyCache;
      c = make(() => {
        for (const [k] of [...c]) {
          c.get(k);
          c.has(k, { touch: true });
        }
      }, 3);
      for (let i = 0; i < 50; i++) {
        c.set(`k${i}`, i);
        consistent(c, 3);
      }
    },
    "getOrSet factory mutates the cache": (make) => {
      const c = make(() => {}, 3);
      for (let i = 0; i < 50; i++) {
        c.getOrSet(`k${i}`, () => {
          c.set(`inner${i}`, 1);
          c.delete(`k${i - 1}`);
          return i;
        });
        consistent(c, 3);
      }
    },
    "getOrSet factory throws": (make) => {
      const c = make(() => {}, 3);
      c.set("a", 1);
      expect(() =>
        c.getOrSet("b", () => {
          throw new Error("boom");
        })
      ).toThrow("boom");
      expect(c.has("b")).toBe(false);
      consistent(c, 3);
    },
  };

  const timeFactories = {
    LruCache: (cb: (k: string, c: AnyCache) => void, max: number) => {
      const holder: { c?: AnyCache } = {};
      holder.c = new LruCache<number>({
        maxSize: max,
        onEviction: (k) => cb(k, holder.c!),
      }) as unknown as AnyCache;
      return holder.c;
    },
    TimeLruCache: (cb: (k: string, c: AnyCache) => void, max: number) => {
      const holder: { c?: AnyCache } = {};
      holder.c = new TimeLruCache<number>({
        maxSize: max,
        defaultTTL: 100,
        onEviction: (k) => cb(k, holder.c!),
      }) as unknown as AnyCache;
      return holder.c;
    },
    "Reference TimeLruCache": (
      cb: (k: string, c: AnyCache) => void,
      max: number
    ) => {
      const holder: { c?: AnyCache } = {};
      holder.c = new ReferenceTimeLruCache<number>({
        maxSize: max,
        defaultTTL: 100,
        onEviction: (k) => cb(k, holder.c!),
      }) as unknown as AnyCache;
      return holder.c;
    },
  };

  describe.each(Object.entries(timeFactories))("%s", (_, factory) => {
    it.each(Object.entries(scenarios))("%s", (_name, scenario) => {
      expect.hasAssertions();
      scenario((cb, max) => factory((k, c) => cb(k, c), max));
    });
  });
});

describe("iterating while mutating, compared with the reference", () => {
  it("behaves like the reference under random mutations (400 seeds)", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rnd = createRandom(seed);
      const maxSize = 2 + Math.floor(rnd() * 12);
      const plan = Array.from({ length: 30 }, () => ({
        op: Math.floor(rnd() * 6),
        k: `k${Math.floor(rnd() * maxSize * 1.5)}`,
      }));
      const run = (c: AnyCache) => {
        for (let i = 0; i < maxSize; i++) {
          c.set(`k${i}`, i);
        }
        const seen: string[] = [];
        let step = 0;
        for (const [k] of c) {
          seen.push(k);
          if (seen.length > 200) {
            seen.push("RUNAWAY");
            break;
          }
          const { op, k: target } = plan[step++ % plan.length]!;
          if (op === 0) {
            c.delete(target);
          } else if (op === 1) {
            c.set(target, step);
          } else if (op === 2) {
            c.delete(k);
            c.delete(target);
          } else if (op === 3) {
            c.delete(k);
            c.delete(target);
            c.set(`new${step}`, step);
          } else if (op === 4 && step % 7 === 0) {
            c.clear();
          } else if (op === 5) {
            c.get(target);
          }
        }
        return seen;
      };
      const params = { maxSize, defaultTTL: 100_000 };
      const actual = run(
        new TimeLruCache<number>(params) as unknown as AnyCache
      );
      const expected = run(
        new ReferenceTimeLruCache<number>(params) as unknown as AnyCache
      );
      expect(actual, `seed ${seed} runaway`).not.toContain("RUNAWAY");
      expect(expected, `seed ${seed} runaway`).not.toContain("RUNAWAY");
      // the index based version may also yield entries added while iterating, never fewer
      expect(
        expected.filter((k) => !actual.includes(k)),
        `seed ${seed} maxSize ${maxSize}`
      ).toStrictEqual([]);
      expect(
        actual.filter((k) => expected.includes(k)),
        `seed ${seed} order`
      ).toStrictEqual(expected);
    }
  }, 30_000);
});

describe("slot reuse and re-entrant eviction", () => {
  it("iterating: deleting the yielded entry then setting it again keeps the successors", () => {
    const c = new TimeLruCache<number>({ maxSize: 10, defaultTTL: 1000 });
    for (const k of "abc") {
      c.set(k, 1);
    }
    const seen: string[] = [];
    for (const [k] of c) {
      seen.push(k);
      if (k === "a" && seen.length === 1) {
        c.delete("a");
        c.set("a", 2);
      }
    }
    expect(seen).toStrictEqual(["a", "b", "c", "a"]);
  });

  it("onEviction touching the victim does not corrupt the recency list", () => {
    const evicted: string[] = [];
    const c: TimeLruCache<number> = new TimeLruCache<number>({
      maxSize: 2,
      defaultTTL: 100_000,
      onEviction: (k) => {
        evicted.push(k);
        if (k === "a") {
          c.get("a");
        }
      },
    });
    for (const k of "abcd") {
      c.set(k, 1);
    }
    expect([...c].map(([k]) => k)).toStrictEqual(["c", "d"]);
    expect(c.size).toBe(2);
    expect(c.has("a")).toBe(false);
  });

  it("a throwing clock does not leak slots", () => {
    let fail = false;
    const c = new TimeLruCache<number>({
      maxSize: 2,
      defaultTTL: 1000,
      clock: () => {
        if (fail) {
          throw new Error("clock");
        }
        return 1;
      },
    });
    fail = true;
    for (let i = 0; i < 100; i++) {
      expect(() => c.set(`k${i}`, i)).toThrow("clock");
    }
    fail = false;
    c.set("a", 1);
    c.set("b", 2);
    c.set("c", 3);
    expect([...c].map(([k]) => k)).toStrictEqual(["b", "c"]);
  });
});

describe("known limitation", () => {
  it.fails("iterating: deleting the yielded entry and its successor, then calling set(), skips entries", () => {
    // The successor's slot is reused by the new entry while the iterator is saved on it:
    // the linked node version yields a,c,d,z, the index based one yields a,z.
    const c = new TimeLruCache<number>({ maxSize: 10, defaultTTL: 1000 });
    for (const k of "abcd") {
      c.set(k, 1);
    }
    const seen: string[] = [];
    for (const [k] of c) {
      seen.push(k);
      if (k === "a") {
        c.delete("a");
        c.delete("b");
        c.set("z", 1);
      }
    }
    expect(seen).toStrictEqual(["a", "c", "d", "z"]);
  });
});

describe("odd inputs", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const oddKeys: [string, unknown][] = [
    ["empty string", ""],
    ["numeric string vs number", "1"],
    ["NaN", Number.NaN],
    ["negative zero", -0],
    ["zero", 0],
    ["undefined", undefined],
    ["null", null],
    ["very long string", "x".repeat(100_000)],
  ];

  describe.each([
    [
      "LruCache",
      (n: number) => new LruCache<number, never>({ maxSize: n }) as never,
    ],
    [
      "TimeLruCache",
      (n: number) =>
        new TimeLruCache<number, never>({
          maxSize: n,
          defaultTTL: 1000,
        }) as never,
    ],
    [
      "Reference",
      (n: number) =>
        new ReferenceTimeLruCache<number, never>({
          maxSize: n,
          defaultTTL: 1000,
        }) as never,
    ],
  ])("%s", (_, create) => {
    it.each(oddKeys)(
      "round-trips the key: %s (also when iterating and evicting)",
      (_label, key) => {
        const c = create(2) as {
          set: (k: unknown, v: number) => void;
          get: (k: unknown) => number | undefined;
          has: (k: unknown) => boolean;
          delete: (k: unknown) => boolean;
          size: number;
          [Symbol.iterator]: () => IterableIterator<[unknown, number]>;
        };
        c.set(key, 1);
        c.set("other", 2);
        expect(c.has(key)).toBe(true);
        expect(c.get(key)).toBe(1);
        expect([...c].map(([k]) => k)).toStrictEqual(["other", key]);
        c.set("third", 3); // evicts the least recently used
        expect(c.size).toBe(2);
        expect(c.delete("third")).toBe(true);
      }
    );

    it("stores undefined values without corrupting the cache", () => {
      const c = create(2) as {
        set: (k: string, v: unknown) => void;
        get: (k: string) => unknown;
        has: (k: string) => boolean;
        size: number;
        [Symbol.iterator]: () => IterableIterator<[string, unknown]>;
      };
      c.set("a", undefined);
      c.set("b", 1);
      expect(c.has("a")).toBe(true);
      expect(c.get("a")).toBeUndefined();
      expect([...c]).toStrictEqual([
        ["b", 1],
        ["a", undefined],
      ]);
    });
  });

  it.each([
    [0],
    [-1],
    [Number.NaN],
    [Number.POSITIVE_INFINITY],
    [1e308],
    [0.5],
  ])("set with ttl %s behaves like the reference", (ttl) => {
    type TtlCache = {
      set: (k: string, v: number, ttl?: number) => boolean;
      get: (k: string) => number | undefined;
      expiresAt: (k: string) => number | undefined;
    };
    const observe = (c: TtlCache) => {
      vi.setSystemTime(1_000_000);
      c.set("k", 1, ttl);
      const first = c.get("k");
      vi.advanceTimersByTime(1000);
      return { first, later: c.get("k"), expiresAt: c.expiresAt("k") };
    };
    const params = { maxSize: 3, defaultTTL: 100 };
    expect(observe(new TimeLruCache<number>(params))).toStrictEqual(
      observe(new ReferenceTimeLruCache<number>(params))
    );
  });
});

describe("boundaries", () => {
  it.each([[1], [15], [16], [17], [31], [32], [33], [255], [256], [257]])(
    "TimeLruCache grows and evicts exactly at maxSize %i",
    (maxSize) => {
      const c = new TimeLruCache<number>({ maxSize, defaultTTL: 100_000 });
      for (let i = 0; i < maxSize * 3 + 5; i++) {
        c.set(`k${i}`, i);
        expect(c.size).toBe(Math.min(i + 1, maxSize));
      }
      const keys = [...c].map(([k]) => k);
      expect(keys).toStrictEqual(
        Array.from({ length: maxSize }, (_, j) => `k${maxSize * 2 + 5 + j}`)
      );
      // delete everything then refill (free list)
      for (const k of keys) {
        expect(c.delete(k)).toBe(true);
      }
      expect(c.size).toBe(0);
      for (let i = 0; i < maxSize; i++) {
        c.set(`n${i}`, i);
      }
      expect([...c].map(([k]) => k)).toStrictEqual(
        Array.from({ length: maxSize }, (_, j) => `n${j}`)
      );
    }
  );

  it("accepts the largest maxSize without allocating it", () => {
    const c = new TimeLruCache<number>({
      maxSize: 2_147_483_646,
      defaultTTL: 1000,
    });
    c.set("a", 1);
    expect(c.get("a")).toBe(1);
  });

  it.each([[2_147_483_647], [Number.MAX_SAFE_INTEGER]])(
    "TimeLruCache rejects maxSize %s (slots are int32 indexes)",
    (maxSize) => {
      expect(() => new TimeLruCache({ maxSize, defaultTTL: 100 })).toThrow(
        "Invalid maxSize"
      );
    }
  );

  it.each([[1.5], [0], [-1], [Number.NaN], ["10"], [null], [undefined]])(
    "both caches reject maxSize %s",
    (maxSize) => {
      expect(
        () => new TimeLruCache({ maxSize: maxSize as number, defaultTTL: 100 })
      ).toThrow("Invalid maxSize");
      expect(() => new LruCache({ maxSize: maxSize as number })).toThrow(
        "Invalid maxSize"
      );
    }
  );

  it("survives a clock that goes backwards, jumps and returns NaN", () => {
    let now = 1000;
    const c = new TimeLruCache<number>({
      maxSize: 3,
      defaultTTL: 100,
      clock: () => now,
    });
    c.set("a", 1);
    now = 500; // backwards
    expect(c.get("a")).toBe(1);
    now = Number.NaN; // NaN comparisons are false: never expired, never throws
    expect(c.get("a")).toBe(1);
    now = 1e15;
    expect(c.get("a")).toBeUndefined();
    expect(c.size).toBe(0);
  });

  it("handles many clear/refill cycles", () => {
    const c = new TimeLruCache<number>({ maxSize: 5, defaultTTL: 100_000 });
    for (let round = 0; round < 1000; round++) {
      for (let i = 0; i < 8; i++) {
        c.set(`r${round}-${i}`, i);
      }
      if (round % 3 === 0) {
        c.clear();
      }
      expect(c.size).toBeLessThanOrEqual(5);
    }
    expect([...c]).toHaveLength(c.size);
  });
});
