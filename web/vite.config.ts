import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import type { Build } from "./src/ui/build";

const root = fileURLToPath(new URL("..", import.meta.url));

function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

/** The short hash of the commit, with "-dirty" when tracked files differ from it, or "dev"
 * without git or in a folder that is not a checkout of its own. */
function commit(): string {
  try {
    if (realpathSync(git("rev-parse", "--show-toplevel")) !== realpathSync(root)) return "dev";
    return git("rev-parse", "--short", "HEAD") + (git("status", "--porcelain", "--untracked-files=no") ? "-dirty" : "");
  } catch {
    return "dev";
  }
}

/** What is stamped into the app, and into dist/build.json for the server (ADR-6HS5H89Y). */
function buildInfo(building: boolean): Build {
  const { version } = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8")) as { version: string };
  if (!building) return { version, commit: "dev", built: "" };
  return { version, commit: commit(), built: new Date().toISOString().slice(0, 16) + "Z" };
}

function buildFile(info: Build): Plugin {
  return {
    name: "malzeit-build-info",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "build.json", source: JSON.stringify(info) + "\n" });
    },
  };
}

export default defineConfig(({ command }) => {
  const info = buildInfo(command === "build");
  return {
    plugins: [svelte(), buildFile(info)],
    define: { __MALZEIT_BUILD__: JSON.stringify(info) },
    build: { outDir: "dist", emptyOutDir: true },
    test: { environment: "node", include: ["tests/**/*.test.ts"] },
  };
});
