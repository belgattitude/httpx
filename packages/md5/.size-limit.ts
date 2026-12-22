import type { SizeLimitConfig } from "size-limit";

const config = [
  {
    name: "import { md5 } from '@httpx/md5'",
    path: ["dist/index.mjs"],
    import: "{ md5 }",
    limit: "1300B",
  },
  {
    name: "import { md5 } from '@httpx/md5/nodejs'",
    path: ["dist/nodejs/index.mjs"],
    import: "{ md5 }",
    limit: "115B",
    modifyRolldownConfig: (config) => {
      return { ...config, platform: "node" };
    },
  },
] satisfies SizeLimitConfig;

export default config;
