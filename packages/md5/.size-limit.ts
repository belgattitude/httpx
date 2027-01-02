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
  {
    name: "import { createMd5Hasher } from '@httpx/md5'",
    path: ["dist/index.mjs"],
    import: "{ createMd5Hasher }",
    limit: "1560B",
  },
  {
    name: "import { md5FromChunks } from '@httpx/md5'",
    path: ["dist/index.mjs"],
    import: "{ md5FromChunks }",
    limit: "1700B",
  },
  {
    name: "import { createResumableMd5Hasher } from '@httpx/md5'",
    path: ["dist/index.mjs"],
    import: "{ createResumableMd5Hasher }",
    limit: "1560B",
  },
  {
    name: "import { createMd5Hasher } from '@httpx/md5/nodejs'",
    path: ["dist/nodejs/index.mjs"],
    import: "{ createMd5Hasher }",
    limit: "180B",
    modifyRolldownConfig: (config) => {
      return { ...config, platform: "node" };
    },
  },
  {
    name: "import { md5FromChunks } from '@httpx/md5/nodejs'",
    path: ["dist/nodejs/index.mjs"],
    import: "{ md5FromChunks }",
    limit: "340B",
    modifyRolldownConfig: (config) => {
      return { ...config, platform: "node" };
    },
  },
] satisfies SizeLimitConfig;

export default config;
