import { Hono } from "hono";
import { expect, expectTypeOf } from "vitest";

import { defineCacheTags, type InferCacheTag } from "../cache-tags";
import { XMemCache } from "../x-mem-cache";
import { createHonoXCache, type HonoXCache } from "./index";

const tags = defineCacheTags({ products: true, product: (id: number) => id });

type AppTag = InferCacheTag<typeof tags>;

const lru = { maxSize: 50, defaultTTL: 60_000 };

describe("createHonoXCache with typed tags", () => {
  it.each([
    ["an existing instance", () => new XMemCache<AppTag>({ lru })],
    ["a dedicated instance", () => undefined],
  ])("should tag and invalidate the responses with %s", async (_, create) => {
    const cache = create();
    const xcache =
      cache === undefined
        ? createHonoXCache<AppTag>({ lru, debugHeaders: true })
        : createHonoXCache({ cache, debugHeaders: true });

    expectTypeOf(xcache).toEqualTypeOf<HonoXCache<AppTag>>();

    const app = new Hono();
    app.get("/product", (c) =>
      xcache.json(c, {
        key: ["/product"],
        fn: () => Promise.resolve({ id: 1 }),
        tags: (product) => [tags.products, tags.product(product.id)],
      })
    );
    const getStatus = async () => {
      const res = await app.request("/product");
      return res.headers.get("X-XCache");
    };

    await expect(getStatus()).resolves.toBe("MISS");
    await expect(getStatus()).resolves.toBe("HIT");
    expect(xcache.getEntryInfo({ key: ["/product"] })?.tags).toStrictEqual([
      "products",
      "product:1",
    ]);
    expect(xcache.cache.invalidateTags(tags.product(1))).toBe(1);
    await expect(getStatus()).resolves.toBe("MISS");
  });

  it("should reject unknown tags", async () => {
    const xcache = createHonoXCache<AppTag>({ lru });
    const app = new Hono();
    app.get("/", (c) =>
      xcache.json(c, {
        key: ["/"],
        fn: () => Promise.resolve(1),
        // @ts-expect-error unknown tag
        tags: ["unknown"],
      })
    );
    const res = await app.request("/");

    expect(res.status).toBe(200);
  });

  it("should accept any string by default", () => {
    expectTypeOf(createHonoXCache({ lru })).toEqualTypeOf<HonoXCache>();
    expectTypeOf(
      createHonoXCache({ cache: new XMemCache({ lru }) })
    ).toEqualTypeOf<HonoXCache>();
  });
});
