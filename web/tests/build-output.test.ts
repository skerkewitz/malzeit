// The built app loads nothing from other hosts (ADR-6J5CE00M). Runs after `npm run build`.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const built = existsSync(`${dist}index.html`);

function sameServer(ref: string): boolean {
  if (ref.startsWith("data:")) return true;
  if (ref.startsWith("//")) return false;
  return ref.startsWith("/") || !/^[a-z][a-z0-9+.-]*:/i.test(ref);
}

describe.skipIf(!built)("built app", () => {
  it("index.html references only paths on the same server", () => {
    const html = readFileSync(`${dist}index.html`, "utf8");
    const refs = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) expect(sameServer(ref), ref).toBe(true);
  });

  it("holds nothing of the user guide: one page, and only packages of web/ (ADR-6J5DG0ZB)", () => {
    const files = readdirSync(dist, { recursive: true, encoding: "utf8" });
    expect(files.filter((f) => f.endsWith(".html"))).toEqual(["index.html"]);
    const packages = JSON.parse(readFileSync(`${dist}packages.json`, "utf8")) as string[];
    expect(packages.length).toBeGreaterThan(0);
    expect(packages.filter((p) => !p.startsWith("node_modules/") || /\/(vitepress|vue)$/.test(p))).toEqual([]);
  });

  it("scripts and styles import nothing from other hosts", () => {
    const files = readdirSync(`${dist}assets`).filter((f) => /\.(js|css)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(`${dist}assets/${file}`, "utf8");
      expect(text, file).not.toMatch(/(?:from|import)\s*\(?\s*["']https?:\/\//);
      expect(text, file).not.toMatch(/url\(\s*["']?https?:\/\//);
      expect(text, file).not.toMatch(/@import\s+["']https?:\/\//);
    }
  });
});
