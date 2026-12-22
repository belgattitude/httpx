import { browserslistToEsbuild, defineConfig } from "@httpx/dx/tsdown";

console.log("targets", ...browserslistToEsbuild());

export default defineConfig((_options) => {
  return {
    clean: true,
    dts: { tsconfig: "./tsconfig.build.json" },
    entry: [
      "src/index.ts",
      "src/xxhash-purejs/index.ts",
      "src/xxhash-wasm/index.ts",
      "src/xxhash/index.ts",
      "src/xxhash/index.bun.ts",
      "src/xxhash/index.workerd.ts",
    ],
    // imported as a file in Cloudflare Workers (index.workerd.ts)
    deps: { neverBundle: [/\.wasm$/] },
    copy: [
      {
        from: "src/xxhash/xxh64.wasm",
        to: "dist/xxhash",
      },
    ],
    minify: "dce-only",
    platform: "neutral",
    treeshake: true,
    format: {
      esm: {
        target: ["node22.18", ...browserslistToEsbuild()],
        unbundle: false,
        sourcemap: true,
      },
    },
  };
});
