import { Compressor, Decompressor } from "@httpx/compress";
import type { ITimeLruCache } from "@httpx/lru";
import { createStableHashOrThrow } from "@httpx/stable-hash";
import type { Context } from "hono";
import { proxy } from "hono/proxy";

export type ProxyCacheConfig = {
  cache: ITimeLruCache<ProxyCacheItem>;
  compressionAlgo: "gzip" | "identity";
  proxy: {
    basePath: string;
    targetBaseUrl: string;
  };
};

export type ProxyCacheItem = {
  contentType: string;
  responseText: string;
};

/**
 * Everything that might change the response: the credentials must be part of
 * the key, otherwise a user could receive the response of another one.
 */
type CacheKeyParams = {
  accept: string | null;
  acceptLanguage: string | null;
  authorization: string | null;
  cookie: string | null;
  url: string;
};

export class ProxyCache {
  readonly #config: ProxyCacheConfig;
  readonly #compressor: Compressor | null;
  readonly #decompressor: Decompressor | null;

  constructor(config: ProxyCacheConfig) {
    this.#config = config;
    const algo = config.compressionAlgo;
    this.#compressor = algo === "identity" ? null : new Compressor(algo);
    this.#decompressor = algo === "identity" ? null : new Decompressor(algo);
  }

  getResponse = async (c: Context): Promise<Response> => {
    const targetUrl = this.#getTargetUrl(c);
    // Only GET can be cached, others might change data and have a body
    if (c.req.method !== "GET") {
      return await this.#fetch(c, targetUrl);
    }
    const cacheKeyParams: CacheKeyParams = {
      accept: c.req.header("Accept") ?? null,
      acceptLanguage: c.req.header("Accept-Language") ?? null,
      authorization: c.req.header("Authorization") ?? null,
      cookie: c.req.header("Cookie") ?? null,
      url: targetUrl,
    };
    const key = await createStableHashOrThrow(cacheKeyParams);

    const { cache } = this.#config;
    const cached = cache.get(key);
    if (cached !== undefined) {
      const text = await this.#decompress(cached.responseText);
      return c.body(text, {
        headers: {
          "X-Proxy-Cached": "1",
          "Content-Type": cached.contentType,
        },
      });
    }
    const res = await this.#fetch(c, targetUrl);
    if (this.#isCacheable(res)) {
      cache.set(key, {
        contentType: res.headers.get("Content-Type") ?? "application/json",
        responseText: await this.#compress(await res.clone().text()),
      });
    }
    return res;
  };

  readonly #fetch = async (c: Context, targetUrl: string) =>
    await proxy(targetUrl, {
      raw: c.req.raw,
      headers: {
        ...c.req.header(),
        "X-Forwarded-Host": c.req.header("Host"),
      },
    });

  /** Successful json responses, unless the api doesn't allow it */
  readonly #isCacheable = (res: Response): boolean =>
    res.status === 200 &&
    /^application\/(?:[\w.-]+\+)?json\b/i.test(
      res.headers.get("Content-Type") ?? ""
    ) &&
    !/no-store|no-cache/i.test(res.headers.get("Cache-Control") ?? "");

  readonly #getTargetUrl = (c: Context) => {
    const { basePath, targetBaseUrl } = this.#config.proxy;
    const path = c.req.path
      .replace(basePath, "")
      .split("/")
      .filter(Boolean)
      .join("/");
    return `${targetBaseUrl}/${path}${new URL(c.req.url).search}`;
  };

  readonly #decompress = async (text: string): Promise<string> =>
    this.#decompressor
      ? await this.#decompressor.fromEncodedString(text)
      : text;
  readonly #compress = async (text: string): Promise<string> =>
    this.#compressor ? await this.#compressor.toEncodedString(text) : text;
}
