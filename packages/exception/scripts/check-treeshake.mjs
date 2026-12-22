/**
 * Ensure rolldown (vite, tsdown...) drops unused exception classes from the dist.
 *
 * Each exception class is counted by its `STATUS=` static in the bundle.
 *
 * Note: esbuild is not checked, it keeps every class with a computed static
 * key (`static [brandKey] = ...`) as it can't prove the key side-effect free.
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { rolldown } from "rolldown";

const dist = path.resolve("dist");
const allClasses = 40;

const cases = [
  { import: "{ isHttpStatusCode }", classes: 0 },
  { import: "{ HttpException }", classes: 0 },
  { import: "{ HttpNotFound }", classes: 1 },
  { import: "{ HttpNotFound, HttpInternalServerError }", classes: 2 },
  { import: "{ createHttpException }", classes: allClasses },
  { import: "{ toJson }", from: "serializer/index.js", classes: 0 },
  {
    import: "{ cloneWithErrors }",
    from: "clone/index.js",
    classes: allClasses,
  },
];

/**
 * @param {string} entry
 */
const bundle = async (entry) => {
  const build = await rolldown({
    input: entry,
    platform: "neutral",
    logLevel: "silent",
  });
  const { output } = await build.generate({ format: "esm", minify: true });
  await build.close();
  return output[0].code;
};

const tmpDir = await mkdtemp(path.join(tmpdir(), "httpx-exception-treeshake-"));
let failed = false;
try {
  for (const c of cases) {
    const name = c.import.replaceAll(/[{} ]/g, "");
    const entry = path.join(tmpDir, "entry.js");
    await writeFile(
      entry,
      `import ${c.import} from ${JSON.stringify(path.join(dist, c.from ?? "index.js"))}; console.log(${name});`
    );
    const code = await bundle(entry);
    const found = code.match(/STATUS=/g)?.length ?? 0;
    const ok = found === c.classes;
    failed ||= !ok;
    console.log(
      `${ok ? "✓" : "✗"} rolldown import ${c.import}${c.from === undefined ? "" : ` from ${c.from}`}: ${found} exception classes (expected ${c.classes}), ${code.length}B`
    );
  }
} finally {
  await rm(tmpDir, { recursive: true, force: true });
}

if (failed) {
  console.error("unused exception classes were not tree-shaken");
  process.exit(1);
}
