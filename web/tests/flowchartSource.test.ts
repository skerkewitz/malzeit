import { parseFlowchart } from "@mermaid-js/diagram-flowchart/language";
import { describe, expect, it } from "vitest";
import { FLOWCHART_SHAPES } from "../src/engine/flowchartShapes";
import { besideOf } from "../src/engine/beside";
import { flowchartOf, hasFlowchart } from "../src/engine/flowchartSource";
import { labelOf } from "../src/engine/mermaidLabel";
import { HEAD_SHAPES } from "../src/engine/palette";
import { DEFAULT_STYLE, reshaped } from "../src/engine/style";
import { kindOf, MAX_RADIUS, MORE_SHAPES, SHAPE_KINDS, SHAPE_MEANINGS } from "../src/engine/shapes";
import type { BoardObject, ConnectorObject, FrameObject, NoteObject, ShapeEntry, ShapeObject } from "../src/engine/types";
import { leftOutText } from "../src/ui/leftOut";

const measure = (text: string, size: number) => text.length * size * 0.5;
const INK = DEFAULT_STYLE.color;

const box = (id: string, x: number, y: number, more: Partial<ShapeObject> = {}): ShapeObject => ({ id, type: "shape", shape: "rect", x, y, w: 100, h: 60, color: INK, width: 3, text: id, ...more });
const arrow = (id: string, from: string | null, to: string | null, more: Partial<ConnectorObject> = {}): ConnectorObject => ({
  id,
  type: "connector",
  x1: 0,
  y1: 0,
  x2: 10,
  y2: 0,
  color: INK,
  width: 3,
  endHead: "arrow",
  ...(from && { start: { id: from, fx: 1, fy: 0.5 } }),
  ...(to && { end: { id: to, fx: 0, fy: 0.5 } }),
  ...more,
});
const note = (id: string, x: number, y: number, more: Partial<NoteObject> = {}): NoteObject => ({ id, type: "note", x, y, w: 200, h: 200, text: id, color: "#ffec99", ...more });
const frame = (id: string, x: number, y: number, name = id): FrameObject => ({ id, type: "frame", x, y, w: 500, h: 400, name });

const convert = (objects: BoardObject[], ids = objects.map((o) => o.id)) => flowchartOf(objects, ids, measure);
const lines = (objects: BoardObject[], ids?: string[]) => convert(objects, ids)!.source.split("\n");

/** What Mermaid's own parser makes of `source`; fails when it finds anything wrong with it. */
function parsed(source: string) {
  const { model, diagnostics } = parseFlowchart(source);
  expect(diagnostics, source).toEqual([]);
  return model;
}

