// @vitest-environment node
import { once } from "node:events";
import type { AddressInfo } from "node:net";

import { serve, type ServerType } from "@hono/node-server";
import { TimeLruCache } from "@httpx/lru";
import { Hono } from "hono";

import { ProxyCache, type ProxyCacheItem } from "./proxy-cache";

describe("ProxyCache", () => {
  let server: ServerType;
  let app: Hono;
  let calls = 0;

  beforeAll(async () => {
    const api = new Hono();
    api.all("/echo", async (c) => {
      calls++;
      return c.json({
        authorization: c.req.header("Authorization") ?? null,
        body: await c.req.text(),
        query: c.req.query(),
      });
    });
    api.get("/fail", (c) => {
      calls++;
      return c.json({ error: true }, 503);
    });
    server = serve({ fetch: api.fetch, port: 0 });
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const proxyCache = new ProxyCache({
      cache: new TimeLruCache<ProxyCacheItem>({
        defaultTTL: 60_000,
        maxSize: 10,
      }),
      compressionAlgo: "gzip",
      proxy: {
        basePath: "/proxy",
        targetBaseUrl: `http://localhost:${port}`,
      },
    });
    app = new Hono();
    app.all("/proxy/*", async (c) => await proxyCache.getResponse(c));
  });

  beforeEach(() => {
    calls = 0;
  });

  afterAll(() => {
    server.close();
  });

  it("should cache by query", async () => {
    const first = await app.request("/proxy/echo?a=1");
    const second = await app.request("/proxy/echo?a=1");
    const other = await app.request("/proxy/echo?a=2");

    expect(second.headers.get("X-Proxy-Cached")).toBe("1");
    await expect(second.json()).resolves.toStrictEqual(await first.json());
    await expect(other.json()).resolves.toMatchObject({ query: { a: "2" } });
    expect(calls).toBe(2);
  });

  it("should not share a response between users", async () => {
    for (const authorization of ["Bearer alice", "Bearer bob"]) {
      const res = await app.request("/proxy/echo", {
        headers: { Authorization: authorization },
      });

      await expect(res.json()).resolves.toMatchObject({ authorization });
    }

    expect(calls).toBe(2);
  });

  it("should forward the body and not cache other methods", async () => {
    for (const body of ["1", "2"]) {
      const res = await app.request("/proxy/echo", { body, method: "POST" });

      await expect(res.json()).resolves.toMatchObject({ body });
    }

    expect(calls).toBe(2);
  });

  it("should not cache errors", async () => {
    await app.request("/proxy/fail");
    const res = await app.request("/proxy/fail");

    expect(res.status).toBe(503);
    expect(calls).toBe(2);
  });
});
