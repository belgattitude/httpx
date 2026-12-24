import { browserslistToEsbuild, defineConfig } from "@httpx/dx/tsdown";

console.log("targets", ...browserslistToEsbuild());

export default defineConfig((_options) => {
  return {
    clean: true,
    dts: { tsconfig: "./tsconfig.build.json" },
    entry: [
      "src/index.ts",
      "src/rapidhash-purejs/index.ts",
      "src/rapidhash/index.ts",
      "src/rapidhash/index.bun.ts",
      "src/rapidhash/index.workerd.ts",
      "src/xxhash-purejs/index.ts",
      "src/xxhash-wasm/index.ts",
      "src/xxhash/index.ts",
      "src/xxhash/index.bun.ts",
      "src/xxhash/index.workerd.ts",
    ],
    // .wasm: imported as a file in Cloudflare Workers (index.workerd.ts)
    // @httpx/hash/xxhash: resolved by the platform, from xxhash-wasm
    deps: { neverBundle: [/\.wasm$/, "@httpx/hash/xxhash"] },
    copy: [
      {
        from: "src/rapidhash/rapidhash-v1.wasm",
        to: "dist/rapidhash",
      },
      {
        from: "src/xxhash/xxh64.wasm",
        to: "dist/xxhash",
      },
    ],
    minify: "dce-only",
    outputOptions: { comments: { jsdoc: false } },
    platform: "neutral",
    treeshake: true,
    format: {
      esm: {
        target: ["node22.15", ...browserslistToEsbuild()],
        unbundle: false,
        sourcemap: true,
      },
    },
  };
});
