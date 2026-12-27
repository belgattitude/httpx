import { createVitestCloudflareConfig } from "@httpx/devtools-vitest";
import { mergeConfig } from "vitest/config";

const conditions = ["workerd", "httpx-monorepo-source", "module", "import"];

export default mergeConfig(createVitestCloudflareConfig(), {
  // Select the Cloudflare Workers build of @httpx/lru
  resolve: { conditions },
  ssr: { resolve: { conditions } },
});
