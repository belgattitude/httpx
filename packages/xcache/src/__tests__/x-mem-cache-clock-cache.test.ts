import { describe, expect, it, onTestFinished, vi } from "vitest";

import { XMemCache, type XMemCacheLruOptions } from "../x-mem-cache";

const createCache = (lru: Partial<XMemCacheLruOptions> = {}) =>
  new XMemCache({ lru: { maxSize: 50, defaultTTL: 50, ...lru } });

describe("XMemCache lru clockCacheMs", () => {
  it.each([
    { clockCacheMs: undefined, cached: true },
    { clockCacheMs: 5, cached: true },
    { clockCacheMs: false, cached: false },
  ] as const)(
    "should serve an entry expired while the event loop is blocked: $cached with $clockCacheMs",
    async ({ clockCacheMs, cached }) => {
      vi.useFakeTimers({ toFake: ["performance", "Date", "setTimeout"] });
      // defined when the tests run on Cloudflare Workers
      vi.stubGlobal("WebSocketPair", undefined);
      onTestFinished(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        vi.useRealTimers();
      });
      const cache = createCache({ clockCacheMs });
      const key: [string] = ["/a"];
      const params = { key, fn: () => Promise.resolve(1) };
      await cache.runAsync(params);
      // the time is reused from here, unless false
      await cache.runAsync(params);
      // the clock moves, the timers don't run
      const expired = performance.now() + 51;
      vi.spyOn(performance, "now").mockReturnValue(expired);
      const { meta } = await cache.runAsync(params);

      expect(meta.cached).toBe(cached);
    }
  );

  it("should throw on an invalid clockCacheMs", () => {
    expect(() => createCache({ clockCacheMs: 11 as 10 })).toThrow(
      "Invalid clockCacheMs"
    );
  });

  it("should return clockCacheMs in the config, unless false", () => {
    expect(createCache().getConfig().clockCacheMs).toBe(1);
    expect(createCache({ clockCacheMs: 5 }).getConfig().clockCacheMs).toBe(5);
    expect(createCache({ clockCacheMs: false }).getConfig()).not.toHaveProperty(
      "clockCacheMs"
    );
  });
});
