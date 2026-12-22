import { expect, expectTypeOf } from "vitest";

import { createCacheFn } from "./create-cache-fn";
import type { SupportedCacheValues } from "./index";

describe("createCacheFn", () => {
  const asyncFn = (params: { name: string }) =>
    Promise.resolve({
      message: `Hello "${params.name}"`,
    });

  it("should cache", async () => {
    const withCache = createCacheFn({
      lru: {
        maxSize: 100,
        defaultTTL: 10,
      },
      namespace: "test",
    });

    const { data } = await withCache({
      key: ["test-async-fn"],
      fn: () => asyncFn({ name: "World" }),
    });

    expect(data).toStrictEqual({ message: 'Hello "World"' });

    expectTypeOf(data).toEqualTypeOf<{
      message: string;
    }>();
  });

  // Without this export, projects generating declarations can't export the
  // returned function (TS2883)
  it("should have the constraint of its results exported", () => {
    type Params = Parameters<ReturnType<typeof createCacheFn>>[0];

    expectTypeOf<
      Awaited<ReturnType<Params["fn"]>>
    >().toEqualTypeOf<SupportedCacheValues>();
  });
});
