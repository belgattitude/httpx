import * as defaultBuild from "../index";
import * as workerdBuild from "../index.workerd";
import type { ClockCacheMs } from "../types";

const params = { maxSize: 2, defaultTTL: 5 };

describe("Cloudflare Workers build (workerd export condition)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("should export the same names as the default build", () => {
    expect(Object.keys(workerdBuild).toSorted()).toStrictEqual(
      Object.keys(defaultBuild).toSorted()
    );
  });

  it.each([undefined, false, 10] as const)(
    "should read the clock on every expiry check with clockCacheMs: %s",
    (clockCacheMs) => {
      const cache = new workerdBuild.TimeSieveCache({
        ...params,
        clockCacheMs,
      });
      cache.set("key", "value");

      expect(cache.params).toStrictEqual(params);
      expect(cache.get("key")).toBe("value");
      // a timer would be lost at the end of the request
      expect(vi.getTimerCount()).toBe(0);

      // the clock moves, the timers don't run
      const expired = performance.now() + 6;
      vi.spyOn(performance, "now").mockReturnValue(expired);

      expect(cache.get("key")).toBeUndefined();
    }
  );

  it("should reject the same clockCacheMs as the default build", () => {
    for (const invalid of [0, 1.5, 11, Number.NaN, true]) {
      const clockCacheMs = invalid as ClockCacheMs;

      expect(
        () => new workerdBuild.TimeSieveCache({ ...params, clockCacheMs })
      ).toThrow("Invalid clockCacheMs");
    }
  });
});
