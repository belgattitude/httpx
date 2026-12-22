import { readFile } from "node:fs/promises";

import { createVitestConfig } from "@httpx/devtools-vitest";
import { mergeConfig } from "vitest/config";

const conditions = ["edge-light", "httpx-monorepo-source", "module", "import"];

const suffix = ".wasm?module";

export default mergeConfig(createVitestConfig(), {
  plugins: [
    {
      // done by the Vercel and Next.js bundlers: import a compiled module
      name: "wasm-module",
      enforce: "pre",
      async load(id: string) {
        if (!id.endsWith(suffix)) {
          return null;
        }
        const wasm = await readFile(id.slice(0, -"?module".length), "base64");
        return `export default new WebAssembly.Module(Uint8Array.from(atob("${wasm}"), (c) => c.charCodeAt(0)));`;
      },
    },
  ],
  resolve: { conditions },
  ssr: { resolve: { conditions } },
  test: { environment: "edge-runtime" },
});
