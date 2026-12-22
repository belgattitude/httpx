import { createVitestCloudflareConfig } from "@httpx/devtools-vitest";
import { mergeConfig } from "vitest/config";

const conditions = ["workerd", "httpx-monorepo-source", "module", "import"];

export default mergeConfig(createVitestCloudflareConfig(), {
  // Cloudflare Workers can't compile wasm from bytes: select the builds
  // importing a .wasm file (ours and the xxhash-wasm package)
  resolve: { conditions },
  ssr: { resolve: { conditions } },
});
