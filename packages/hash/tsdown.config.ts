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
      "src/xxhash-wasm-inline/index.ts",
      "src/xxhash-wasm-inline/index.workerd.ts",
      "src/xxhash-wasm-inline/index.edge-light.ts",
      "src/xxhash-wasm-inline/index.bun.ts",
    ],
    // imported as a file in Cloudflare Workers and Vercel Edge
    deps: { neverBundle: [/\.wasm(\?module)?$/] },
    copy: [
      {
        from: "src/xxhash-wasm-inline/xxh64.wasm",
        to: "dist/xxhash-wasm-inline",
      },
    ],
    minify: "dce-only",
    platform: "neutral",
    treeshake: true,
    format: {
      esm: {
        target: ["node20", ...browserslistToEsbuild()],
        unbundle: false,
        sourcemap: true,
      },
    },
  };
});
