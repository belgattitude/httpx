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
    limit: "1850B",
  },
  {
    name: "import xxhash (ESM)",
    path: ["dist/xxhash/index.js"],
    import: "{ createXXHash64 }",
    limit: "1850B",
  },
] satisfies SizeLimitConfig;

export default config;
