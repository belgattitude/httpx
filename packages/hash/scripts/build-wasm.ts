/**
 * Compile the wasm/*.wat files. For each hash:
 *
 * - a .wasm file: imported in Cloudflare Workers
 * - a -base64.ts file: inlined everywhere else
 *
 * Use `--check` to verify that the generated files are up to date.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import binaryen from "binaryen";

const packageDir = path.resolve(import.meta.dirname, "..");
const isCheck = process.argv.includes("--check");

const hashes = [
  { name: "xxh64", outDir: "src/xxhash", exportName: "xxh64Base64" },
  {
    name: "rapidhash-v1",
    outDir: "src/rapidhash",
    exportName: "rapidhashV1Base64",
  },
];

for (const { name, outDir, exportName } of hashes) {
  const wat = await readFile(path.join(packageDir, `wasm/${name}.wat`), "utf8");
  const module = binaryen.parseText(wat);
  module.setFeatures(binaryen.Features.MVP);
  // -O3 replaces the globals by their value: bigger and not faster. These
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
    throw new Error(`Invalid wasm module: ${name}`);
  }
  const wasm = Buffer.from(module.emitBinary());
  module.dispose();

  const files = {
    [`${name}.wasm`]: wasm,
    [`${name}-base64.ts`]:
      Buffer.from(`// Generated from wasm/${name}.wat by scripts/build-wasm.ts, do not edit
export const ${exportName} =
  "${wasm.toString("base64")}";
`),
  };

  for (const [fileName, content] of Object.entries(files)) {
    const file = path.join(packageDir, outDir, fileName);
    if (!isCheck) {
      await writeFile(file, content);
      console.log(`${fileName}: ${content.length} bytes`);
    } else if (!content.equals(await readFile(file))) {
      throw new Error(`${fileName} is outdated, run "pnpm build-wasm"`);
    }
  }
}
