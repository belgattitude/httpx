import { expectTypeOf } from "vitest";

import { LruCache } from "../lru-cache";
import { TimeLruCache, type TimeLruCacheParams } from "../time-lru-cache";
import type { ClockCacheMs, SupportedCacheValues } from "../types";

describe("Types tests", () => {
  describe("LruCache: when typing values", () => {
    type EnforcedValue = { props: boolean };
    const lru = new LruCache<EnforcedValue>({ maxSize: 10 });

    it("should type the results of get and set operations", () => {
      lru.set("typecheck-accepted-key", { props: true });

      expectTypeOf(
        lru.get("typecheck-accepted-key")!
      ).toEqualTypeOf<EnforcedValue>();
    });

    // eslint-disable-next-line @vitest/expect-expect
    it("should error when setting wrong value types", () => {
      // @ts-expect-error - should not allow wrong value types
      lru.set("typecheck-error", true);
    });
  });

  describe("TimeLruCache: when typing values", () => {
    type EnforcedValue = { props: boolean };
    const lru = new TimeLruCache<EnforcedValue>({
      maxSize: 10,
      defaultTTL: 1000,
    });

    it("should type the results of get and set operations", () => {
      lru.set("typecheck-accepted-key", { props: true });

      expectTypeOf(
        lru.get("typecheck-accepted-key")!
      ).toEqualTypeOf<EnforcedValue>();
    });

    // eslint-disable-next-line @vitest/expect-expect
    it("should error when setting wrong value types", () => {
      // @ts-expect-error - should not allow wrong value types
      lru.set("typecheck-error", true);
    });
  });

  describe("SupportedCacheValues", () => {
    it("should allow supported types", () => {
      const _string: SupportedCacheValues = "string";
      const _number: SupportedCacheValues = 1;

      expectTypeOf(_string).toEqualTypeOf<string>();
      expectTypeOf(_number).toEqualTypeOf<number>();
    });

    // eslint-disable-next-line @vitest/expect-expect
    it("should not allow unsupported types", () => {
      // @ts-expect-error - should not allow undefined
      const _undefined: SupportedCacheValues = undefined;
      // @ts-expect-error - should not allow promises
      const _async: SupportedCacheValues = Promise.resolve();
    });
  });

  describe("TimeLruCache: clockCacheMs", () => {
    const params = { maxSize: 10, defaultTTL: 1000 };

    it("should accept false or whole milliseconds from 1 to 10", () => {
      expectTypeOf<TimeLruCacheParams["clockCacheMs"]>().toEqualTypeOf<
        ClockCacheMs | false | undefined
      >();

      expect(
        new TimeLruCache({ ...params, clockCacheMs: 10 }).params.clockCacheMs
      ).toBe(10);
    });

    it("should error with other numbers", () => {
      expect(
        // @ts-expect-error - above the maximum
        () => new TimeLruCache({ ...params, clockCacheMs: 11 })
      ).toThrow("Invalid clockCacheMs");
      expect(
        // @ts-expect-error - 0 isn't accepted, use false
        () => new TimeLruCache({ ...params, clockCacheMs: 0 })
      ).toThrow("Invalid clockCacheMs");
    });
  });
});
