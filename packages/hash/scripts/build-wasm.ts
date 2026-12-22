/**
 * Compile wasm/xxh64.wat to:
 *
 * - src/xxhash-wasm-inline/xxh64.wasm: imported in Cloudflare Workers
 * - src/xxhash-wasm-inline/xxh64-base64.ts: inlined everywhere else
 *
 * Use `--check` to verify that the generated files are up to date.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import binaryen from "binaryen";

const packageDir = path.resolve(import.meta.dirname, "..");
const outDir = path.join(packageDir, "src/xxhash-wasm-inline");

const wat = await readFile(path.join(packageDir, "wasm/xxh64.wat"), "utf8");
const module = binaryen.parseText(wat);
module.setFeatures(binaryen.Features.MVP);
// -O3 replaces the globals by their value: 60% bigger and not faster. These
// passes inline the functions without doing it.
binaryen.setOptimizeLevel(3);
binaryen.setShrinkLevel(0);
binaryen.setFlexibleInlineMaxSize(200);
module.runPasses([
  "inlining",
  "remove-unused-module-elements",
  "optimize-instructions",
  "simplify-locals",
  "vacuum",
  "coalesce-locals",
  "merge-blocks",
  "simplify-locals",
  "vacuum",
  "reorder-locals",
  "remove-unused-names",
  "remove-unused-brs",
  "vacuum",
]);
if (!module.validate()) {
  throw new Error("Invalid wasm module");
}
const wasm = Buffer.from(module.emitBinary());

const files = {
  "xxh64.wasm": wasm,
  "xxh64-base64.ts":
    Buffer.from(`// Generated from wasm/xxh64.wat by scripts/build-wasm.ts, do not edit
export const xxh64Base64 =
  "${wasm.toString("base64")}";
`),
};

const isCheck = process.argv.includes("--check");
for (const [name, content] of Object.entries(files)) {
  const file = path.join(outDir, name);
  if (!isCheck) {
    await writeFile(file, content);
    console.log(`${name}: ${content.length} bytes`);
  } else if (!content.equals(await readFile(file))) {
    throw new Error(`${name} is outdated, run "pnpm build-wasm"`);
  }
}
