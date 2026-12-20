// Keeps the app working outside a secure context. A colleague opens malzeit over plain HTTP
// at a network address, and there crypto.randomUUID does not exist, while
// crypto.getRandomValues does (src/engine/ids.ts).
import { describe, expect, it } from "vitest";

const sources = import.meta.glob(["../src/**/*.ts", "../src/**/*.svelte"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// A string, kept as it is, or a comment, dropped. Strings come first, so that "http://" in
// one does not start a comment.
const STRING_OR_COMMENT = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g;

/** `source` without its comments. */
function code(source: string): string {
  return source.replace(STRING_OR_COMMENT, (_, text: string | undefined) => text ?? "");
}

describe("no API that needs a secure context", () => {
  it("finds the sources", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(0);
  });

  it("tells code from comments", () => {
    expect(code("// not randomUUID\nconst a = 1; /* randomUUID */")).not.toMatch(/randomUUID/);
    expect(code("<!-- randomUUID -->\n<p>text</p>")).not.toMatch(/randomUUID/);
    expect(code('const url = "http://x"; crypto.randomUUID();')).toMatch(/randomUUID/);
    expect(code('const make = crypto["randomUUID"];')).toMatch(/randomUUID/);
  });

  for (const [file, text] of Object.entries(sources)) {
    it(`${file} does not use crypto.randomUUID`, () => {
      expect(code(text)).not.toMatch(/\brandomUUID\b/);
    });
  }
});
