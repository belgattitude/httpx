import { getRequestListener } from "@hono/node-server";
import { Hono } from "hono";

import { proxyCacheConfig } from "@/server/config/proxy-cache.config";
import { ProxyCache } from "@/server/lib/proxy-cache";

export const config = {
  runtime: "nodejs",
  api: {
    bodyParser: false,
  },
};

const proxyCache = new ProxyCache(proxyCacheConfig);
const proxyCacheBasePath = proxyCacheConfig.proxy.basePath;

const app = new Hono().basePath(proxyCacheBasePath);

app.all("*", async (c) => await proxyCache.getResponse(c));

export default getRequestListener(app.fetch);
