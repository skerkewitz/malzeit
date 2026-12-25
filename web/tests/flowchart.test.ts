// A Mermaid flowchart as shapes (flowchart-conversion spec), with the model of the bundled Mermaid and
// places made up here; web/e2e/flowchart.spec.ts measures the drawing.
import mermaid from "mermaid";
import { describe, expect, it } from "vitest";
import type { Look } from "../src/engine/diagramLooks";
import { flowchartObjects, type DrawnFlowchart, type FlowModel } from "../src/engine/flowchart";
import { FLOWCHART_SHAPES } from "../src/engine/flowchartShapes";
import { isFlowchart } from "../src/engine/mindmapSettings";
import { MAX_RADIUS } from "../src/engine/shapes";
import { flowchartNotice } from "../src/ui/flowchartNotice";
import type { ConnectorObject, FrameObject, ShapeObject } from "../src/engine/types";

const measure = (line: string, size: number) => line.length * size * 0.5;
const NAMES: Record<string, string> = { red: "#ff0000", navy: "#000080", gold: "#ffd700", white: "#ffffff" };
const colour = (css: string) => NAMES[css] ?? (/^#[\da-f]{6}$/.test(css) ? css : null);

async function modelOf(source: string): Promise<FlowModel> {
  return ((await mermaid.prepare(source)).parse as unknown as { model: FlowModel }).model;
}

/** Boxes in a row, 200 apart, subgraphs around them, and every arrow along `way`. */
function drawn(model: FlowModel, way?: number[]): DrawnFlowchart {
  const at = new Map(model.vertices.map((v, i) => [v.id, 200 * i]));
  return {
    boxes: new Map(model.vertices.map((v) => [v.id, { x: at.get(v.id)!, y: 0, w: 100, h: 50, text: true }])),
    subgraphs: new Map(model.subgraphs.map((s, i) => [s.id, { x: -50 - i, y: -50 - i, w: 2000, h: 300 }])),
    arrows: new Map(model.edges.map((e) => [e.id, way ?? [(at.get(e.start) ?? 0) + 100, 25, (at.get(e.end) ?? 0) - 8, 25]])),
  };
}

async function convert(source: string, { scale = 1, way, look }: { scale?: number; way?: number[]; look?: Look } = {}) {
  const model = await modelOf(source);
  const { objects, losses } = flowchartObjects(model, drawn(model, way), { at: { x: 0, y: 0, scale }, measure, colour, ...(look && { look }) });
  return {
    objects,
    losses,
    shapes: objects.filter((o): o is ShapeObject => o.type === "shape"),
    frames: objects.filter((o): o is FrameObject => o.type === "frame"),
    lines: objects.filter((o): o is ConnectorObject => o.type === "connector"),
  };
}

describe("the look of the diagram", () => {
  const source = "flowchart LR\n A[a] --> B[b]\n style B fill:navy,color:white";
  it("gives its colours to what has no style of its own", async () => {
    const { shapes, lines } = await convert(source, { look: "board" });
    expect(shapes[0]).toMatchObject({ fill: "#d0ebff", color: "#1971c2", textColor: "#1e1e1e" });
    expect(shapes[1]).toMatchObject({ fill: "#000080", color: "#1971c2", textColor: "#ffffff" });
    expect(lines[0].color).toBe("#1e1e1e");
    const mermaids = await convert(source, { look: "mermaid" });
    expect(mermaids.shapes[0]).toMatchObject({ fill: "#f0f1fe", color: "#6a6fdc", textColor: "#1f2240" });
  });

  it("has colours for subgraphs, which frames have not; Plain has none", async () => {
    const grouped = "flowchart LR\n subgraph s\n A\n end";
    expect([...(await convert(grouped, { look: "board" })).losses.leftOut]).toEqual(["colours of subgraphs"]);
    expect([...(await convert(grouped)).losses.leftOut]).toEqual([]);
  });
});

describe("boxes", () => {
  it.each(FLOWCHART_SHAPES)("$open $close is Mermaid's $mermaid", async ({ mermaid: name, open, close }) => {
    expect((await modelOf(`flowchart LR\n A${open}x${close}`)).vertices[0].type).toBe(name);
  });

  it("take the form without a meaning: a stadium is a rectangle with full corners", async () => {
    const [shape] = (await convert("flowchart LR\n A([x])")).shapes;
    expect(shape).toMatchObject({ shape: "rect", radius: MAX_RADIUS, text: "x" });
    expect(shape.meaning).toBeUndefined();
  });

  it("known by name take the same or the nearest shape", async () => {
    const { shapes, losses } = await convert("flowchart LR\n A@{shape: doc}\n B@{shape: lin-cyl}\n C@{shape: bolt}\n D@{shape: diam}");
    expect(shapes.map((s) => s.shape)).toEqual(["document", "cylinder", "rect", "diamond"]);
    expect(losses.nearest).toBe(2);
  });

  it("grow about their middle until no word breaks", async () => {
    const [shape] = (await convert("flowchart LR\n A((Extraordinary))")).shapes;
    expect(shape.w).toBeGreaterThan(100);
    expect([shape.x + shape.w / 2, shape.y + shape.h / 2]).toEqual([expect.closeTo(50), expect.closeTo(25)]);
  });

  it("follow the scale the diagram is shown at", async () => {
    const [shape] = (await convert("flowchart LR\n A[x]", { scale: 2 })).shapes;
    expect(shape).toMatchObject({ w: 200, h: 100, width: 4, textSize: 32 });
  });
});

describe("labels", () => {
  it.each([
    ['"a<br/>b"', "a\nb"],
    ['"&lt;img src=x&gt; <b>two</b>"', "<img src=x> two"],
    ['"List<String> 1 < 2"', "List<String> 1 < 2"],
    ['"#quot;q#quot; #9829;"', '"q" ♥'],
    ['"fa:fa-car Drive"', "Drive"],
    ['"x #copy; y #mdash; z &rarr; #check;"', "x © y — z → ✓"],
    ['"a#nbsp;b #lt;i#gt; #nope; &nope; R&D"', "a b <i> #nope; &nope; R&D"],
  ])("%s", async (label, text) => {
    expect((await convert(`flowchart LR\n A[${label}]`)).shapes[0].text).toBe(text);
  });

  it("have signs of Markdown written as entities as plain signs", async () => {
    const { shapes } = await convert('flowchart LR\n A["`**x** #42;y#ast; 1 #gt; 0`"]\n B["`#num; x`"]');
    expect(shapes.map((s) => s.text)).toEqual(["**x** \\*y\\* 1 > 0", "\\# x"]);
  });

  it("are Markdown only where Mermaid reads Markdown", async () => {
    const { shapes } = await convert('flowchart LR\n A["`**x**`"]\n B["**x**"]');
    expect(shapes.map((s) => [s.text, s.markdown])).toEqual([["**x**", true], ["**x**", undefined]]);
  });
});

describe("colours", () => {
  it("come from the default class, classes and styles, the later over the earlier", async () => {
    const { shapes } = await convert("flowchart LR\n A:::hot\n B\n classDef default fill:#eeeeee\n classDef hot fill:red,stroke-width:3px\n style A stroke-dasharray: 5 5");
    expect(shapes[0]).toMatchObject({ fill: "#ff0000", width: 3, outline: "dashed" });
    expect(shapes[1]).toMatchObject({ fill: "#eeeeee", color: "#1e1e1e" });
  });

  it("are those of the line and of the text, which is white on a dark fill without one", async () => {
    const { shapes, losses } = await convert("flowchart LR\n A\n B\n C\n style A fill:navy,stroke:gold,color:white\n style B stroke:red\n style C fill:navy,stroke:navy");
    expect(shapes.map((s) => s.color)).toEqual(["#ffd700", "#ff0000", "#000080"]);
    expect(shapes.map((s) => s.textColor)).toEqual(["#ffffff", "#1e1e1e", "#ffffff"]);
    expect(losses.oneColour).toBe(0);
  });

  it("are left out for a text like its line, and an arrow has one for both", async () => {
    const { shapes, losses } = await convert("flowchart LR\n A -->|t| B\n style A stroke:red,color:red\n linkStyle 0 stroke:red,color:navy");
    for (const s of shapes) expect(s).not.toHaveProperty("textColor");
    expect(losses.oneColour).toBe(1);
  });

  it("of a line that is none or transparent give a shape without an outline, where a fill or a text is left", async () => {
    const { shapes } = await convert('flowchart LR\n A\n B\n C[" "]\n style A stroke:none\n style B fill:none,stroke:transparent\n style C fill:none,stroke:none');
    expect(shapes.map((s) => [s.fill !== undefined, s.outline])).toEqual([[true, "none"], [false, "none"], [false, undefined]]);
  });

  it("that are none leave the usual ones", async () => {
    const [shape] = (await convert("flowchart LR\n A\n style A fill:nonsense")).shapes;
    expect(shape.fill).toBe("#ffffff");
  });
});

describe("arrows", () => {
  it("keep heads, dash, width and text, and invisible ones are left out", async () => {
    const { lines } = await convert("flowchart LR\n A -.->|t| B\n A ==> B\n A x--x B\n A --o B\n A --- B\n A ~~~ B");
    expect(lines.map((l) => [l.startHead, l.endHead, l.dash, l.width, l.text])).toEqual([
      [undefined, "arrow", "dotted", 2, "t"],
      [undefined, "arrow", undefined, 4, undefined],
      ["cross", "cross", undefined, 2, undefined],
      [undefined, "circle", undefined, 2, undefined],
      [undefined, undefined, undefined, 2, undefined],
    ]);
  });

  it("stick to both boxes just inside their outline", async () => {
    const { lines, shapes } = await convert("flowchart LR\n A --> B");
    expect(lines[0]).toMatchObject({ start: { id: shapes[0].id }, end: { id: shapes[1].id } });
    expect(lines[0].route).toBeUndefined();
    expect(lines[0].start!.fx).toBeCloseTo(1, 1);
    expect(lines[0].end!.fx).toBeCloseTo(0, 1);
  });

  it("that bend are elbows with their turns", async () => {
    const { lines } = await convert("flowchart LR\n A --> B", { way: [100, 25, 170, 25, 170, 40, 192, 40] });
    expect(lines[0].route).toBe("elbow");
    expect(lines[0].legs).toHaveLength(1);
    const [{ axis, t, d }] = lines[0].legs!;
    expect(axis).toBe("x");
    expect(lines[0].x1 + t * (lines[0].x2 - lines[0].x1) + d).toBeCloseTo(170);
  });
});

it("a nested subgraph is a frame after the outer one", async () => {
  const { frames, losses } = await convert("flowchart LR\n subgraph O[Outer]\n subgraph I[Inner]\n A\n end\n end\n style O fill:red");
  expect(frames.map((f) => f.name)).toEqual(["Outer", "Inner"]);
  expect(frames.map((f) => f.frame)).toEqual([undefined, frames[0].id]);
  expect([...losses.leftOut]).toEqual(["colours of subgraphs"]);
});

it("links, pictures and diagrams inside boxes are told", async () => {
  const { losses } = await convert('flowchart LR\n A@{img: "x.png"}\n click A "https://example.com"\n mermaid b["T"] {\n pie\n "a": 1\n }');
  expect([...losses.leftOut].sort()).toEqual(["diagrams inside boxes", "links", "pictures"]);
  expect(losses.nearest).toBe(0);
});

it("the message names what is different, and is none without it", () => {
  const none = { nearest: 0, oneColour: 0, nested: false, leftOut: new Set<never>() };
  expect(flowchartNotice(none)).toBeNull();
  expect(flowchartNotice({ ...none, nearest: 1, leftOut: new Set(["links", "icons"]) })).toBe("1 box took the nearest shape malzeit has. Left out: links, icons.");
});

it("a flowchart is told by its keyword", () => {
  for (const s of ["flowchart LR\n A", "graph TD; A", "---\ntitle: x\n---\n%% c\nflowchart LR"]) expect(isFlowchart(s)).toBe(true);
  for (const s of ["mindmap\n flowchart", "pie", ""]) expect(isFlowchart(s)).toBe(false);
});
