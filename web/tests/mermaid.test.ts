import { describe, expect, it } from "vitest";
import { configFor, Diagrams, drawnSize, fitInto, MERMAID_CONFIG, redrawn, worthAsking, withRootAttributes, type MermaidApi } from "../src/engine/mermaid";

// What Mermaid gives back: the root is as wide as its container, its size is the viewBox.
const MERMAID_SVG =
  '<svg id="mermaid-1" width="100%" xmlns="http://www.w3.org/2000/svg" style="max-width: 300px; background-color: white;" viewBox="0 0 300 120" role="graphics-document"><g><rect width="10" height="10" stroke-width="2"/></g></svg>';

describe("drawnSize", () => {
  it("reads the root's viewBox", () => {
    expect(drawnSize(MERMAID_SVG)).toEqual({ width: 300, height: 120 });
    expect(drawnSize('<svg viewBox="-8 -8 100.5,40">')).toEqual({ width: 100.5, height: 40 });
  });

  it("is null without a usable viewBox", () => {
    expect(drawnSize('<svg width="100%">')).toBeNull();
    expect(drawnSize('<svg viewBox="0 0 0 40">')).toBeNull();
    expect(drawnSize('<svg viewBox="0 0 a b">')).toBeNull();
    expect(drawnSize("no svg")).toBeNull();
  });
});

describe("withRootAttributes", () => {
  it("replaces the root's size and place and drops its max-width, and leaves the rest", () => {
    const out = withRootAttributes(MERMAID_SVG, { x: 5, y: 6, width: 300, height: 120 });
    const root = /<svg[^>]*>/.exec(out)![0];
    expect(root).toContain(' x="5" y="6" width="300" height="120"');
    expect(root).not.toContain("100%");
    expect(root).not.toContain("max-width");
    expect(root).toContain("background-color: white;");
    expect(root).toContain('viewBox="0 0 300 120"');
    expect(out).toContain('<rect width="10" height="10" stroke-width="2"/>');
  });
});

describe("fitInto", () => {
  it("fits a drawing into a box of other proportions, centred", () => {
    expect(fitInto({ x: 0, y: 0, w: 600, h: 600 }, 300, 100)).toEqual({ x: 0, y: 200, w: 600, h: 200 });
    expect(fitInto({ x: 10, y: 10, w: 100, h: 400 }, 50, 50)).toEqual({ x: 10, y: 160, w: 100, h: 100 });
  });

  it("fills a box of the same proportions", () => {
    expect(fitInto({ x: 1, y: 2, w: 600, h: 240 }, 300, 120)).toEqual({ x: 1, y: 2, w: 600, h: 240 });
  });
});

describe("worthAsking", () => {
  it("asks about text of more than one word", () => {
    expect(worthAsking("graph TD\nA --> B")).toBe(true);
    expect(worthAsking("  pie  ")).toBe(false);
    expect(worthAsking("timeline")).toBe(false);
  });
});

describe("MERMAID_CONFIG", () => {
  it("loads nothing from outside and runs no scripts", () => {
    expect(MERMAID_CONFIG.securityLevel).toBe("stricter");
    expect(MERMAID_CONFIG.imageLabels).toBe(false);
  });
});

describe("configFor", () => {
  const variables = (source: string) => (configFor(source) as { themeVariables: Record<string, unknown> }).themeVariables;

  it("leaves every other diagram the configuration it had", () => {
    for (const source of ["flowchart LR\n  A --> B", "pie\n  \"mindmap\" : 1", "---\nconfig:\n  mindmap:\n    colorBy: depth\n---\npie"]) expect(configFor(source)).toBe(MERMAID_CONFIG);
  });

  it("rounds the boxes of a mind map more, and gives it colours only when it asks for them", () => {
    expect(variables("mindmap\n  a")).toEqual({ ...MERMAID_CONFIG.themeVariables, radius: 16 });
    for (const front of ["config:\n  mindmap:\n    colorBy: depth", "config:\n  mindmap: {colorBy: branch}"])
      expect(variables(`---\n${front}\n---\nmindmap\n  a`)).toMatchObject({ radius: 16, git0: "#ffc078", cScale1: "#a5d8ff", cScaleLabel1: "#1e1e1e", lineColor: "#1e1e1e" });
  });
});

