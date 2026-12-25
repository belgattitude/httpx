import { describe, expect, it, onTestFinished, vi } from "vitest";

import { XMemCache, type XMemCacheLruOptions } from "../x-mem-cache";

// @httpx/lru has a build for Cloudflare Workers that always reads the clock
const isWorkerd = globalThis.navigator?.userAgent === "Cloudflare-Workers";

const createCache = (lru: Partial<XMemCacheLruOptions> = {}) =>
  new XMemCache({ lru: { maxSize: 50, defaultTTL: 50, ...lru } });

describe("XMemCache lru clockCacheMs", () => {
  it.each([
    { clockCacheMs: undefined, cached: false },
    { clockCacheMs: 5, cached: !isWorkerd },
    { clockCacheMs: false, cached: false },
  ] as const)(
    "should serve an entry expired while the event loop is blocked: $cached with $clockCacheMs",
    async ({ clockCacheMs, cached }) => {
      vi.useFakeTimers({ toFake: ["performance", "Date", "setTimeout"] });
      onTestFinished(() => {
        vi.restoreAllMocks();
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

  it("should return clockCacheMs in the config when used", () => {
    expect(createCache().getConfig()).not.toHaveProperty("clockCacheMs");
    expect(createCache({ clockCacheMs: false }).getConfig()).not.toHaveProperty(
      "clockCacheMs"
    );
    expect(createCache({ clockCacheMs: 5 }).getConfig().clockCacheMs).toBe(
      isWorkerd ? undefined : 5
    );
  });
});
