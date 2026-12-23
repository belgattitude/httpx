import { afterEach, beforeEach, expect, vi } from "vitest";

import type { XMemCacheRetryOptions } from "../retry";
import { XMemCache, type XMemCacheOptions } from "../x-mem-cache";

class UnavailableError extends Error {
  override name = "UnavailableError";
}

const lru = { maxSize: 50, defaultTTL: 60_000 };
const shouldRetry = (error: unknown) => error instanceof UnavailableError;

/**
 * A function failing a number of times before it succeeds.
 */
const createFn = (
  failures: number,
  error: Error = new UnavailableError("503")
) => {
  let calls = 0;
  return vi.fn<(params: { signal?: AbortSignal }) => Promise<string>>(
    async () => {
      await Promise.resolve();
      if (calls++ < failures) {
        throw error;
      }
      return "ok";
    }
  );
};

const createCache = (options: Omit<XMemCacheOptions, "lru"> = {}) =>
  new XMemCache({ lru, ...options });

/**
 * Settle a promise without unhandled rejection while the timers advance.
 */
const settle = async <T>(promise: Promise<T>) => {
  const settled = Promise.allSettled([promise]);
  await vi.runAllTimersAsync();
  const [result] = await settled;
  return result;
};

describe("XMemCache retry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // the maximum delay
    vi.spyOn(Math, "random").mockReturnValue(1);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("attempts", () => {
    it("should not retry by default", async () => {
      const fn = createFn(1);

      await expect(createCache().runAsync({ key: ["/a"], fn })).rejects.toThrow(
        "503"
      );
      expect(fn).toHaveBeenCalledOnce();
    });

    it("should retry with the options of the constructor", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const fn = createFn(2);
      const promise = cache.runAsync({ key: ["/a"], fn });
      await vi.runAllTimersAsync();
      const { data, meta } = await promise;

      expect(data).toBe("ok");
      expect(meta).toMatchObject({ cached: false, retries: 2 });
      expect(fn).toHaveBeenCalledTimes(3);

      const hit = await cache.runAsync({ key: ["/a"], fn });

      expect(hit.meta).toMatchObject({ cached: true, retries: 2 });
      expect(cache.getStats().totals).toMatchObject({ misses: 1, retries: 2 });
    });

    it("should throw the last error after maxAttempts", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const error = new UnavailableError("still down");
      const fn = createFn(Infinity, error);

      await expect(
        settle(cache.runAsync({ key: ["/a"], fn }))
      ).resolves.toStrictEqual({
        status: "rejected",
        reason: error,
      });
      expect(fn).toHaveBeenCalledTimes(4);
      expect(cache.getStats().totals).toMatchObject({ misses: 0, retries: 3 });
      expect(cache.size).toBe(0);
    });

    it("should not retry the errors refused by shouldRetry", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const fn = createFn(1, new Error("not found"));

      await expect(cache.runAsync({ key: ["/a"], fn })).rejects.toThrow(
        "not found"
      );
      expect(fn).toHaveBeenCalledOnce();
    });

    it("should retry a function throwing synchronously", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const fn = vi
        .fn<() => Promise<string>>()
        .mockImplementationOnce(() => {
          throw new UnavailableError("503");
        })
        .mockResolvedValue("ok");

      await expect(
        settle(cache.runAsync({ key: ["/a"], fn }))
      ).resolves.toMatchObject({
        value: { data: "ok" },
      });
    });

    it("should not have retries in the meta without retry", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const { meta } = await cache.runAsync({ key: ["/a"], fn: createFn(0) });

      expect(meta).not.toHaveProperty("retries");
    });

    it("should retry when the cache is disabled", async () => {
      const cache = createCache({ enabled: false, retry: { shouldRetry } });

      await expect(
        settle(cache.runAsync({ key: ["/a"], fn: createFn(1) }))
      ).resolves.toMatchObject({
        value: { meta: { bypassed: true, retries: 1 } },
      });
    });
  });

  describe("options of the call", () => {
    it("should win over the ones of the constructor", async () => {
      const cache = createCache({ retry: { maxAttempts: 2, shouldRetry } });
      const fn = createFn(Infinity);
      await settle(
        cache.runAsync({ key: ["/a"], fn, retry: { maxAttempts: 5 } })
      );

      expect(fn).toHaveBeenCalledTimes(5);
    });

    it("should use the ones of the constructor for undefined values", async () => {
      const cache = createCache({ retry: { maxAttempts: 2, shouldRetry } });
      const fn = createFn(Infinity);
      const retry = { maxAttempts: undefined };
      await settle(cache.runAsync({ key: ["/a"], fn, retry }));

      expect(fn).toHaveBeenCalledTimes(2);
    });

    it.each([
      [true, 2],
      [false, 1],
    ])("should support retry: %s", async (retry, calls) => {
      const cache = createCache({ retry: { maxAttempts: 2, shouldRetry } });
      const fn = createFn(Infinity);
      await settle(cache.runAsync({ key: ["/a"], fn, retry }));

      expect(fn).toHaveBeenCalledTimes(calls);
    });

    it("should enable the retries without the ones of the constructor", async () => {
      const fn = createFn(1);

      await expect(
        settle(
          createCache({ retry: false }).runAsync({
            key: ["/a"],
            fn,
            retry: { shouldRetry },
          })
        )
      ).resolves.toMatchObject({ value: { data: "ok" } });
    });

    it.each([true, { maxAttempts: 2 }])(
      "should reject without shouldRetry: %j",
      async (retry) => {
        const fn = createFn(0);

        await expect(
          createCache().runAsync({ key: ["/a"], fn, retry })
        ).rejects.toThrow(new TypeError("Invalid retry.shouldRetry"));
        expect(fn).not.toHaveBeenCalled();
      }
    );
  });

  describe("invalid options", () => {
    it.each<[string, unknown]>([
      ["maxAttempts", 0],
      ["maxAttempts", 1.5],
      ["maxAttempts", Infinity],
      ["maxAttempts", "3"],
      ["baseDelayMs", -1],
      ["baseDelayMs", Number.NaN],
      ["maxDelayMs", Infinity],
      ["maxDelayMs", 2 ** 31],
      ["shouldRetry", undefined],
      ["shouldRetry", true],
    ])("should throw in the constructor: %s %s", (name, value) => {
      const retry = { shouldRetry, [name]: value } as XMemCacheRetryOptions;

      expect(() => createCache({ retry })).toThrow(
        new TypeError(`Invalid retry.${name}`)
      );
    });
  });

  describe("delays", () => {
    const getDelays = async (retry: Partial<XMemCacheRetryOptions>) => {
      const times: number[] = [];
      const cache = createCache({ retry: { shouldRetry, ...retry } });
      const promise = cache.runAsync({
        key: ["/a"],
        fn: async () => {
          times.push(Date.now());
          throw await Promise.resolve(new UnavailableError("503"));
        },
      });
      await settle(promise);
      return times.slice(1).map((time, i) => time - (times[i] ?? 0));
    };

    it("should double the maximum delay", async () => {
      await expect(getDelays({})).resolves.toStrictEqual([250, 500, 1000]);
    });

    it("should be limited by maxDelayMs", async () => {
      await expect(
        getDelays({ baseDelayMs: 100, maxDelayMs: 300, maxAttempts: 5 })
      ).resolves.toStrictEqual([100, 200, 300, 300]);
    });

    it("should be random", async () => {
      vi.mocked(Math.random).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);

      await expect(getDelays({})).resolves.toStrictEqual([125, 50, 1000]);
    });
  });

  describe("timings", () => {
    it("should only include the last attempt", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      let calls = 0;
      const fn = async () => {
        // oxlint-disable-next-line promise/avoid-new
        await new Promise((resolve) => {
          setTimeout(resolve, calls === 0 ? 4000 : 30);
        });
        if (calls++ === 0) {
          throw new UnavailableError("503");
        }
        return "ok";
      };
      const promise = cache.runAsync({ key: ["/a"], fn });
      await vi.runAllTimersAsync();

      const { meta } = await promise;

      expect(meta.timings.fn).toBe(30);
    });
  });

  describe("deduplication", () => {
    it("should share the attempts and use the options of the first call", async () => {
      const cache = createCache();
      const fn = createFn(1);
      const other = createFn(0);
      const promise = Promise.all([
        cache.runAsync({ key: ["/a"], fn, retry: { shouldRetry } }),
        cache.runAsync({ key: ["/a"], fn: other, retry: false }),
      ]);
      await vi.advanceTimersByTimeAsync(100);
      // during the wait
      const late = cache.runAsync({ key: ["/a"], fn: other });
      await vi.runAllTimersAsync();
      const results = [...(await promise), await late];

      expect(results.map(({ meta }) => meta.deduped ?? false)).toStrictEqual([
        false,
        true,
        true,
      ]);
      expect(results.map(({ meta }) => meta.retries)).toStrictEqual([1, 1, 1]);
      expect(fn).toHaveBeenCalledTimes(2);
      expect(other).not.toHaveBeenCalled();
      expect(cache.getStats().totals.retries).toBe(1);
    });

    it("should continue until all the calls are aborted", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const fn = createFn(Infinity);
      const [a, b] = [new AbortController(), new AbortController()];
      const settled = Promise.allSettled([
        cache.runAsync({ key: ["/a"], fn, signal: a.signal }),
        cache.runAsync({ key: ["/a"], fn, signal: b.signal }),
      ]);
      await vi.advanceTimersByTimeAsync(100);
      a.abort(new Error("a"));
      await vi.advanceTimersByTimeAsync(200);

      expect(fn).toHaveBeenCalledTimes(2);

      b.abort(new Error("b"));
      await vi.runAllTimersAsync();

      await expect(settled).resolves.toMatchObject([
        { reason: new Error("a") },
        { reason: new Error("b") },
      ]);
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe("abort", () => {
    it.each([true, false])(
      "should end the wait at once, dedupe: %s",
      async (dedupe) => {
        const cache = createCache({ dedupe, retry: { shouldRetry } });
        const fn = createFn(Infinity);
        const controller = new AbortController();
        const settled = Promise.allSettled([
          cache.runAsync({ key: ["/a"], fn, signal: controller.signal }),
        ]);
        await vi.advanceTimersByTimeAsync(100);

        expect(vi.getTimerCount()).toBe(1);

        const reason = new Error("aborted");
        controller.abort(reason);
        await vi.advanceTimersByTimeAsync(0);

        await expect(settled).resolves.toStrictEqual([
          { status: "rejected", reason },
        ]);
        expect(vi.getTimerCount()).toBe(0);
        expect(fn).toHaveBeenCalledOnce();
        expect(cache.getStats().totals.retries).toBe(0);
      }
    );

    it("should not call shouldRetry when aborted during an attempt", async () => {
      const spy = vi.fn<(error: unknown) => boolean>(() => true);
      const controller = new AbortController();
      const cache = createCache({ retry: { shouldRetry: spy } });
      const fn = async () => {
        controller.abort();
        throw await Promise.resolve(new UnavailableError("503"));
      };
      const result = await settle(
        cache.runAsync({ key: ["/a"], fn, signal: controller.signal })
      );

      expect(result).toStrictEqual({
        status: "rejected",
        reason: controller.signal.reason as Error,
      });
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe("invalidation", () => {
    it("should not store the result when invalidated during the wait", async () => {
      const cache = createCache({ retry: { shouldRetry } });
      const promise = cache.runAsync({
        key: ["/a"],
        fn: createFn(1),
        tags: ["users"],
      });
      await vi.advanceTimersByTimeAsync(100);
      cache.invalidateTags("users");
      await vi.runAllTimersAsync();

      const { data } = await promise;

      expect(data).toBe("ok");
      expect(cache.size).toBe(0);
    });
  });

  describe("getConfig", () => {
    it("should return the retry options", () => {
      expect(
        createCache({ retry: { maxAttempts: 2, shouldRetry } }).getConfig()
          .retry
      ).toStrictEqual({ maxAttempts: 2, baseDelayMs: 250, maxDelayMs: 5000 });
      expect(createCache().getConfig()).not.toHaveProperty("retry");
    });
  });
});
