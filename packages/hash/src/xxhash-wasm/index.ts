export type {
  XXHash64DefaultOptions,
  XXHash64Options,
} from "../types/xxhash.type";
// oxlint-disable-next-line typescript/no-deprecated -- public entry point
export { createXXHash64 } from "./create-xxhash64";
export type { XXHash64 } from "@httpx/hash/xxhash";
