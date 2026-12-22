import { createVitestConfig } from "@httpx/devtools-vitest";
import { mergeConfig } from "vitest/config";

const conditions = ["bun", "httpx-monorepo-source", "module", "import"];

export default mergeConfig(createVitestConfig(), {
  // Select the build using the native xxHash64 of Bun
  resolve: { conditions },
  ssr: { resolve: { conditions } },
});
