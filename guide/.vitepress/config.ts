// The user guide (ADR-6J5DG0ZB): the pages in pages/ become the site https://skerkewitz.github.io/malzeit/, which
// .github/workflows/guide.yml publishes with each release. The build fails on a link to a page that does not exist, on a
// picture that is missing, and on a page whose `specs` name no spec.
import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "vitepress";

const root = new URL("../../", import.meta.url);
const { version } = JSON.parse(readFileSync(new URL("web/package.json", root), "utf8")) as { version: string };

export default defineConfig({
  title: "malzeit user guide",
  description: "How to draw on a malzeit board with your colleagues",
  lang: "en",
  base: "/malzeit/",
  srcDir: "pages",
  outDir: "dist",
  themeConfig: {
    nav: [
      { text: `For malzeit ${version}`, link: `https://github.com/skerkewitz/malzeit/releases/tag/v${version}` },
      { text: "GitHub", link: "https://github.com/skerkewitz/malzeit" },
    ],
    sidebar: [
      { text: "Start here", link: "/" },
      { text: "Join", link: "/join" },
      { text: "Draw", link: "/draw" },
      { text: "Change", link: "/change" },
      { text: "Point and explain", link: "/explain" },
      { text: "Keep it", link: "/keep" },
      { text: "Lost?", link: "/lost" },
    ],
  },
  transformPageData({ relativePath, frontmatter }) {
    // Which specs a page describes is for whoever changes one of them (CLAUDE.md).
    const specs = (frontmatter.specs ?? []) as string[];
    if (!specs.length) throw new Error(`${relativePath} names no specs in its front matter`);
    for (const name of specs) {
      if (!existsSync(new URL(`openspec/specs/${name}/spec.md`, root))) throw new Error(`${relativePath} names the spec ${name}, which does not exist`);
    }
    return { frontmatter: { ...frontmatter, version } };
  },
});