describe("redrawn", () => {
  it("changes source, size and place together, at the scale the diagram had", () => {
    const drawing = (width: number, height: number) => ({ svg: "", width, height, image: null });
    // Drawn at 100 x 50 and shown twice as large in a box that is too high for it.
    const o = { id: "d", type: "mermaid", x: 10, y: 0, w: 200, h: 140, source: "a" } as const;
    // The root was at (50, 25) and is now at (150, 25): the corner goes 100 to the left.
    expect(redrawn(o, "b", drawing(100, 50), drawing(300, 60), () => ({ x: -100, y: 0 }))).toEqual({ ...o, source: "b", x: -190, y: 20, w: 600, h: 120 });
  });
});

/** A Mermaid that draws "ok ..." sources at the width given after "ok", and fails the rest. */
function fakeMermaid(log: string[] = []): () => Promise<MermaidApi> {
  const api: MermaidApi = {
    async render(_id, text) {
      log.push(text);
      const width = Number(/^ok (\d+)/.exec(text)?.[1]);
      if (!width) throw new Error(`Parse error on line 2: ${text}`);
      return { svg: `<svg width="100%" viewBox="0 0 ${width} 50"><text>${text}</text></svg>` };
    },
    async parse(text) {
      if (!text.startsWith("ok")) throw new Error("not a diagram");
      return {};
    },
    prepare: () => Promise.reject(new Error("not used here")),
  };
  return () => Promise.resolve(api);
}

const noImage = () => Promise.resolve(null);

describe("Diagrams", () => {
  it("is pending until Mermaid has drawn a source, then drawn at the viewBox size", async () => {
    const told: string[] = [];
    const diagrams = new Diagrams((s) => told.push(s), fakeMermaid(), noImage);
    expect(diagrams.state("ok 200")).toEqual({ kind: "pending" });
    const state = await diagrams.whenDone("ok 200");
    expect(state).toMatchObject({ kind: "drawn", drawing: { width: 200, height: 50 } });
    expect(state.kind === "drawn" && state.drawing.svg).toContain('width="200" height="50"');
    expect(diagrams.state("ok 200")).toBe(state);
    expect(told).toEqual(["ok 200"]);
  });

  it("keeps Mermaid's message for a source it cannot draw", async () => {
    const diagrams = new Diagrams(() => {}, fakeMermaid(), noImage);
    expect(await diagrams.whenDone("broken")).toEqual({ kind: "failed", error: "Parse error on line 2: broken" });
  });

  it("asks Mermaid once per source, one source at a time, in order", async () => {
    const log: string[] = [];
    const diagrams = new Diagrams(() => {}, fakeMermaid(log), noImage);
    diagrams.state("ok 1");
    diagrams.state("ok 2");
    diagrams.state("ok 1");
    await diagrams.whenDone("ok 2");
    expect(log).toEqual(["ok 1", "ok 2"]);
  });

  it("forgets sources it is told to drop, and draws them again when asked", async () => {
    const log: string[] = [];
    const diagrams = new Diagrams(() => {}, fakeMermaid(log), noImage);
    await diagrams.whenDone("ok 1");
    await diagrams.whenDone("ok 2");
    diagrams.keepOnly([{ source: "ok 2", look: "plain" }]);
    expect(diagrams.state("ok 2").kind).toBe("drawn");
    expect(diagrams.state("ok 1").kind).toBe("pending");
    await diagrams.whenDone("ok 1");
    expect(log).toEqual(["ok 1", "ok 2", "ok 1"]);
  });

  it("draws a source once in each look, and keeps them apart", async () => {
    const log: string[] = [];
    const told: string[] = [];
    const diagrams = new Diagrams((_, look) => told.push(look), fakeMermaid(log), noImage);
    await diagrams.whenDone("ok 1");
    await diagrams.whenDone("ok 1", "board");
    await diagrams.whenDone("ok 1", "board");
    expect([log, told]).toEqual([["ok 1", "ok 1"], ["plain", "board"]]);
    diagrams.keepOnly([{ source: "ok 1", look: "board" }]);
    expect([diagrams.state("ok 1", "board").kind, diagrams.state("ok 1").kind]).toEqual(["drawn", "pending"]);
  });

  it("calls text a diagram only when it is more than a word and Mermaid parses it", async () => {
    const diagrams = new Diagrams(() => {}, fakeMermaid(), noImage);
    expect(await diagrams.isDiagram("ok fine")).toBe(true);
    expect(await diagrams.isDiagram("okay")).toBe(false);
    expect(await diagrams.isDiagram("graph paper is cheaper")).toBe(false);
  });
});
