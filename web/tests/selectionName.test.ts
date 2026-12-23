// What the inspector calls the selected objects (inspector spec, "What is selected").
import mermaid from "mermaid";
import { describe, expect, it } from "vitest";
import { DIAGRAM_TYPES } from "../src/engine/diagramTypes";
import { diagramName } from "../src/engine/kindNames";
import { MORE_SHAPES, SHAPE_KINDS, SHAPE_MEANINGS, shapeName } from "../src/engine/shapes";
import type { BoardObject } from "../src/engine/types";
import { selectionName } from "../src/ui/selectionName";

const line = { color: "#1e1e1e", width: 3 };
const box = { x: 0, y: 0, w: 100, h: 50 };
const rect: BoardObject = { id: "r", type: "shape", shape: "rect", ...box, ...line };
const note: BoardObject = { id: "n", type: "note", ...box, text: "", color: "#ffec99" };
const connector: BoardObject = { id: "c", type: "connector", x1: 0, y1: 0, x2: 9, y2: 9, ...line };
const arrow: BoardObject = { ...connector, endHead: "arrow" };
const diagram = (source: string): BoardObject => ({ id: "m", type: "mermaid", ...box, source });

describe("the name of one object", () => {
  it("is that of its kind", () => {
    const named: [BoardObject, string][] = [
      [note, "Sticky note"],
      [{ id: "t", type: "text", x: 0, y: 0, text: "API", size: 24, color: "#1e1e1e" }, "Text"],
      [{ id: "s", type: "stroke", points: [0, 0, 9, 9], ...line }, "Pen stroke"],
      [{ id: "i", type: "image", ...box, picture: "sha256-00" }, "Image"],
      [{ id: "f", type: "frame", ...box, name: "Checkout" }, "Frame"],
    ];
    for (const [o, name] of named) expect(selectionName([o])).toEqual({ name });
  });

  it("is an arrow with a head at either end, and a line without", () => {
    expect(selectionName([connector]).name).toBe("Line");
    expect(selectionName([arrow]).name).toBe("Arrow");
    expect(selectionName([{ ...connector, startHead: "circle" }]).name).toBe("Arrow");
  });

  it("is the chooser's for a shape, its meaning included", () => {
    expect(selectionName([rect]).name).toBe("Rectangle");
    expect(selectionName([{ ...rect, radius: 4 }]).name).toBe("Rounded box");
    expect(selectionName([{ ...rect, meaning: "system" }]).name).toBe("System");
    for (const { kind, name } of [...SHAPE_KINDS, ...MORE_SHAPES, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)]) expect(shapeName(kind).one.toLowerCase()).toBe(name.toLowerCase());
  });
});

describe("the name of several objects", () => {
  it("counts objects of one kind, in the plural", () => {
    expect(selectionName([note, note, note])).toEqual({ name: "3 sticky notes" });
    expect(selectionName([{ ...rect, radius: 4 }, { ...rect, radius: 9 }]).name).toBe("2 rounded boxes");
    expect(selectionName([diagram("graph TD\nA"), diagram("flowchart LR\nA")]).name).toBe("2 flowcharts (Mermaid)");
  });

  it("counts mixed objects, and says their kinds, the most frequent first", () => {
    expect(selectionName([rect, note, arrow, note, note])).toEqual({ name: "5 objects", kinds: "3 sticky notes, 1 rectangle, 1 arrow" });
  });
});

describe("the name of a Mermaid diagram", () => {
  const names = (source: string) => selectionName([diagram(source)]).name;

  it("is that of its type", () => {
    expect(names("flowchart LR\n  A --> B")).toBe("Flowchart (Mermaid)");
    expect(names("sequenceDiagram\n  A->>B: hi")).toBe("Sequence diagram (Mermaid)");
    expect(names("C4Context\n  title x")).toBe("C4 diagram (Mermaid)");
    expect(names("stateDiagram-v2\n  [*] --> A")).toBe("State diagram (Mermaid)");
    expect(names(["gitGraph:", "  commit"].join("\n"))).toBe("Git graph (Mermaid)");
    expect(DIAGRAM_TYPES.map((t) => names(t.source))).not.toContain("Mermaid diagram");
  });

  it("is read after settings, directives and comments, as Mermaid does", () => {
    for (const before of ["---\ntitle: Plan\n---\n", "\n  %% a remark\n%% graph TD\n", '%%{init: {"theme": "dark"}}%%\n', ["---", "config:", "  theme: dark", "---", "%% a remark", "", ""].join("\r\n")]) {
      const source = `${before}sequenceDiagram\n  A->>B: hi`;
      expect(mermaid.detectType(source)).toBe("sequence");
      expect(names(source), before).toBe("Sequence diagram (Mermaid)");
    }
  });

  it("is Mermaid diagram where the type cannot be read", () => {
    for (const source of ["", "%% only a remark", "hello there", "---\ntitle: open", "constructor\n A"]) expect(names(source)).toBe("Mermaid diagram");
  });

  it("is known for every type Mermaid has, so that an update of Mermaid cannot add one unseen", () => {
    // The words that start the types whose name in Mermaid's list is another one.
    const starts: Record<string, string> = { "flowchart-v2": "flowchart", er: "erDiagram", sequence: "sequenceDiagram", c4: "C4Context", c4beta: "c4-beta", railroadEbnf: "railroad-ebnf", railroadAbnf: "railroad-abnf", railroadPeg: "railroad-peg" };
    // What Mermaid lists beside its diagrams: its error picture, broken settings and its own version.
    const types = mermaid.getRegisteredDiagramsMetadata().map((t) => t.id).filter((id) => !["error", "---", "info"].includes(id));
    expect(types.length).toBeGreaterThan(20);
    for (const type of types) {
      const source = `${starts[type] ?? type}\n  A`;
      expect(mermaid.detectType(source), source).toBe(type);
      expect(diagramName(source).one, source).not.toBe("Mermaid diagram");
    }
  });
});
