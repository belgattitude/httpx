import { expect, expectTypeOf } from "vitest";

import { defineCacheTags, type InferCacheTag } from "./cache-tags";
import { createCacheFn } from "./create-cache-fn";
import { XMemCache } from "./x-mem-cache";

const tags = defineCacheTags({
  users: true,
  user: (id: number) => id,
  locale: (locale: "fr" | "en") => locale,
  member: (orgId: number, id: number) => `${orgId}/${id}`,
});

type AppTag = InferCacheTag<typeof tags>;

const lru = { maxSize: 50, defaultTTL: 10_000 };

describe("defineCacheTags", () => {
  it("should create the tags", () => {
    expect(tags.users).toBe("users");
    expect(tags.user(1)).toBe("user:1");
    expect(tags.locale("fr")).toBe("locale:fr");
    expect(tags.member(1, 2)).toBe("member:1/2");
  });

  it("should infer literal types", () => {
    expectTypeOf(tags.users).toEqualTypeOf<"users">();
    expectTypeOf(tags.user).toEqualTypeOf<(id: number) => `user:${number}`>();
    expectTypeOf<AppTag>().toEqualTypeOf<
      | "users"
      | `user:${number}`
      | "locale:fr"
      | "locale:en"
      | `member:${string}`
    >();
  });

  it("should reject invalid values", () => {
    // no runtime check, types only
    // @ts-expect-error a number is expected
    expect(tags.user("1")).toBe("user:1");
    // @ts-expect-error unknown locale
    expect(tags.locale("de")).toBe("locale:de");

    // @ts-expect-error booleans can't be tag values
    defineCacheTags({ user: (id: number) => id > 0 });
  });
});

describe("defineCacheTags names and conditions", () => {
  it("should support numeric names", () => {
    const numeric = defineCacheTags({ 404: true, 500: (id: number) => id });

    expect(numeric[404]).toBe("404");
    expect(numeric[500](1)).toBe("500:1");

    expectTypeOf(numeric[404]).toEqualTypeOf<"404">();
    expectTypeOf<InferCacheTag<typeof numeric>>().toEqualTypeOf<
      "404" | `500:${number}`
    >();
  });

  it("should reject definitions being either static or a function", () => {
    const createTags = (isStatic: boolean) =>
      defineCacheTags({
        // @ts-expect-error the type of the tag can't be known
        user: isStatic ? true : (id: number) => id,
      });

    expect(createTags(true).user).toBe("user");
    expect(createTags(false).user).toBeTypeOf("function");
  });
});

describe("XMemCache with typed tags", () => {
  it("should tag and invalidate entries", async () => {
    const cache = new XMemCache<AppTag>({ lru });
    const { meta } = await cache.runAsync({
      key: ["/users"],
      fn: () => Promise.resolve([{ id: 1 }, { id: 2 }]),
      tags: (users) => [tags.users, ...users.map((u) => tags.user(u.id))],
    });

    expect(meta.tags).toStrictEqual(["users", "user:1", "user:2"]);
    expect(cache.getTags()).toStrictEqual([
      { tag: "user:1", items: 1 },
      { tag: "user:2", items: 1 },
      { tag: "users", items: 1 },
    ]);
    expect(cache.invalidateTags([tags.user(3), tags.locale("fr")])).toBe(0);
    expect(cache.invalidateTags(tags.user(1))).toBe(1);
    expect(cache.size).toBe(0);
  });

  it("should reject unknown tags", async () => {
    const cache = new XMemCache<AppTag>({ lru });
    const params = {
      key: ["/a"] as [string],
      fn: () => Promise.resolve(1),
    };
    // the same params are accepted with a known tag: the errors expected
    // below can only come from the tags
    await cache.runAsync({ ...params, tags: [tags.users] });
    await cache.runAsync({ ...params, tags: () => [tags.users] });
    await cache.runAsyncEntry({ ...params, tags: [tags.users] });
    // literals matching a definition are accepted
    cache.invalidateTags("user:1");
    // @ts-expect-error typo
    cache.invalidateTags("usr:1");
    // @ts-expect-error a number is expected
    cache.invalidateTags(["users", "user:abc"]);
    // @ts-expect-error unknown tag
    await cache.runAsync({ ...params, tags: ["unknown"] });
    // @ts-expect-error unknown tag
    await cache.runAsync({ ...params, tags: () => ["unknown"] });
    // @ts-expect-error unknown tag
    await cache.runAsyncEntry({ ...params, tags: ["unknown"] });
    const cacheFn = createCacheFn<AppTag>({ lru });
    await cacheFn({ ...params, tags: [tags.users] });
    // @ts-expect-error unknown tag
    await cacheFn({ ...params, tags: ["unknown"] });

    expect(cache.size).toBe(1);
  });

  it("should type the returned tags", async () => {
    const cache = new XMemCache<AppTag>({ lru });
    const { meta } = await cache.runAsync({
      key: ["/a"],
      fn: () => Promise.resolve(1),
      tags: [tags.users],
    });
    type Tags = readonly AppTag[] | undefined;

    expectTypeOf(meta.tags).toEqualTypeOf<Tags>();
    expectTypeOf(cache.getTags()[0]!.tag).toEqualTypeOf<AppTag>();
    expectTypeOf(cache.getStats().entries[0]!.tags).toEqualTypeOf<Tags>();

    for (const [, entry] of cache.entries()) {
      expectTypeOf(entry.tags).toEqualTypeOf<Tags>();
    }

    expect(meta.tags).toStrictEqual(["users"]);
  });

  it("should accept any string by default", () => {
    const cache = new XMemCache({ lru });

    expectTypeOf(cache).toEqualTypeOf<XMemCache>();

    expect(cache.invalidateTags("anything")).toBe(0);
  });
});
