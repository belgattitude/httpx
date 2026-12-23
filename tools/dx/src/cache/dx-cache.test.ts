import { execFileSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const bin = fileURLToPath(new URL("../../bin/dx-cache.mjs", import.meta.url));

describe("dx-cache", () => {
  it("only lists, measures, and removes caches reached through real directories", () => {
    const root = mkdtempSync(path.join(tmpdir(), "dx-cache-"));
    const unreadable = path.join(root, "unreadable", "node_modules");
    mkdirSync(unreadable, { recursive: true });
    try {
      const run = (...args: string[]) =>
        execFileSync(process.execPath, [bin, ...args], {
          cwd: path.join(root, "packages", "normal"),
          encoding: "utf8",
        });
      const globalCache = path.join(root, ".cache");
      const packageCache = path.join(
        root,
        "packages",
        "normal",
        "node_modules",
        ".cache"
      );
      const skipped = path.join(root, ".fixtures", "skipped");
      const sentinel = path.join(skipped, ".cache", "keep.txt");
      mkdirSync(path.join(globalCache, "tool"), { recursive: true });
      mkdirSync(packageCache, { recursive: true });
      mkdirSync(path.dirname(sentinel), { recursive: true });
      mkdirSync(path.join(root, "other"), { recursive: true });
      mkdirSync(path.join(root, "leaf", "node_modules"), { recursive: true });
      writeFileSync(path.join(root, "pnpm-workspace.yaml"), "packages: []");
      writeFileSync(sentinel, "keep");
      symlinkSync(
        skipped,
        path.join(root, "other", "node_modules"),
        "junction"
      );
      symlinkSync(
        skipped,
        path.join(root, "leaf", "node_modules", ".cache"),
        "junction"
      );
      symlinkSync(skipped, path.join(globalCache, "linked-tool"), "junction");
      symlinkSync(skipped, path.join(root, "node_modules"), "junction");
      chmodSync(unreadable, 0o000);

      const stats = run("stats");

      expect(stats).toContain(path.join(".cache", "tool"));
      expect(stats).toContain(path.relative(root, packageCache));
      expect(stats).not.toContain("linked-tool");
      expect(stats).not.toContain("other");
      expect(stats).not.toContain("leaf");

      expect(run("clean", "--dry-run").trim().split("\n")).toStrictEqual([
        "Would remove .cache",
        `Would remove ${path.relative(root, packageCache)}`,
      ]);
      expect(existsSync(globalCache)).toBe(true);
      expect(existsSync(packageCache)).toBe(true);

      run("clean");

      expect(existsSync(globalCache)).toBe(false);
      expect(existsSync(packageCache)).toBe(false);
      expect(existsSync(sentinel)).toBe(true);

      symlinkSync(skipped, globalCache, "junction");

      expect(run("stats").trim()).toBe("No cache");
      expect(run("clean").trim()).toBe("No cache to remove");
      expect(existsSync(globalCache)).toBe(true);
      expect(existsSync(sentinel)).toBe(true);
    } finally {
      chmodSync(unreadable, 0o755);
      rmSync(root, { recursive: true, force: true });
    }
  });
});
