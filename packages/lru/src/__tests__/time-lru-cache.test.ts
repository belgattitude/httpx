import { TimeLruCache } from "../time-lru-cache";
import type { ClockCacheMs } from "../types";

const HUNDRED_MILLIS = 100;
const SIXTY_MILLIS = 60;

describe("TimeLruCache", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Start from a known point in time
    vi.setSystemTime(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("clock fallback", () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it.each([
      ["missing", undefined],
      ["null", null],
      ["without now", {}],
      ["with a non-function now", { now: 1 }],
    ])("should fall back to Date.now when performance is %s", (_, clock) => {
      vi.stubGlobal("performance", clock);

      for (const clockCacheMs of [false, 1] as const) {
        const lru = new TimeLruCache({
          maxSize: 1,
          defaultTTL: 5,
          clockCacheMs,
        });
        lru.set("key", "value");

        expect(lru.get("key")).toBe("value");

        vi.advanceTimersByTime(6);

        expect(lru.get("key")).toBeUndefined();
      }
    });

    it("should use performance.now when available", () => {
      const now = vi.spyOn(performance, "now");
      const lru = new TimeLruCache({ maxSize: 1, defaultTTL: 5 });
      lru.set("key", "value");

      expect(lru.get("key")).toBe("value");
      expect(now).toHaveBeenCalledWith();
    });
  });

  describe("maxTTL", () => {
    it("should cap the defaultTTL and the ttl given to set / getOrSet", () => {
      const lru = new TimeLruCache({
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
        new TimeLruCache({ maxSize: 2, defaultTTL: 1000, maxTTL: 50 }).params
      ).toStrictEqual({
        maxSize: 2,
        defaultTTL: 1000,
        maxTTL: 50,
      });
      expect(
        new TimeLruCache({ maxSize: 2, defaultTTL: 1000, maxTTL: undefined })
          .params
      ).toStrictEqual({ maxSize: 2, defaultTTL: 1000 });
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
      "should throw on invalid maxTTL (%s)",
      (maxTTL) => {
        expect(
          () => new TimeLruCache({ maxSize: 2, defaultTTL: 1000, maxTTL })
        ).toThrow("Invalid maxTTL");
      }
    );
  });

  describe("per-entry TTL overrides", () => {
    it.each([Number.NaN, "1 minute" as unknown as number])(
      "should reject invalid ttl (%s) without inserting or replacing entries",
      (ttl) => {
        const lru = new TimeLruCache({
          maxSize: 2,
          defaultTTL: HUNDRED_MILLIS,
          maxTTL: SIXTY_MILLIS,
        });
        lru.set("first", "original");
        lru.set("second", "other");

        expect(() => lru.set("new", "invalid", ttl)).toThrow(TypeError);
        expect(() => lru.set("first", "invalid", ttl)).toThrow(TypeError);
        expect([...lru]).toStrictEqual([
          ["first", "original"],
          ["second", "other"],
        ]);
        expect(lru.expiresAt("first")).toBe(SIXTY_MILLIS);

        expect(() =>
          lru.getOrSet("first", () => "invalid", { ttl, forceRevalidate: true })
        ).toThrow(TypeError);
        expect(() => lru.getOrSet("new", "invalid", { ttl })).toThrow(
          TypeError
        );
        expect(lru.peek("first")).toBe("original");
        expect(lru.expiresAt("first")).toBe(SIXTY_MILLIS);
        expect(lru.size).toBe(2);
      }
    );

    it("should preserve Infinity overrides and apply maxTTL when configured", () => {
      const params = { maxSize: 1, defaultTTL: HUNDRED_MILLIS };
      const capped = new TimeLruCache({ ...params, maxTTL: SIXTY_MILLIS });
      const uncapped = new TimeLruCache(params);
      capped.set("key", "value", Infinity);
      uncapped.set("key", "value", Infinity);

      vi.advanceTimersByTime(SIXTY_MILLIS);

      expect(capped.peek("key")).toBe("value");

      vi.advanceTimersByTime(1);

      expect(capped.peek("key")).toBeUndefined();
      expect(uncapped.get("key")).toBe("value");
      expect(uncapped.expiresAt("key")).toBe(Infinity);
    });

    it("should treat an invalid deadline as expired", () => {
      const lru = new TimeLruCache({ maxSize: 2, defaultTTL: HUNDRED_MILLIS });
      const clock = vi.spyOn(performance, "now").mockReturnValue(Number.NaN);
      try {
        lru.set("has", "value");
        lru.set("get", "value");
      } finally {
        clock.mockRestore();
      }

      expect(lru.peek("has")).toBeUndefined();
      expect(lru.size).toBe(2);
      expect(lru.has("has")).toBe(false);
      expect(lru.get("get")).toBeUndefined();
      expect(lru.size).toBe(0);
    });
  });

  describe("clockCacheMs", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    /** Move the clock without running the timers, as a blocked event loop */
    const block = (ms: number) => {
      const now = performance.now() + ms;
      vi.spyOn(performance, "now").mockReturnValue(now);
    };

    it.each([0, -1, 1.5, 11, Number.NaN, true])(
      "should throw on invalid clockCacheMs (%s)",
      (invalid) => {
        const clockCacheMs = invalid as ClockCacheMs;

        expect(
          () => new TimeLruCache({ maxSize: 1, defaultTTL: 1, clockCacheMs })
        ).toThrow("Invalid clockCacheMs");
      }
    );

    it("should be false by default, and returned in params when set", () => {
      const params = { maxSize: 1, defaultTTL: 1 };

      expect(new TimeLruCache(params).params).toStrictEqual(params);
      expect(
        new TimeLruCache({ ...params, clockCacheMs: false }).params
      ).toStrictEqual(params);
      expect(
        new TimeLruCache({ ...params, clockCacheMs: 10 }).params.clockCacheMs
      ).toBe(10);
    });

    it.each([
      { method: "get", cached: "value", expired: undefined },
      { method: "has", cached: true, expired: false },
      { method: "peek", cached: "value", expired: undefined },
    ] as const)(
      "should reuse the time in $method() until the timer runs",
      ({ method, cached, expired }) => {
        const lru = new TimeLruCache({
          maxSize: 2,
          defaultTTL: 5,
          clockCacheMs: 1,
        });
        lru.set("key", "value");
        const clock = vi.spyOn(performance, "now");
        lru[method]("key");
        lru[method]("key");

        expect(clock).toHaveBeenCalledOnce();
        expect(vi.getTimerCount()).toBe(1);

        clock.mockRestore();
        block(6);

        // expired, but the event loop is blocked
        expect(lru[method]("key")).toBe(cached);

        vi.advanceTimersByTime(1);

        expect(lru[method]("key")).toBe(expired);
      }
    );

    it("should read the clock on every access by default", () => {
      const lru = new TimeLruCache({ maxSize: 2, defaultTTL: 5 });
      lru.set("key", "value");

      expect(lru.get("key")).toBe("value");
      expect(vi.getTimerCount()).toBe(0);

      block(6);

      expect(lru.get("key")).toBeUndefined();
    });

    it("should keep the whole ttl after a slow synchronous getOrSet()", () => {
      const lru = new TimeLruCache({
        maxSize: 2,
        defaultTTL: SIXTY_MILLIS,
        clockCacheMs: 1,
      });
      lru.set("other", "value");
      // the time is cached from here
      lru.get("other");
      const start = performance.now();
      lru.getOrSet("key", () => {
        block(50);
        return "value";
      });
      vi.restoreAllMocks();
      vi.advanceTimersByTime(50);

      expect(performance.now()).toBe(start + 50);
      expect(lru.expiresAt("key")).toBe(Date.now() + SIXTY_MILLIS);

      vi.advanceTimersByTime(SIXTY_MILLIS);

      expect(lru.has("key")).toBe(true);

      vi.advanceTimersByTime(1);

      expect(lru.has("key")).toBe(false);
    });

    it("should not serve an entry set already expired", () => {
      const lru = new TimeLruCache({
        maxSize: 2,
        defaultTTL: SIXTY_MILLIS,
        clockCacheMs: 1,
      });
      lru.set("other", "value");
      // the time is cached from here
      lru.get("other");
      block(10);
      lru.set("key", "value", -1);

      expect(lru.get("key")).toBeUndefined();
    });
  });

  describe("system clock adjustments", () => {
    const ONE_HOUR = 3_600_000;

    it.each([HUNDRED_MILLIS, ONE_HOUR])(
      "should not expire entries early when the clock jumps forward (%i ms)",
      (jump) => {
        const lru = new TimeLruCache({ maxSize: 2, defaultTTL: SIXTY_MILLIS });
        lru.set("key", "value");
        vi.setSystemTime(Date.now() + jump);

        expect(lru.has("key")).toBe(true);
        expect(lru.get("key")).toBe("value");
        expect(lru.peek("key")).toBe("value");

        vi.advanceTimersByTime(SIXTY_MILLIS + 1);

        expect(lru.get("key")).toBeUndefined();
      }
    );

    it("should not keep entries longer when the clock jumps backward", () => {
      vi.setSystemTime(ONE_HOUR);
      const lru = new TimeLruCache({ maxSize: 2, defaultTTL: SIXTY_MILLIS });
      lru.set("key", "value");
      vi.setSystemTime(0);
      vi.advanceTimersByTime(SIXTY_MILLIS + 1);

      expect(lru.peek("key")).toBeUndefined();
      expect(lru.get("key")).toBeUndefined();
    });

    it("should return expiresAt on the adjusted clock, as an integer", () => {
      const lru = new TimeLruCache({ maxSize: 2, defaultTTL: SIXTY_MILLIS });
      const clock = vi.spyOn(performance, "now").mockReturnValue(10.7);
      try {
        lru.set("key", "value");
        clock.mockReturnValue(20.4);
        vi.setSystemTime(ONE_HOUR);

        // 9.7 ms elapsed
        expect(lru.expiresAt("key")).toBe(ONE_HOUR + 50);
      } finally {
        clock.mockRestore();
      }
    });
  });

  describe("expiresAt", () => {
    it("should return the expiry time, also for expired items", () => {
      const fn = vi.fn<(key: string, value: unknown) => void>();
      const lru = new TimeLruCache({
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

    it("should not mark the item as recently used", () => {
      const lru = new TimeLruCache({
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

  describe("eviction", () => {
    it("should evict items based on ttl", () => {
      const lru = new TimeLruCache({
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

    it("should call onEviction when trying to get an expired item", () => {
      const fn = vi.fn<(key: string, value: unknown) => void>();

      const lru = new TimeLruCache({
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

      const lru = new TimeLruCache({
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
        const lru = new TimeLruCache({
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
      const lru = new TimeLruCache({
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
      const lru = new TimeLruCache({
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
      const lru = new TimeLruCache({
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
