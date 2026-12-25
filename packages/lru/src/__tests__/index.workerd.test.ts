import * as defaultBuild from "../index";
import * as workerdBuild from "../index.workerd";
import type { ITimeLruCache } from "../time-lru-cache.interface";
import type { ClockCacheMs } from "../types";

const params = { maxSize: 2, defaultTTL: 5 };

describe("Cloudflare Workers build (workerd export condition)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    globalThis.__httpx_time_lru_cache_instances = undefined;
  });

  it("should export the same names as the default build", () => {
    expect(Object.keys(workerdBuild).toSorted()).toStrictEqual(
      Object.keys(defaultBuild).toSorted()
    );
  });

  it.each<[string, () => ITimeLruCache]>([
    ["TimeLruCache", () => new workerdBuild.TimeLruCache(params)],
    [
      "TimeLruCache with clockCacheMs",
      () => new workerdBuild.TimeLruCache({ ...params, clockCacheMs: 10 }),
    ],
    [
      "getOrCreateTimeLruCache",
      () => workerdBuild.getOrCreateTimeLruCache("workerd", params),
    ],
  ])("should read the clock on every access: %s", (_name, create) => {
    const lru = create();
    lru.set("key", "value");

    expect(lru).toBeInstanceOf(workerdBuild.TimeLruCache);
    expect(lru.params).toStrictEqual(params);
    expect(lru.get("key")).toBe("value");
    // a timer would be lost at the end of the request
    expect(vi.getTimerCount()).toBe(0);

    // the clock moves, the timers don't run
    const expired = performance.now() + 6;
    vi.spyOn(performance, "now").mockReturnValue(expired);

    expect(lru.get("key")).toBeUndefined();
  });

  it("should reject the same clockCacheMs as the default build", () => {
    for (const invalid of [0, 1.5, 11, Number.NaN, true]) {
      const clockCacheMs = invalid as ClockCacheMs;

      expect(
        () => new workerdBuild.TimeLruCache({ ...params, clockCacheMs })
      ).toThrow("Invalid clockCacheMs");
    }
  });
});
