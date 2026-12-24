import { defineConfig } from "@httpx/dx/tsdown";

export default defineConfig((_options) => {
  return {
    clean: true,
    dts: { tsconfig: "./tsconfig.build.json" },
    entry: ["src/index.ts"],
    minify: "dce-only",
    platform: "node",
    treeshake: true,
    format: {
      esm: {
        target: ["node22.15"],
        unbundle: false,
      },
    },
  };
});
