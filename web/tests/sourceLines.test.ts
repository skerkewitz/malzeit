import { describe, expect, it } from "vitest";
import { loadLanguages, tokensOf } from "../src/ui/sourceColors";
import { colouredLines, errorLine, lineAt, type Color } from "../src/ui/sourceLines";

async function lines(source: string) {
  await loadLanguages(source);
  return colouredLines(source, tokensOf(source));
}

/** The pieces of `source` in the colour `color`. */
async function pieces(source: string, color: Color): Promise<string[]> {
  return (await lines(source)).flat().filter((p) => p.color === color).map((p) => p.text);
}

const NESTED = `flowchart LR
  Req([Request]) --> auth
  mermaid auth["OAuth Handshake"] {
    sequenceDiagram
      App->>IdP: Verify token
      IdP-->>App: Claims OK
  }
  auth --> Ship([Serve Response])`;

describe("colours of a source", () => {
  it("tells keywords, names, arrows and brackets apart, also in a diagram inside another one", async () => {
    expect(await pieces(NESTED, "keyword")).toEqual(["flowchart", "LR", "mermaid", "sequenceDiagram"]);
    expect(await pieces(NESTED, "name")).toEqual(["Req", "auth", "auth", "App", "IdP", "IdP", "App", "auth", "Ship"]);
    expect(await pieces(NESTED, "arrow")).toEqual(["-->", "->>", "-->>", "-->"]);
    expect(await pieces(NESTED, "bracket")).toEqual(["([", "])", "[", "]", "{", "}", "([", "])"]);
    expect(await pieces(NESTED, "text")).toContain("Request");
  });

  it("keeps every character of every line, whatever the source is", async () => {
    const sources = [NESTED, "", "\n\n", "hello\nworld", "flowchart LR\n  A[\"open", "---\nconfig:\n  look: neo\n---\npie\n  \"a\" : 1\n", "%% note\nmindmap\n\troot((😀))"];
    for (const source of sources) {
      expect((await lines(source)).map((l) => l.map((p) => p.text).join("")).join("\n")).toBe(source);
    }
  });

  it("leaves a source of an unknown type plain", async () => {
    expect(await lines("hello\nworld")).toEqual([[{ text: "hello", color: "plain" }], [{ text: "world", color: "plain" }]]);
  });

  it("says whether a language is new", async () => {
    expect(await loadLanguages("gantt\n  title A")).toBe(true);
    expect(await loadLanguages("gantt\n  title B")).toBe(false);
  });
});

describe("lines of a source", () => {
  it("reads the line from the start of Mermaid's message only", () => {
    expect(errorLine("Error at line 12, column 4: Expected a node id.\n12 |  A -->")).toBe(12);
    expect(errorLine("No diagram type detected for text: Error at line 3")).toBeNull();
    expect(errorLine(null)).toBeNull();
  });

  it("counts the cursor's line from 1", () => {
    expect([0, 1, 2, 4].map((offset) => lineAt("a\nb\n", offset))).toEqual([1, 1, 2, 3]);
  });
});
