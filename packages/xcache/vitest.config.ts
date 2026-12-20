import { createVitestConfig } from "@httpx/devtools-vitest";
import { defineConfig, mergeConfig } from "vitest/config";

const honoTests = ["./src/hono/**/*.test.ts"];

export default defineConfig({
  test: {
    projects: [
      // default: everything, hono resolves to v5 (devDependency)
      createVitestConfig(),
      // hono tests again, `hono-v4` being an npm alias of hono@4
      mergeConfig(
        createVitestConfig({ testFiles: honoTests }),
        defineConfig({
          resolve: {
            alias: [{ find: /^hono(?=\/|$)/, replacement: "hono-v4" }],
          },
          test: { name: "hono-v4" },
        })
      ),
    ],
  },
});