/** `text` of the parser as Mermaid shows it. */
const shown = (text: string) =>
  text
    .replace(/<br>/g, "\n")
    .replace(/&(?:#(\d+)|(\w+));/g, (all, code, name) => (code ? String.fromCharCode(Number(code)) : ({ quot: '"', lt: "<", amp: "&" }[name as string] ?? all)))
    .trim();

describe("a flowchart", () => {
  it("has the boxes, the arrows and their texts, in reading order", () => {
    const objects = [
      box("c", 400, 5, { text: "Send invoice" }),
      box("b", 200, 0, { shape: "diamond", text: "In stock?" }),
      arrow("2", "b", "c", { text: "yes" }),
      arrow("1", "a", "b"),
      box("a", 0, 10, { text: "Check order" }),
      box("d", 200, 200, { text: "Order more" }),
      arrow("3", "b", "d", { text: "no", dash: "dashed" }),
    ];
    const { source, leftOut } = convert(objects)!;
    expect(source).toBe(
      [
        "flowchart LR",
        '  checkOrder["Check order"]',
        '  inStock{"In stock?"}',
        '  sendInvoice["Send invoice"]',
        '  orderMore["Order more"]',
        "  checkOrder --> inStock",
        '  inStock -->|"yes"| sendInvoice',
        '  inStock -.->|"no"| orderMore',
      ].join("\n"),
    );
    expect(leftOut).toEqual({});
    const model = parsed(source);
    expect(model.vertices.map((v) => [v.id, v.type, v.text])).toEqual([
      ["checkOrder", "square", "Check order"],
      ["inStock", "diamond", "In stock?"],
      ["sendInvoice", "square", "Send invoice"],
      ["orderMore", "square", "Order more"],
    ]);
    expect(model.edges.map((e) => [e.start, e.end, e.type, e.stroke, e.text])).toEqual([
      ["checkOrder", "inStock", "arrow_point", "normal", ""],
      ["inStock", "sendInvoice", "arrow_point", "normal", "yes"],
      ["inStock", "orderMore", "arrow_point", "dotted", "no"],
    ]);
  });

  it("is the same whatever order the objects were selected in", () => {
    const objects = [box("a", 0, 0), box("b", 0, 200), arrow("1", "a", "b")];
    expect(convert(objects, ["1", "b", "a"])).toEqual(convert(objects, ["a", "b", "1"]));
  });

  it("is read in rows, a frame where its first box is", () => {
    const objects: BoardObject[] = [frame("f", 200, 0), box("d", 0, 300, { h: 120 }), box("c", 250, 250, { frame: "f" }), box("b", 250, 90, { frame: "f" }), box("a", 20, 100), box("e", 800, 330)];
    expect(parsed(convert(objects)!.source).vertices.map((v) => v.id)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("goes where most arrows go, and by their lengths at a tie", () => {
    const four = [box("a", 0, 0), box("b", 300, 0), box("c", 0, 200), box("d", 0, 400)];
    expect(lines([...four, arrow("1", "a", "b"), arrow("2", "a", "c"), arrow("3", "c", "d")])[0]).toBe("flowchart TB");
    expect(lines([...four, arrow("1", "b", "a"), arrow("2", "a", "c")])[0]).toBe("flowchart LR");
    expect(lines(four)[0]).toBe("flowchart TB");
  });

  it("is made of the selected objects alone", () => {
    const objects = [box("a", 0, 0), box("b", 300, 0), arrow("1", "a", "b")];
    expect(convert(objects, ["a", "1"])).toMatchObject({ source: 'flowchart TB\n  a["a"]', leftOut: { loose: 1 } });
  });
});

describe("shapes", () => {
  const every: ShapeEntry[] = [...SHAPE_KINDS, ...MORE_SHAPES, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)].map((s) => s.kind);
  const drawn = (kind: ShapeEntry) => reshaped({ ...box("a", 0, 0), shape: kindOf(kind) }, kind) as ShapeObject;
  const typeOf = (o: ShapeObject) => parsed(convert([o])!.source).vertices[0].type;

  it("each entry with brackets of its own comes back as Mermaid's shape", () => {
    for (const { mermaid, entry } of FLOWCHART_SHAPES) expect(typeOf(drawn(entry)), entry).toBe(mermaid);
  });

  it("the others are the nearest Mermaid has", () => {
    const own = new Set(FLOWCHART_SHAPES.map((s) => s.entry));
    expect(Object.fromEntries(every.filter((e) => !own.has(e)).map((e) => [e, typeOf(drawn(e))]))).toEqual({
      square: "square",
      cloud: "ellipse",
      step: "round",
      decision: "diamond",
      person: "round",
      system: "square",
      store: "cylinder",
      document: "doc",
      polygon: "square",
      arc: "square",
    });
  });

  it("a rectangle with round corners is round, and a pill a stadium", () => {
    expect(typeOf(box("a", 0, 0, { radius: 8 }))).toBe("round");
    expect(typeOf(box("a", 0, 0, { radius: [0, 0, 8, 0] }))).toBe("round");
    expect(typeOf(box("a", 0, 0, { radius: 30 }))).toBe("stadium");
    expect(typeOf(box("a", 0, 0, { radius: MAX_RADIUS }))).toBe("stadium");
  });
});

describe("arrows", () => {
  const link = (more: Partial<ConnectorObject>) => {
    const { source } = convert([box("a", 0, 0), box("b", 300, 0), arrow("1", "a", "b", more)])!;
    const [{ start, end, type, stroke }] = parsed(source).edges;
    return `${start} ${type.replace("arrow_", "")} ${stroke} ${end}`;
  };

  it("have the nearest head", () => {
    expect(Object.fromEntries(HEAD_SHAPES.map(({ value }) => [value, link({ endHead: value })]))).toEqual({
      none: "a open normal b",
      arrow: "a point normal b",
      triangle: "a point normal b",
      "hollow-triangle": "a point normal b",
      diamond: "a circle normal b",
      "hollow-diamond": "a circle normal b",
      circle: "a circle normal b",
      bar: "a cross normal b",
      cross: "a cross normal b",
    });
  });

  it("have two heads only when both are the same to Mermaid; the pointed one stays", () => {
    expect(link({ startHead: "arrow", endHead: "triangle" })).toBe("a double_point normal b");
    expect(link({ startHead: "circle", endHead: "diamond" })).toBe("a double_circle normal b");
    expect(link({ startHead: "cross", endHead: "cross", dash: "dotted" })).toBe("a double_cross dotted b");
    expect(link({ startHead: "diamond", endHead: "arrow" })).toBe("a point normal b");
    expect(link({ startHead: "arrow", endHead: "circle" })).toBe("b point normal a");
    expect(link({ startHead: "circle", endHead: "cross" })).toBe("a cross normal b");
  });

  it("with a head only at the start are written the other way round", () => {
    expect(link({ startHead: "arrow", endHead: "none" })).toBe("b point normal a");
  });

  it("are thick at about twice the width of most lines, and dotted when dashed or dotted", () => {
    expect(link({ width: 4 })).toBe("a point normal b");
    expect(link({ width: 6 })).toBe("a point thick b");
    expect(link({ width: 6, endHead: "none" })).toBe("a open thick b");
    expect(link({ width: 6, dash: "dotted" })).toBe("a point dotted b");
    expect(link({ dash: "dashed", endHead: "none" })).toBe("a open dotted b");
  });

  it("can go from a box to itself", () => {
    expect(parsed(convert([box("a", 0, 0), arrow("1", "a", "a")])!.source).edges).toHaveLength(1);
  });
});

describe("texts", () => {
  const NASTY = [
    'say "hello"',
    "a [b] (c) {d} <e> |f|",
    "end",
    "%% not a comment",
    '%%{init: {"theme":"dark"}}%%',
    "a; b --> c",
    "#35; #quot; #1",
    "&amp; &lt; R&D & more",
    "<b>bold</b> <script>alert(1)</script> <br/>",
    "one\ntwo\n\nfour",
    "C:\\new\\table",
    "\\",
    "`code` and `\"",
    "$$x^2$$",
    "🎉 Käse 日本",
    "go direction LR now",
    "direction\tTB",
    'my style: "x"',
    'classDef a: "x" style b: "y"',
    "fa:fa-car",
    "*a* _b_ __c__",
    "- one",
    "1. one",
    '"]\nclick a "javascript:alert(1)"',
    "a@b.example x@{ shape: doc }",
    ":::cls",
  ];
  // Mermaid reads a tab as a blank, and what is left of the lines is trimmed.
  const plain = (text: string) => text.replace(/direction\s+/, "direction ");

  it("come back as they are from boxes, arrows and frames, and add nothing", () => {
    for (const text of NASTY) {
      const { source } = convert([frame("f", 0, 0, text.replace(/\n/g, " ")), box("a", 0, 0, { text, frame: "f" }), box("b", 300, 0), arrow("1", "a", "b", { text })])!;
      const model = parsed(source);
      expect(model.direction).toBe("LR");
      expect(model.vertices.map((v) => shown(v.text)), source).toEqual([plain(text), "b"]);
      expect(model.edges.map((e) => shown(e.text)), source).toEqual([plain(text)]);
      expect(model.subgraphs.map((s) => shown(s.title)), source).toEqual([plain(text.replace(/\n/g, " "))]);
      expect([model.links, model.callbacks, model.classes]).toEqual([[], [], []]);
      expect(model.vertices.every((v) => v.labelType === "string")).toBe(true);
    }
  });

  it("all of them on one board too", () => {
    const { source } = convert(NASTY.map((text, i) => box(`${i}`, 0, i * 100, { text })))!;
    expect(parsed(source).vertices.map((v) => shown(v.text))).toEqual(NASTY.map(plain));
  });

  it("an empty box is an empty box", () => {
    for (const more of [{ text: "" }, { text: "  \n " }]) {
      const { source } = convert([box("a", 0, 0, more)])!;
      expect(source).toBe('flowchart TB\n  box[" "]');
      expect(parsed(source).vertices).toMatchObject([{ id: "box", text: "" }]);
    }
  });

  it("keep the Markdown Mermaid reads", () => {
    expect(labelOf("**bold** and *italic*", true)).toBe('"`**bold** and *italic*`"');
    expect(labelOf("__a__ snake_case a * b _c", true)).toBe('"`**a** snake_case a #42; b #95;c`"');
    expect(labelOf("**a *b***", true)).toBe('"`**a *b***`"');
    expect(labelOf("~~old~~ `x = \"1\"`", true)).toBe('"`<s>old</s> x = #quot;1#quot;`"');
    expect(labelOf("# Title\n- one\n  - two\n1. three\n- [x] four\n- [ ] five", true)).toBe('"`**Title**<br>- one<br>  - two<br>1. three<br>☑ four<br>☐ five`"');
    expect(labelOf("see [the *docs*](https://example.com/a(b)?x=1&amp;y#z)", true)).toBe('"`see [the ](https://example.com/a%28b%29?x=1&amp%3By#z)*[docs](https://example.com/a%28b%29?x=1&amp%3By#z)*`"');
  });

  it("are plain when no Markdown shows in them, or when it is off", () => {
    expect(labelOf("just text", true)).toBe('"just text"');
    expect(labelOf("\\*no star\\*", true)).toBe('"*no star*"');
    expect(labelOf("**as typed**")).toBe('"**as typed**"');
  });

  it("hold the code of a block as text, without its fences", () => {
    expect(labelOf("```sh\n# all\nnpm ci\n```", true)).toBe('"# all<br>npm ci"');
    // Beside Markdown that shows, no line of code may start a heading, a list or a rule.
    expect(labelOf("**Run**\n```\n# all\n  1. a *b*\n- c\n---\n<x>\n```", true)).toBe('"`**Run**<br>#35; all<br>1#46; a #42;b#42;<br>#45; c<br>#45;--<br>#lt;x>`"');
  });

  it("hold a table as typed", () => {
    expect(labelOf("|a|b|\n|-|:-:|\n|1|**2**|", true)).toBe('"|a|b|<br>|-|:-:|<br>|1|**2**|"');
    expect(labelOf("**Plan**\n|a|b|\n|-|-|\n|1|*2*|", true)).toBe('"`**Plan**<br>#124;a|b|<br>#124;-|-|<br>#124;1|#42;2#42;|`"');
  });

  it("of marks and signs together stay one label", () => {
    for (const text of ['**"** `"`', "**a** \\`x\\` ] \"", "*%%{x}%%* direction LR", "- [ ] **`**", '**style: "x"**']) {
      const { source } = convert([box("a", 0, 0, { text, markdown: true }), box("b", 300, 0)])!;
      expect(parsed(source).vertices, source).toMatchObject([{ labelType: "markdown" }, { text: "b" }]);
    }
  });
});

describe("ids", () => {
  const idsOf = (...texts: string[]) => parsed(convert(texts.map((text, i) => box(`${i}`, 0, i * 100, { text })))!.source).vertices.map((v) => v.id);

  it("are made from the words", () => {
    expect(idsOf("Check order", "API gateway", "Is the order complete, or not yet?", "2nd check", "Größe prüfen", "Don't stop", "checkStock", "Pack it\nand label it")).toEqual(["checkOrder", "apiGateway", "isTheOrderCompleteOr", "n2ndCheck", "grossePrufen", "dontStop", "checkStock", "packIt"]);
  });

  it("are each used once, whatever the case", () => {
    expect(idsOf("Pay", "pay", "Pay 2", "PAY")).toEqual(["pay", "pay2", "pay22", "pay3"]);
  });

  it("are never a word of Mermaid's", () => {
    expect(idsOf("End", "graph", "Style", "Class", "click", "call", "href", "Default", "Direction", "subgraph", "interpolate", "linkStyle")).toEqual(
      ["end", "graph", "style", "class", "click", "call", "href", "default", "direction", "subgraph", "interpolate", "linkStyle"].map((w) => `${w}Box`),
    );
  });

  it("have a word of their own without Latin letters", () => {
    expect(idsOf("日本", "🎉", "")).toEqual(["box", "box2", "box3"]);
  });

  it("are made from what Markdown shows", () => {
    expect(lines([box("a", 0, 0, { text: "[Docs](https://example.com) **now**", markdown: true })])[1]).toMatch(/^ {2}docsNow\[/);
  });
});

describe("frames", () => {
  it("are subgraphs with what they hold, and arrows can end at them", () => {
    const objects: BoardObject[] = [frame("f", 0, 0, "Shop"), frame("g", 600, 0, "End"), box("a", 20, 50, { frame: "f" }), box("b", 220, 50, { frame: "f" }), box("c", 620, 50, { frame: "g" }), arrow("1", "a", "b"), arrow("2", "b", "g"), arrow("3", "f", "g")];
    const { source } = convert(objects, ["f", "g", "2", "3"])!;
    expect(source).toBe(
      ["flowchart LR", '  subgraph shop ["Shop"]', '    a["a"]', '    b["b"]', "  end", '  subgraph endFrame ["End"]', '    c["c"]', "  end", "  shop --> endFrame", "  b --> endFrame"].join("\n"),
    );
    const model = parsed(source);
    expect(model.subgraphs.map((s) => [s.id, s.title, s.nodes])).toEqual([["shop", "Shop", ["a", "b"]], ["endFrame", "End", ["c"]]]);
  });

  it("without the frame, its boxes stand alone; an empty frame counts only for an arrow", () => {
    const objects: BoardObject[] = [frame("f", 0, 0), frame("g", 600, 0), box("a", 20, 50, { frame: "f" }), arrow("1", "a", "g")];
    expect(lines(objects, ["a"])).toEqual(["flowchart TB", '  a["a"]']);
    expect(lines(objects, ["f", "g"])).toHaveLength(4);
    expect(lines(objects, ["f", "g", "1"])).toContain('  subgraph g ["g"]');
  });

  it("an arrow between a frame and what is in it is left out", () => {
    const objects: BoardObject[] = [frame("f", 0, 0), box("a", 20, 50, { frame: "f" }), arrow("1", "a", "f")];
    expect(convert(objects)!.leftOut).toEqual({ loose: 1 });
  });
});

describe("what is left out", () => {
  const stroke = (id: string): BoardObject => ({ id, type: "stroke", color: INK, width: 3, points: [0, 0, 5, 5] }) as unknown as BoardObject;

  it("is counted, and a note is a box only at an arrow", () => {
    const objects: BoardObject[] = [box("a", 0, 0), note("n", 300, 0), note("m", 300, 300), arrow("1", "a", "n", { startText: "1", endText: "*" }), arrow("2", "a", null), stroke("s"), { id: "t", type: "text", x: 0, y: 500, text: "t", size: 16, color: INK }];
    const { source, leftOut } = convert(objects)!;
    expect(source.split("\n").slice(1)).toEqual(['  a["a"]', '  n["n"]', "  a --> n", "  style n fill:#ffec99,stroke:#ffec99"]);
    expect(leftOut).toEqual({ ends: 2, note: 1, loose: 1, stroke: 1, text: 1 });
    expect(leftOutText(leftOut)).toBe("The diagram leaves out 1 connector that does not join two boxes, 2 texts at the ends of connectors, 1 note, 1 text and 1 pen stroke.");
    expect(leftOutText({ stroke: 3 })).toBe("The diagram leaves out 3 pen strokes.");
    expect(leftOutText({})).toBeNull();
  });

  it("leaves nothing to convert without a box", () => {
    const objects: BoardObject[] = [note("n", 0, 0), stroke("s"), arrow("1", "n", null), frame("f", 0, 0), box("a", 0, 0)];
    expect(hasFlowchart(objects, ["n", "s", "1", "f"])).toBe(false);
    expect(convert(objects, ["n", "s", "1", "f"])).toBeNull();
    expect(hasFlowchart(objects, ["a"])).toBe(true);
    expect(hasFlowchart([note("n", 0, 0), note("m", 300, 0), arrow("1", "n", "m")], ["n", "m", "1"])).toBe(true);
  });
});

describe("colours", () => {
  it("go along where they differ from black on white", () => {
    const objects: BoardObject[] = [
      box("a", 0, 0, { fill: "#ffffff" }),
      box("b", 200, 0, { fill: "#ffe3e380", color: "#e03131" }),
      note("n", 400, 0, { color: "#1e1e1e" }),
      arrow("1", "a", "b", { color: "#e03131" }),
      arrow("2", "b", "n"),
      arrow("3", "n", "a", { color: "#e03131" }),
    ];
    const { source } = convert(objects)!;
    expect(source.split("\n").slice(-3)).toEqual(["  style b fill:#ffe3e380,stroke:#e03131,color:#e03131", "  style n fill:#1e1e1e,stroke:#1e1e1e,color:#ffffff", "  linkStyle 0,2 stroke:#e03131,color:#e03131"]);
    const model = parsed(source);
    expect(model.vertices.map((v) => v.styles)).toEqual([[], ["fill:#ffe3e380", "stroke:#e03131", "color:#e03131"], ["fill:#1e1e1e", "stroke:#1e1e1e", "color:#ffffff"]]);
    expect(model.edges.map((e) => e.style?.[0])).toEqual(["stroke:#e03131", undefined, "stroke:#e03131"]);
  });

  it("of a text go along where it has its own", () => {
    const { source } = convert([box("a", 0, 0, { fill: "#1971c2", color: "#e03131", textColor: "#ffffff" }), box("b", 200, 0, { color: "#e03131", textColor: INK })])!;
    expect(source.split("\n").slice(-2)).toEqual(["  style a fill:#1971c2,stroke:#e03131,color:#ffffff", "  style b fill:#ffffff,stroke:#e03131"]);
  });
});

describe("besideOf", () => {
  const from = { x: 0, y: 0, w: 100, h: 100 };
  it("takes the first free side: right, below, left, above", () => {
    const right = { x: 150, y: 0, w: 50, h: 50 };
    const below = { x: 0, y: 150, w: 50, h: 50 };
    const left = { x: -150, y: 0, w: 50, h: 50 };
    const above = { x: 0, y: -130, w: 50, h: 50 };
    const at = (...others: (typeof from)[]) => besideOf(from, 200, 60, [from, ...others]);
    expect(at()).toEqual({ x: 160, y: 20, w: 200, h: 60 });
    expect(at(right)).toMatchObject({ x: -50, y: 160 });
    expect(at(right, below)).toMatchObject({ x: -260, y: 20 });
    expect(at(right, below, left)).toMatchObject({ x: -50, y: -120 });
    expect(at(right, below, left, above)).toMatchObject({ x: 160, y: 20 });
    // A frame around the shapes does not count.
    expect(at({ x: -50, y: -50, w: 600, h: 600 })).toMatchObject({ x: 160 });
  });
});

describe("boxes without an outline", () => {
  it("have their fill and no line in the source, and none of both with a text alone", () => {
    const objects = [box("a", 0, 0, { outline: "none", fill: "#a5d8ff" }), box("b", 200, 0, { outline: "none" }), arrow("1", "a", "b")];
    const styles = lines(objects).filter((l) => l.includes("style"));
    expect(styles).toEqual(["  style a fill:#a5d8ff,stroke:none", "  style b fill:none,stroke:none"]);
    parsed(convert(objects)!.source);
  });

  it("do not count for the usual width, which says what a thick arrow is", () => {
    const wide = (id: string, x: number) => box(id, x, 0, { outline: "none", fill: "#a5d8ff", width: 1 });
    expect(convert([wide("a", 0), wide("b", 200), wide("c", 400), arrow("1", "a", "b"), arrow("2", "b", "c")])!.source).not.toContain("==");
  });
});
