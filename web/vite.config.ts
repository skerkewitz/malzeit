import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { relative, resolve } from "node:path";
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

const web = fileURLToPath(new URL(".", import.meta.url)).replaceAll("\\", "/");

/** Where the package lies that a module or file of the build comes from, relative to web/;
 * null for malzeit's own, and the id itself when it cannot be told. */
function packageOf(id: string): string | null {
  const installed = /^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/?]+)/.exec(id.replaceAll("\\", "/"));
  if (installed) return relative(web, installed[1]!).replaceAll("\\", "/");
  // Helpers the build tools add under a name of their own, such as "\0vite/preload-helper.js".
  const helper = /^\0(vite|rolldown)\//.exec(id);
  if (helper) return `node_modules/${helper[1]}`;
  return id.replaceAll("\\", "/").startsWith(web) ? null : id;
}

/** Lists the packages with code, styles or files in the build in dist/packages.json, for
 * dev/check_licences.py. The release zip leaves the list out. */
function packageList(): Plugin {
  return {
    name: "malzeit-package-list",
    apply: "build",
    generateBundle(_options, bundle) {
      const packages = new Set<string>();
      const add = (id: string) => {
        const from = packageOf(id);
        if (from !== null) packages.add(from);
      };
      for (const file of Object.values(bundle)) {
        if (file.type === "asset") {
          for (const name of file.originalFileNames) add(resolve(web, name));
          continue;
        }
        for (const [id, module] of Object.entries(file.modules)) {
          // Styles go into a file of their own and leave no code in the chunk.
          if (module.renderedLength > 0 || /\.(css|scss|sass|less)($|\?)|[?&]lang\.css/.test(id)) add(id);
        }
      }
      this.emitFile({ type: "asset", fileName: "packages.json", source: JSON.stringify([...packages].sort(), null, 2) + "\n" });
    },
  };
}

export default defineConfig(({ command }) => {
  const info = buildInfo(command === "build");
  return {
    plugins: [svelte(), buildFile(info), packageList()],
    define: { __MALZEIT_BUILD__: JSON.stringify(info) },
    build: { outDir: "dist", emptyOutDir: true },
    test: { environment: "node", include: ["tests/**/*.test.ts"] },
  };
});
