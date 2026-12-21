import type { SizeLimitConfig } from "size-limit";

const config = [
  {
    name: "import { SieveCache } (ESM)",
    path: ["dist/index.js"],
    import: "{ SieveCache }",
    limit: "700B",
  },
  {
    name: "import { TimeSieveCache } (ESM)",
    path: ["dist/index.js"],
    import: "{ TimeSieveCache }",
    limit: "1050B",
  },
] satisfies SizeLimitConfig;

export default config;
