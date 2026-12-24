import { browserslistToEsbuild, defineConfig } from "@httpx/dx/tsdown";

console.log("targets", ...browserslistToEsbuild());

export default defineConfig((_options) => {
  return {
    clean: true,
    dts: { tsconfig: "./tsconfig.build.json" },
    entry: ["src/index.ts", "src/zstd.ts", "src/brotli.ts"],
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
