// The looks of a diagram (mermaid-diagrams spec): what they set, and what objects hold of them. The
// drawings are compared in e2e/diagram-looks.spec.ts.
import { describe, expect, it } from "vitest";
import { lookTheme, needsNodeColors, withIcons, withLook } from "../src/engine/diagramLooks";
import { FORMAT_VERSION, parseBoard, readStored, serializeBoard } from "../src/engine/format";
import { configFor } from "../src/engine/mermaid";
import { mindmapPalette, shownColors } from "../src/engine/mindmapSettings";
import type { MermaidObject } from "../src/engine/types";

const diagram: MermaidObject = { id: "d", type: "mermaid", x: 0, y: 0, w: 100, h: 60, source: "graph" };

describe("the look of an object", () => {
  it("is held for Board and Mermaid, and left out for Plain", () => {
    expect(readStored({ ...diagram, look: "board" })).toEqual({ ...diagram, look: "board" });
    expect(readStored({ ...diagram, look: "plain" })).toEqual(diagram);
    expect(readStored({ ...diagram, look: "forest" })).toBeNull();
    expect(withLook(withLook(diagram, "mermaid"), "plain")).toEqual(diagram);
  });

  it("is in a file of the version that has it, and a diagram of an older file stays without", () => {
    const old = parseBoard(JSON.stringify({ malzeit: 17, objects: [diagram] }));
    expect(old).toMatchObject({ objects: [diagram] });
    const saved = serializeBoard([{ ...diagram, look: "mermaid" }], () => undefined);
    expect(JSON.parse(saved)).toMatchObject({ malzeit: FORMAT_VERSION, objects: [{ look: "mermaid" }] });
  });
});

describe("what a look sets", () => {
  it("is nothing of Plain's", () => {
    expect(configFor("graph")).toMatchObject({ theme: "base" });
    expect(configFor("graph", "mermaid")).toMatchObject({ theme: "default" });
    expect(configFor("graph", "mermaid")).not.toHaveProperty("themeVariables.mainBkg");
  });

  it("is an outline and a tint of it for a mind map's own colour in Mermaid", () => {
    const own = "---\nconfig:\n  themeVariables:\n    git0: '#374151'\n    cScale1: '#000000'\n---\nmindmap\n  a";
    expect(lookTheme("mermaid", own).variables).toMatchObject({ lineColor: "#374151", mindmapSectionBorder1: "#000000", mindmapSectionFill1: "#d6d6d6" });
    expect(lookTheme("mermaid", "mindmap\n  a").variables).not.toHaveProperty("mindmapSectionFill1");
  });

  it("replaces only the square of Mermaid's icons, and only in Board", () => {
    const icon = '<rect width="80" height="80" fill="#087ebf" stroke-width="0"/>';
    const own = '<rect width="90" height="80" fill="#087ebf"/>';
    expect(withIcons(icon + own, "architecture-beta", "board")).toBe(icon.replace("#087ebf", "#1971c2") + own);
    expect(withIcons(icon, "architecture-beta", "mermaid")).toBe(icon);
    expect(withIcons(icon, "flowchart LR", "board")).toBe(icon);
    expect([needsNodeColors("sankey-beta", "board"), needsNodeColors("sankey", "mermaid"), needsNodeColors("graph", "board")]).toEqual([true, false, false]);
  });
});

describe("a mind map's colours as the inspector shows them", () => {
  it("are by branch where the source does not say, but in Plain", () => {
    const by = "---\nconfig:\n  mindmap:\n    colorBy: depth\n---\nmindmap\n  a";
    expect((["board", "mermaid", "plain"] as const).map((l) => shownColors("mindmap\n  a", l))).toEqual(["branch", "branch", "none"]);
    expect((["board", "mermaid", "plain"] as const).map((l) => shownColors(by, l))).toEqual(["depth", "depth", "depth"]);
  });

  it("are the outlines in Mermaid", () => {
    expect(mindmapPalette("mindmap", undefined, "mermaid").slice(0, 2)).toEqual(["#1f2240", "#2dd4bf"]);
    expect(mindmapPalette("mindmap", undefined, "board").slice(0, 2)).toEqual(["#ffc078", "#a5d8ff"]);
  });
});
