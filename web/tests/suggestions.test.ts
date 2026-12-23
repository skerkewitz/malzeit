import { beforeAll, describe, expect, test } from "vitest";
import { loadLanguages, suggestionsAt } from "../src/ui/sourceColors";

/** The entries at the ¦ in `text`, and the one that Enter takes. */
function at(text: string, asked = false): { labels: string[]; active: string | undefined; abouts: string[] } {
  const offset = text.indexOf("¦");
  const { items, active } = suggestionsAt(text.replace("¦", ""), offset, asked);
  return { labels: items.map((i) => i.label), active: items[active]?.label, abouts: items.map((i) => i.about) };
}

beforeAll(async () => {
  for (const first of ["flowchart LR", "sequenceDiagram", "classDiagram", "stateDiagram-v2", "erDiagram", "gantt", "mindmap", "gitGraph", "C4Context", "kanban"]) await loadLanguages(first);
});

describe("while typing", () => {
  test("the keywords that begin with the typed letters, the first one marked", () => {
    expect(at("flowchart LR\n  A --> B\n  s¦")).toMatchObject({ labels: ["subgraph", "style"], active: "subgraph" });
    expect(at("sequenceDiagram\n  part¦")).toMatchObject({ labels: ["participant"], active: "participant" });
  });

  test("names of the diagram, none marked, as the word may be a new name", () => {
    expect(at("flowchart LR\n  Alpha[Start] --> Beta\n  Beta --> Al¦")).toMatchObject({ labels: ["Alpha"], active: undefined, abouts: ["Start"] });
    expect(at("sequenceDiagram\n  participant Anna\n  Anna->>An¦").labels).toEqual(["Anna"]);
    expect(at("classDiagram\n  class Animal\n  An¦").labels).toEqual(["Animal"]);
  });

  test("arrows", () => {
    expect(at("flowchart LR\n  A --¦").labels).toEqual(["-->", "---", "--o", "--x"]);
    expect(at("sequenceDiagram\n  participant Anna\n  Anna-¦").labels[0]).toBe("->>");
  });

  test("nothing in labels, texts and comments", () => {
    for (const text of [
      "flowchart LR\n  A[sub¦",
      "flowchart LR\n  A[sub¦] --> B",
      'flowchart LR\n  A -->|st¦| B',
      "flowchart LR\n  %% st¦",
      "sequenceDiagram\n  participant Anna\n  Anna->>Anna: An¦",
      "stateDiagram-v2\n  Idle --> Busy : st¦",
      "gantt\n  title se¦",
      "mindmap\n  root\n    An idea¦",
    ])
      expect(at(text).labels, text).toEqual([]);
  });

  test("nothing after a space or a line break, for a whole word, in front of a word, or for a number", () => {
    for (const text of ["flowchart LR\n  A ¦", "flowchart LR\n  A --> ¦", "flowchart LR\n  A --> B\n¦", "flowchart LR\n  Al --> B\n  subgraph¦", "flowchart LR\n  A --> Bus\n  A --> B¦us", "gantt\n  T :a1, 2024-01-01, 3¦"])
      expect(at(text).labels, text).toEqual([]);
  });

  test("a word stands before the longer ones made from it", () => {
    const { labels } = at("C4Context\n  Sys¦");
    expect(labels[0]).toBe("System");
    expect(labels).toContain("System_Ext");
    expect(at("sequenceDiagram\n  pa¦").labels[0]).toBe("participant");
  });

  test("the settings at the top of a source", () => {
    expect(at(["---", "config:", "  th¦", "---", "mindmap", "  root"].join("\n"))).toMatchObject({ labels: ["theme", "themeVariables"], active: "theme" });
  });
});

describe("asked for", () => {
  test("the brackets for the shapes of a box", () => {
    expect(at("flowchart LR\n  A --> B¦", true).labels).toEqual(expect.arrayContaining(["B[B]", "B(B)", "B{B}"]));
  });

  test("on a new line of a flowchart what can begin a line, wherever it is", () => {
    for (const text of ["flowchart LR\n  A --> B\n  ¦", "flowchart LR\n  A --> B\n  ¦\n  A --> B"]) {
      const { labels } = at(text, true);
      expect(labels, text).toEqual(expect.arrayContaining(["subgraph", "A", "B"]));
      expect(labels, text).not.toContain("-->");
    }
  });

  test("after a comment line too", () => {
    expect(at("flowchart LR\n  A --> B\n  %% a note\n  ¦", true).labels).not.toEqual([]);
  });

  test("nothing where the package has nothing", () => {
    expect(at("kanban\n  ¦", true)).toMatchObject({ labels: [], active: undefined });
  });
});

describe("the examples", () => {
  test("in an empty source all of them, and none marked unless asked for", () => {
    expect(at("¦").labels).toEqual(expect.arrayContaining(["flowchart", "sequenceDiagram", "pie"]));
    expect(at("¦").active).toBeUndefined();
    expect(at("¦", true).active).toBe("flowchart");
  });

  test("by their word or their name, also behind the settings", () => {
    expect(at("seq¦")).toMatchObject({ labels: ["sequenceDiagram"], active: "sequenceDiagram" });
    expect(at("ent¦").labels).toEqual(["erDiagram"]);
    expect(at("---\ntitle: Pets\n---\npi¦").labels).toEqual(["pie"]);
  });

  test("not for a whole word, so that Enter behind it is a new line", () => {
    expect(at("pie¦").labels).toEqual([]);
  });

  test("the first line alone when the source goes on", () => {
    const { items } = suggestionsAt("seq\n  A->>B: Hi", 3, false);
    expect(items.map((i) => i.insert)).toEqual(["sequenceDiagram"]);
  });
});
