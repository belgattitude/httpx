import { getNow } from "../get-now";
import { TimeSieveCache } from "../time-sieve-cache";
import type { ClockCacheMs } from "../types";

const HUNDRED_MILLIS = 100;
const SIXTY_MILLIS = 60;

/** Move the clock without running the timers, as a blocked event loop */
const block = (ms: number) => {
  const now = performance.now() + ms;
  vi.spyOn(performance, "now").mockReturnValue(now);
};

describe("TimeSieveCache", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Start from a known point in time
    vi.setSystemTime(0);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("clockCacheMs", () => {
    it("should reject invalid values", () => {
      for (const clockCacheMs of [0, -1, 1.5, 11, Number.NaN, true]) {
        expect(
          () =>
            new TimeSieveCache({
              maxSize: 1,
              defaultTTL: 1,
              clockCacheMs: clockCacheMs as ClockCacheMs,
            })
        ).toThrow("Invalid clockCacheMs");
      }
    });

    it("should only accept false or 1 to 10 in the types", () => {
      const params = { maxSize: 1, defaultTTL: 1 };

      expect(
        // @ts-expect-error - above the maximum
        () => new TimeSieveCache({ ...params, clockCacheMs: 11 })
      ).toThrow("Invalid clockCacheMs");
      expect(
        // @ts-expect-error - 0 isn't accepted, use false
        () => new TimeSieveCache({ ...params, clockCacheMs: 0 })
      ).toThrow("Invalid clockCacheMs");
    });

    it("should use an exact clock with false (the default)", () => {
      for (const clockCacheMs of [false, undefined] as const) {
        const cache = new TimeSieveCache({
          maxSize: 2,
          defaultTTL: 5,
          clockCacheMs,
        });

        expect(cache.params).toStrictEqual({ maxSize: 2, defaultTTL: 5 });

        cache.set("a", "v");
        vi.advanceTimersByTime(6);

        expect(cache.get("a")).toBeUndefined();
      }
    });

    it("should be exposed in params only when set", () => {
      const exact = new TimeSieveCache({ maxSize: 1, defaultTTL: 1 });

      expect(exact.params).toStrictEqual({ maxSize: 1, defaultTTL: 1 });

      const cached = new TimeSieveCache({
        maxSize: 1,
        defaultTTL: 1,
        clockCacheMs: 5,
      });

      expect(cached.params.clockCacheMs).toBe(5);
    });

    it("should check the expiry on every call by default", () => {
      const cache = new TimeSieveCache({ maxSize: 2, defaultTTL: 5 });
      cache.set("a", "v");
      vi.advanceTimersByTime(6);

      expect(cache.get("a")).toBeUndefined();
    });

    it("should reuse the clock until the resolution elapsed", () => {
      const cache = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: 5,
        clockCacheMs: 10,
      });
      cache.set("a", "v");
      // the time is cached from here
      cache.get("a");
      // the clock moved but the cached value is still used
      block(6);

      expect(cache.get("a")).toBe("v");

      // the timer fires, the clock is read again
      vi.advanceTimersByTime(10);

      expect(cache.get("a")).toBeUndefined();
    });

    it("should keep the whole ttl after a slow synchronous getOrSet()", () => {
      // defined when the tests run on Cloudflare Workers
      vi.stubGlobal("WebSocketPair", undefined);
      const cache = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: 60,
        clockCacheMs: 1,
      });
      cache.set("other", "v");
      // the time is cached from here
      cache.get("other");
      cache.getOrSet("a", () => {
        // blocks the event loop: the timer can't run
        block(50);
        return "v";
      });

      vi.restoreAllMocks();
      vi.advanceTimersByTime(50);

      expect(cache.expiresIn("a")).toBe(60);

      vi.advanceTimersByTime(60);

      expect(cache.get("a")).toBe("v");

      vi.advanceTimersByTime(1);

      expect(cache.get("a")).toBeUndefined();
    });

    it("should not serve an entry set already expired", () => {
      // defined when the tests run on Cloudflare Workers
      vi.stubGlobal("WebSocketPair", undefined);
      const cache = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: 60,
        clockCacheMs: 1,
      });
      cache.set("other", "v");
      // the time is cached from here
      cache.get("other");
      block(10);
      cache.set("a", "v", -1);

      expect(cache.get("a")).toBeUndefined();
    });
  });

  describe("getNow fallback", () => {
    it.each([
      ["missing", undefined],
      ["null", null],
      ["without now", {}],
      ["non-callable now", { now: 1 }],
    ] as const)(
      "should use Date.now when performance is %s",
      (_name, value) => {
        vi.stubGlobal("performance", value);
        const dateNow = vi.spyOn(Date, "now").mockReturnValue(123);

        expect(getNow()).toBe(123);
        expect(dateNow).toHaveBeenCalledOnce();
      }
    );

    it("should call performance.now with its receiver", () => {
      const performanceClock = {
        value: 123,
        now() {
          expect(this).toBe(performanceClock);

          return this.value;
        },
      };
      vi.stubGlobal("performance", performanceClock);

      expect(getNow()).toBe(123);
    });

    it.each([false, 1] as const)(
      "should expire with the Date.now fallback and clockCacheMs=%s",
      (clockCacheMs) => {
        vi.stubGlobal("performance", undefined);
        const cache = new TimeSieveCache({
          maxSize: 1,
          defaultTTL: 5,
          clockCacheMs,
        });
        cache.set("key", "value");

        expect(cache.get("key")).toBe("value");

        vi.advanceTimersByTime(6);

        expect(cache.get("key")).toBeUndefined();
      }
    );
  });

  describe("system clock adjustments", () => {
    const ONE_HOUR = 3_600_000;

    it.each([ONE_HOUR, -ONE_HOUR])(
      "should not change the ttl when the clock jumps by %i ms",
      (jump) => {
        vi.setSystemTime(2 * ONE_HOUR);
        const cache = new TimeSieveCache({
          maxSize: 2,
          defaultTTL: SIXTY_MILLIS,
        });
        cache.set("key", "value");
        vi.setSystemTime(Date.now() + jump);
        vi.advanceTimersByTime(SIXTY_MILLIS);

        expect(cache.has("key")).toBe(true);
        // on the adjusted clock
        expect(cache.expiresAt("key")).toBe(Date.now());

        vi.advanceTimersByTime(1);

        expect(cache.get("key")).toBeUndefined();
      }
    );

    it("should return whole milliseconds", () => {
      const cache = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: SIXTY_MILLIS,
      });
      const clock = vi.spyOn(performance, "now").mockReturnValue(10.7);
      cache.set("key", "value");
      clock.mockReturnValue(20.4);

      // 9.7 ms elapsed
      expect(cache.expiresAt("key")).toBe(50);
      expect(cache.expiresIn("key")).toBe(50);
    });
  });

  describe("maxTTL", () => {
    it("should cap the defaultTTL and the ttl given to set / getOrSet", () => {
      const lru = new TimeSieveCache({
        maxSize: 10,
        defaultTTL: 4 * HUNDRED_MILLIS,
        maxTTL: HUNDRED_MILLIS,
      });
      lru.set("default", "v");
      lru.set("longer", "v", 10 * HUNDRED_MILLIS);
      // shorter ttls are kept
      lru.set("shorter", "v", SIXTY_MILLIS);
      lru.getOrSet("getOrSet", "v", { ttl: 10 * HUNDRED_MILLIS });

      expect(lru.expiresAt("default")).toBe(HUNDRED_MILLIS);
      expect(lru.expiresAt("longer")).toBe(HUNDRED_MILLIS);
      expect(lru.expiresAt("shorter")).toBe(SIXTY_MILLIS);
      expect(lru.expiresAt("getOrSet")).toBe(HUNDRED_MILLIS);

      // capped when updated too
      lru.set("shorter", "v2", 10 * HUNDRED_MILLIS);

      expect(lru.expiresAt("shorter")).toBe(HUNDRED_MILLIS);

      vi.advanceTimersByTime(HUNDRED_MILLIS + 1);

      expect(lru.has("longer")).toBe(false);
      expect(lru.get("getOrSet")).toBeUndefined();
    });

    it("should be returned in params when set", () => {
      expect(
        new TimeSieveCache({ maxSize: 2, defaultTTL: 1000, maxTTL: 50 }).params
      ).toStrictEqual({ maxSize: 2, defaultTTL: 1000, maxTTL: 50 });
      expect(
        new TimeSieveCache({ maxSize: 2, defaultTTL: 1000, maxTTL: undefined })
          .params
      ).toStrictEqual({ maxSize: 2, defaultTTL: 1000 });
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
      "should throw on invalid maxTTL (%s)",
      (maxTTL) => {
        expect(
          () => new TimeSieveCache({ maxSize: 2, defaultTTL: 1000, maxTTL })
        ).toThrow("Invalid maxTTL");
      }
    );
  });

  describe("invalid TTL overrides", () => {
    it.each([Number.NaN, "1 minute" as unknown as number])(
      "should reject %s before inserting, replacing, or selecting a victim",
      (ttl) => {
        const onEviction = vi.fn<(key: string, value: unknown) => void>();
        const cache = new TimeSieveCache({
          maxSize: 2,
          defaultTTL: 200,
          maxTTL: 100,
          onEviction,
        });

        expect(() => cache.set("first", "invalid", ttl)).toThrow(TypeError);
        expect(cache.size).toBe(0);

        cache.set("first", "original");
        cache.set("second", "original");

        expect(() => cache.set("first", "invalid", ttl)).toThrow(TypeError);
        expect(() => cache.set("third", "invalid", ttl)).toThrow(TypeError);
        expect([...cache]).toStrictEqual([
          ["first", "original"],
          ["second", "original"],
        ]);
        expect(cache.expiresAt("first")).toBe(100);
        expect(onEviction).not.toHaveBeenCalled();

        cache.set("third", "valid");

        expect(onEviction).toHaveBeenCalledExactlyOnceWith("first", "original");
      }
    );

    it("should leave the cache unchanged when rejected by getOrSet", () => {
      const cache = new TimeSieveCache({ maxSize: 2, defaultTTL: 100 });
      cache.set("existing", "original");

      expect(() =>
        cache.getOrSet("missing", "new", { ttl: Number.NaN })
      ).toThrow(TypeError);
      expect(() =>
        cache.getOrSet("existing", "new", {
          ttl: Number.NaN,
          forceRevalidate: true,
        })
      ).toThrow(TypeError);
      expect(cache.has("missing")).toBe(false);
      expect(cache.peek("existing")).toBe("original");

      vi.advanceTimersByTime(101);

      expect(cache.get("existing")).toBeUndefined();
    });

    it("should still accept Infinity", () => {
      const cache = new TimeSieveCache({ maxSize: 2, defaultTTL: 100 });
      cache.set("key", "value", Infinity);
      vi.advanceTimersByTime(1_000_000);

      expect(cache.get("key")).toBe("value");
    });
  });

  describe("expiresAt", () => {
    it("should return the expiry time, also for expired items", () => {
      const fn = vi.fn<(key: string, value: unknown) => void>();
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
        onEviction: fn,
      });
      vi.advanceTimersByTime(1000);
      lru.set("key1", "value1");
      lru.set("key2", "value2", 4 * HUNDRED_MILLIS);

      expect(lru.expiresAt("key1")).toBe(1000 + HUNDRED_MILLIS);
      expect(lru.expiresAt("key2")).toBe(1000 + 4 * HUNDRED_MILLIS);
      expect(lru.expiresAt("unknown")).toBeUndefined();

      // expired: still returned, not evicted
      vi.advanceTimersByTime(HUNDRED_MILLIS + 1);

      expect(lru.peek("key1")).toBeUndefined();
      expect(lru.expiresAt("key1")).toBe(1000 + HUNDRED_MILLIS);
      expect(lru.size).toBe(2);
      expect(fn).not.toHaveBeenCalled();

      // updated when set again
      lru.set("key1", "value1", SIXTY_MILLIS);

      expect(lru.expiresAt("key1")).toBe(Date.now() + SIXTY_MILLIS);

      lru.delete("key1");

      expect(lru.expiresAt("key1")).toBeUndefined();
    });

    it("should not mark the item as visited", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1");
      lru.set("key2", "value2");
      lru.expiresAt("key1");
      lru.set("key3", "value3");

      expect(lru.has("key1")).toBe(false);
    });
  });

  /* oxlint-disable typescript/no-deprecated -- tests the deprecated expiresIn */
  describe("expiresIn", () => {
    it("should return the remaining ttl", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1");
      lru.set("key2", "value2", 4 * HUNDRED_MILLIS);

      expect(lru.expiresIn("key1")).toBe(HUNDRED_MILLIS);
      expect(lru.expiresIn("key2")).toBe(4 * HUNDRED_MILLIS);

      vi.advanceTimersByTime(SIXTY_MILLIS);

      expect(lru.expiresIn("key1")).toBe(HUNDRED_MILLIS - SIXTY_MILLIS);
      expect(lru.expiresIn("unknown")).toBeUndefined();
    });

    it("should return undefined for expired items without evicting them", () => {
      const fn = vi.fn<(key: string, value: unknown) => void>();
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
        onEviction: fn,
      });
      lru.set("key1", "value1");
      vi.advanceTimersByTime(HUNDRED_MILLIS + 1);

      expect(lru.expiresIn("key1")).toBeUndefined();
      expect(lru.size).toBe(1);
      expect(fn).not.toHaveBeenCalled();
    });

    it("should not mark the item as visited", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1");
      lru.set("key2", "value2");
      lru.expiresIn("key1");
      lru.set("key3", "value3");

      expect(lru.has("key1")).toBe(false);
    });

    it("should be updated when the item is set again", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1");
      vi.advanceTimersByTime(SIXTY_MILLIS);
      lru.set("key1", "value1", 2 * HUNDRED_MILLIS);

      expect(lru.expiresIn("key1")).toBe(2 * HUNDRED_MILLIS);
    });
  });
  /* oxlint-enable typescript/no-deprecated */

  describe("eviction", () => {
    it("should evict items based on ttl", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1", HUNDRED_MILLIS);
      lru.set("key2", "value2", 4 * HUNDRED_MILLIS);

      expect(lru.get("key1")).toBe("value1");
      expect(lru.get("key2")).toBe("value2");

      // Advance fake time beyond key1's ttl
      vi.advanceTimersByTime(HUNDRED_MILLIS + SIXTY_MILLIS);

      expect(lru.get("key1")).toBeUndefined();
      expect(lru.get("key2")).toBe("value2");
    });

    it("should keep iterating when has() expires the yielded entry", () => {
      const lru = new TimeSieveCache({
        maxSize: 5,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("a", 1);
      lru.set("b", 2);
      lru.set("c", 3);
      vi.advanceTimersByTime(HUNDRED_MILLIS + 1);
      const visited: string[] = [];
      for (const [key] of lru) {
        visited.push(key);
        // expires and removes the entry being iterated
        lru.has(key);
      }

      expect(visited).toStrictEqual(["a", "b", "c"]);
      expect(lru.size).toBe(0);
    });

    it("should call onEviction when trying to get an expired item", () => {
      const fn = vi.fn<(key: string, value: unknown) => void>();

      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
        onEviction: (key, value) => {
          fn(key, value);
        },
      });
      lru.set("key1", "value1", HUNDRED_MILLIS);
      lru.set("key2", "value2", 4 * HUNDRED_MILLIS);
      // Move time forward so key1 expires but key2 does not
      vi.advanceTimersByTime(HUNDRED_MILLIS + SIXTY_MILLIS);
      lru.get("key1");
      lru.get("key2");

      expect(fn).toHaveBeenCalledExactlyOnceWith("key1", "value1");
    });

    it("should call eviction on has() if item expired", () => {
      const fn = vi.fn<(key: string, value: unknown) => void>();

      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
        onEviction: (key, value) => {
          fn(key, value);
        },
      });
      lru.set("key1", "value1", HUNDRED_MILLIS);
      vi.advanceTimersByTime(HUNDRED_MILLIS + SIXTY_MILLIS);
      lru.has("key1");

      expect(fn).toHaveBeenCalledExactlyOnceWith("key1", "value1");
    });

    it.each(["get", "has"] as const)(
      "should remove expired items accessed with %s()",
      (method) => {
        const fn = vi.fn<(key: string, value: unknown) => void>();
        const lru = new TimeSieveCache({
          maxSize: 2,
          defaultTTL: HUNDRED_MILLIS,
          onEviction: (key, value) => {
            fn(key, value);
          },
        });
        lru.set("key1", "value1", HUNDRED_MILLIS);
        lru.set("key2", "value2", 4 * HUNDRED_MILLIS);
        vi.advanceTimersByTime(HUNDRED_MILLIS + SIXTY_MILLIS);
        lru[method]("key1");

        expect(lru.size).toBe(1);
        expect([...lru]).toStrictEqual([["key2", "value2"]]);
        expect(lru.delete("key1")).toBe(false);

        // evicted once
        lru[method]("key1");

        expect(fn).toHaveBeenCalledExactlyOnceWith("key1", "value1");

        // the key can be set again
        lru.set("key1", "value1bis");

        expect(lru.get("key1")).toBe("value1bis");
        expect(lru.size).toBe(2);
      }
    );
  });

  describe("getOrSet", () => {
    it("should get existing item if not expired", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1", HUNDRED_MILLIS * 5);
      const val = lru.getOrSet("key1", () => "newValue", {
        ttl: HUNDRED_MILLIS,
      });

      expect(val).toBe("value1");
    });

    it("should force a revalidation is requested", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1", HUNDRED_MILLIS * 10);
      const val = lru.getOrSet("key1", () => "newValue", {
        ttl: HUNDRED_MILLIS,
        forceRevalidate: true,
      });

      expect(val).toBe("newValue");
    });

    it("should set a new value item has expired", () => {
      const lru = new TimeSieveCache({
        maxSize: 2,
        defaultTTL: HUNDRED_MILLIS,
      });
      lru.set("key1", "value1", HUNDRED_MILLIS);
      // Advance fake time beyond key1's ttl
      vi.advanceTimersByTime(HUNDRED_MILLIS + SIXTY_MILLIS);
      const val = lru.getOrSet("key1", () => "newValue", {
        ttl: HUNDRED_MILLIS,
      });

      expect(val).toBe("newValue");
    });
  });
});

describe("TimeSieveCache constructor", () => {
  it.each([0, -1, 1.5, Number.NaN])(
    "should throw on invalid ttl (%s)",
    (ttl) => {
      expect(() => new TimeSieveCache({ maxSize: 2, defaultTTL: ttl })).toThrow(
        "Invalid ttl"
      );
    }
  );

  it("should return params", () => {
    expect(
      new TimeSieveCache({ maxSize: 2, defaultTTL: 1000 }).params
    ).toStrictEqual({ maxSize: 2, defaultTTL: 1000 });
  });
});
