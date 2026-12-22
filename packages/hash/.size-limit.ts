import type { SizeLimitConfig } from "size-limit";

const config = [
  {
    name: "import xxhash-purejs (ESM)",
    path: ["dist/xxhash-purejs/index.js"],
    import: "{ createXXHash64 }",
    limit: "1150B",
  },
  {
    name: "import xxhash-wasm (ESM)",
    path: ["dist/xxhash-wasm/index.js"],
    import: "{ createXXHash64 }",
    limit: "905B",
  },
  {
    name: "import xxhash-wasm-inline (ESM)",
    path: ["dist/xxhash-wasm-inline/index.js"],
    import: "{ createXXHash64 }",
    limit: "1900B",
  },
] satisfies SizeLimitConfig;

export default config;
