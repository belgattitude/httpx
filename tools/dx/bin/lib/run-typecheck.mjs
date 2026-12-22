import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";

import { runCommand, runPackageBin } from "./run-package-bin.mjs";

/**
 * Resolve paths before running Bun from its temporary working directory.
 *
 * @param {string[]} tscArgs
 * @returns {string[]}
 */
const toBunCheckArgs = (tscArgs) => {
  const cwd = process.cwd();
  /** @type {string[]} */
  const bunArgs = [];
  let hasProject = false;
  for (let i = 0; i < tscArgs.length; i++) {
    const arg = tscArgs[i] ?? "";
    const next = tscArgs[i + 1];
    if ((arg === "--project" || arg === "-p") && next !== undefined) {
      bunArgs.push("--project", path.resolve(cwd, next));
      hasProject = true;
      i++;
    } else if (arg.startsWith("--project=")) {
      bunArgs.push(
        `--project=${path.resolve(cwd, arg.slice("--project=".length))}`
      );
      hasProject = true;
    } else if (!arg.startsWith("-") && existsSync(path.resolve(cwd, arg))) {
      // files or directories to check
      bunArgs.push(path.resolve(cwd, arg));
    } else {
      bunArgs.push(arg);
    }
  }
  return hasProject ? bunArgs : ["--project", cwd, ...bunArgs];
};

/**
 * tsc arguments that don't type check (or never exit): no summary for them.
 */
const noSummaryArgs = new Set([
  "--help",
  "-h",
  "--all",
  "--version",
  "-v",
  "--init",
  "--showConfig",
  "--listFilesOnly",
  "--watch",
  "-w",
]);

/**
 * Type checks with the tsc version pinned by @httpx/dx, or with
 * `bun check` (bun >= 1.4.3, the bun of the PATH), forwarding the tsc
 * arguments, signals and the exit code. tsc prints nothing when there's no
 * error: a `✓ No type errors [duration]` summary is added (`bun check` has its
 * own).
 *
 * @param {{ bun: boolean, args: string[] }} options
 */
export const runTypecheck = ({ bun, args }) => {
  if (bun) {
    const bunArgs = toBunCheckArgs(args);
    const cwd = mkdtempSync(path.join(os.tmpdir(), "dx-typecheck-"));
    const cleanup = () => rmSync(cwd, { recursive: true, force: true });
    try {
      // Bun looks for a check script in the nearest package.json, including ancestors.
      writeFileSync(path.join(cwd, "package.json"), "{}", { flag: "wx" });
      runCommand("bun", ["check", ...bunArgs], { cwd, cleanup });
    } catch (error) {
      cleanup();
      throw error;
    }
  } else {
    const start = performance.now();
    const summary = !args.some((arg) => noSummaryArgs.has(arg));
    runPackageBin("typescript", {
      bin: "tsc",
      argv: args,
      onExit: (code) => {
        if (summary && code === 0) {
          console.log(
            `✓ No type errors [${(performance.now() - start).toFixed(2)}ms]`
          );
        }
      },
    });
  }
};
