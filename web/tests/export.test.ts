import { describe, expect, it } from "vitest";
import { EXPORT_MARGIN, exportArea, PICTURE_SIDE, pictureArea, pictureScale, pngScale, PNG_MAX_SIDE, toSvg } from "../src/engine/export";
import { HALF_LEADING } from "../src/engine/painter";
import { TITLE_HEIGHT } from "../src/engine/objects/frame";
import { LINE_HEIGHT, type Measure } from "../src/engine/text";
import type { DiagramState } from "../src/engine/mermaid";
import { pictureFrom, toBase64 } from "../src/engine/picture";
import { boundsOf } from "../src/engine/transform";
import type { BoardObject } from "../src/engine/types";
import { pngHeader } from "./pictureBytes";

// Every character is half as wide as the font size; the baseline is 0.8 sizes below the top.
const measure: Measure = (line, size) => line.length * size * 0.5;
const ascent = (size: number) => size * 0.8;

const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 100, y: 50, w: 200, h: 100, color: "#e03131", width: 6 };

const svg = (objects: BoardObject[], background: "white" | "transparent" = "white") => toSvg(objects, measure, ascent, background)!;

describe("a highlighter's stroke (highlighter spec)", () => {
  const mark: BoardObject = { id: "m", type: "stroke", points: [100, 100, 300, 100], color: "#ffeb3b", width: 24, highlight: true };

  it("multiplies in an SVG, also as a dot, and a pen's stroke does not", () => {
    const lines = svg([rect, mark, { ...mark, points: [50, 50] }]).split("\n");
    const at = lines.flatMap((line, i) => (line === '<g style="mix-blend-mode: multiply">' ? [i] : []));
    expect(at.map((i) => [lines[i + 1].slice(0, 8), lines[i + 2]])).toEqual([["<path d=", "</g>"], ["<circle ", "</g>"]]);
    // After the rectangle, where it lies on the board.
    expect(lines.findIndex((line) => line.startsWith("<rect") && line.includes("#e03131"))).toBeLessThan(at[0]);
    const { highlight: _, ...pen } = mark;
    expect(svg([pen])).not.toContain("mix-blend-mode");
  });

  it("takes as much room as a pen's", () => {
    const { highlight: _, ...pen } = mark;
    expect(exportArea([mark], measure)).toEqual(exportArea([pen], measure));
  });
});

describe("exportArea", () => {
  it("widens the bounds by the margin on every side", () => {
    expect(EXPORT_MARGIN).toBe(24);
    expect(exportArea([rect], measure)).toEqual({ x: 73, y: 23, w: 254, h: 154 });
  });

  const box = { x: 100, y: 100, w: 200, h: 60 };
  const eight = "a\nb\nc\nd\ne\nf\ng\nh";
  const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
  const line: BoardObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 400, y2: 0, color: "#1e1e1e", width: 2 };
  const frame: BoardObject = { id: "f", type: "frame", x: 0, y: 0, w: 400, h: 300, name: "Lane" };
  /** How far the area reaches beyond the margin on the left, top, right and bottom of `b`. */
  const beyond = (objects: BoardObject[], b: { x: number; y: number; w: number; h: number }) => {
    const { x, y, w, h } = exportArea(objects, measure)!;
    return [b.x - x, b.y - y, x + w - b.x - b.w, y + h - b.y - b.h].map((v) => Math.round((v - EXPORT_MARGIN) * 100) / 100);
  };

  it("holds the text that runs out of a shape, as typed and with Markdown (issue #376)", () => {
    // Eight lines of 30 in a shape 60 high: 90 more above and below.
    for (const markdown of [{}, { markdown: true as const }]) {
      const shape: BoardObject = { id: "s", type: "shape", shape: "rect", ...box, color: "#1e1e1e", width: 2, text: eight.replace("a", "**a**"), fit: "overflow", ...markdown };
      expect(beyond([shape], box)).toEqual([1, 90, 1, 90]);
      expect(boundsOf([shape], measure)).toEqual(box);
    }
  });

  it("measures the text in the font it is drawn in", () => {
    const wide: Measure = (text, size, style) => text.length * size * (style?.family === "mono" ? 1 : 0.5);
    const shape: BoardObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 20, h: 60, color: "#1e1e1e", width: 2, text: "W", textSize: 100, fit: "overflow" };
    expect(exportArea([shape], wide)!.w).toBeCloseTo(50 + 48);
    expect(exportArea([{ ...shape, font: "mono" }], wide)!.w).toBeCloseTo(100 + 48);
  });

  it("holds the whole width of lines, strokes and dots, and the heads", () => {
    const flat = { x: 0, y: 0, w: 400, h: 0 };
    expect(beyond([{ ...line, width: 50 }], flat)).toEqual([25, 25, 25, 25]);
    expect(beyond([{ id: "p", type: "stroke", points: [0, 0, 400, 0], color: "#1e1e1e", width: 50 }], flat)).toEqual([25, 25, 25, 25]);
    expect(beyond([{ id: "d", type: "stroke", points: [5, 5], color: "#1e1e1e", width: 10 }], { x: 5, y: 5, w: 0, h: 0 })).toEqual([5, 5, 5, 5]);
    const [, top, , bottom] = beyond([{ ...line, width: 24, endHead: "arrow" }], flat);
    expect(top).toBeGreaterThan(24);
    expect(bottom).toBe(top);
  });

  it("holds a text on a connector", () => {
    // Four lines of 20 in the middle of the line.
    expect(beyond([{ ...line, text: "a\nb\nc\nd" }], { x: 0, y: 0, w: 400, h: 0 })).toEqual([1, 40, 1, 40]);
  });

  it("holds the title of a frame where it is drawn", () => {
    expect(beyond([frame], frame)).toEqual([0.5, TITLE_HEIGHT, 0.5, 0.5]);
    expect(exportArea([frame], measure, new Set(["f"]))).toEqual({ x: -24.5, y: -24.5, w: 449, h: 349 });
  });

  it("holds a note's shadow, and no text the note cuts off", () => {
    expect(beyond([note], note)).toEqual([9, 7, 9, 11]);
    const small: BoardObject = { ...note, w: 20, h: 10, text: "x\n".repeat(60) };
    expect(beyond([small], small)).toEqual([9, 7, 9, 11]);
  });

  it("stays the selection's box and the margin for what draws nothing outside it", () => {
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, w: 300, text: "one", size: 20, color: "#1e1e1e" };
    const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 300, h: 200, source: "" };
    for (const o of [text, { ...text, markdown: true as const, text: "**one**" }, diagram]) expect(beyond([o], boundsOf([o], measure)!)).toEqual([0, 0, 0, 0]);
  });

  it("is null for no objects", () => {
    expect(exportArea([], measure)).toBeNull();
    expect(toSvg([], measure, ascent, "white")).toBeNull();
  });
});

describe("pngScale", () => {
  it("is two pixels per unit for a small area", () => {
    expect(pngScale({ x: 0, y: 0, w: 248, h: 148 })).toBe(2);
  });

  it("brings the longer side of a large area to the maximum", () => {
    const scale = pngScale({ x: 0, y: 0, w: 10048, h: 300 });
    expect(10048 * scale).toBeCloseTo(PNG_MAX_SIDE);
  });
});

describe("a picture of the board for an agent", () => {
  const frame: BoardObject = { id: "f", type: "frame", x: 0, y: 0, w: 4000, h: 3000, name: "Lane" };

  it("shows a small board as an export does", () => {
    expect(pictureArea([rect], null, measure)).toEqual(exportArea([rect], measure));
    expect(pictureScale({ x: 0, y: 0, w: 248, h: 148 })).toBe(2);
  });

  it("shows the area asked for, or one frame", () => {
    const area = { x: 5, y: 6, w: 70, h: 80 };
    expect(pictureArea([rect], { area }, measure)).toBe(area);
    expect(pictureArea([rect, { ...frame, w: 200, h: 100 }], { frame: "f" }, measure)).toEqual({ x: -24.5, y: -24 - TITLE_HEIGHT, w: 249, h: 148.5 + TITLE_HEIGHT });
  });

  it("is none for an empty board, a frame that is gone and an object that is no frame", () => {
    expect(pictureArea([], null, measure)).toBeNull();
    expect(pictureArea([rect], { frame: "f" }, measure)).toBeNull();
    expect(pictureArea([rect], { frame: "r" }, measure)).toBeNull();
  });

  it("keeps a large board within the longest side, with room for the title of a frame at its edge", () => {
    const area = pictureArea([frame], null, measure)!;
    const scale = pictureScale(area);
    expect(area.w * scale).toBeCloseTo(PICTURE_SIDE);
    expect((frame.y - area.y) * scale).toBeGreaterThan(TITLE_HEIGHT);
  });
});

describe("toSvg", () => {
  it("is measured in board units over the export area", () => {
    const out = svg([rect]);
    expect(out).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="254" height="154" viewBox="73 23 254 154">/);
    expect(out.trimEnd().endsWith("</svg>")).toBe(true);
  });

  it("fills the area white, or leaves it out when transparent", () => {
    expect(svg([rect])).toContain('<rect x="73" y="23" width="254" height="154" fill="#ffffff"/>');
    expect(svg([rect], "transparent")).not.toContain('fill="#ffffff"');
  });

  it("draws a rectangle with its colour and width", () => {
    expect(svg([rect])).toContain(
      '<rect x="100" y="50" width="200" height="100" fill="none" stroke="#e03131" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    );
  });

  it("draws an ellipse around its centre", () => {
    const out = svg([{ id: "e", type: "shape", shape: "ellipse", x: 0, y: 0, w: 100, h: 50, color: "#1971c2", width: 3 }]);
    expect(out).toContain('<ellipse cx="50" cy="25" rx="50" ry="25" fill="none" stroke="#1971c2" stroke-width="3"');
  });

  it("draws a filled, dashed diamond as a path, with its text as SVG text inside it (board-export spec)", () => {
    const out = svg([{ id: "d", type: "shape", shape: "diamond", x: 0, y: 0, w: 200, h: 100, color: "#1e1e1e", width: 3, fill: "#ffe3e3", outline: "dashed", text: "ok?" }]);
    expect(out).toContain('<path d="M100 0 L200 50 L100 100 L0 50 Z" fill="#ffe3e3" stroke="#1e1e1e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="12 9"/>');
    expect(out).toMatch(/<g fill="#1e1e1e" text-anchor="middle" font-family="[^"]+" font-size="24">/);
    const line = /<text x="([\d.]+)" y="([\d.]+)"[^>]*>ok\?<\/text>/.exec(out)!;
    expect(Number(line[1])).toBe(100);
    // Centred: the line box of 30 starts at 35, the baseline is half a leading and 0.8 sizes lower.
    expect(Number(line[2])).toBeCloseTo(35 + HALF_LEADING * 24 + 19.2, 1);
  });

  it("draws the inner lines of a double-sided box as a second path without a fill", () => {
    const out = svg([{ id: "b", type: "shape", shape: "double-box", x: 0, y: 0, w: 160, h: 80, color: "#1971c2", width: 2, fill: "#d0ebff" }]);
    expect(out).toContain('d="M10 0 L10 80 M150 80 L150 0" fill="none"');
  });

  it("draws a dotted cylinder with the front of its top as a second path", () => {
    const out = svg([{ id: "c", type: "shape", shape: "cylinder", x: 0, y: 0, w: 120, h: 160, color: "#1971c2", width: 2, outline: "dotted" }]);
    expect(out.match(/<path d="M/g)).toHaveLength(2);
    expect(out).toContain('stroke-dasharray="0 4"');
  });

  it("draws a line", () => {
    const out = svg([{ id: "l", type: "connector", x1: 0, y1: 0, x2: 100, y2: 0, color: "#1e1e1e", width: 1.5 }]);
    expect(out).toContain('<path d="M0 0 L100 0" fill="none" stroke="#1e1e1e" stroke-width="1.5"');
  });

  it("draws an arrow with its head", () => {
    const out = svg([{ id: "a", type: "connector", endHead: "arrow", x1: 0, y1: 0, x2: 100, y2: 0, color: "#1971c2", width: 3 }]);
    // Head length 8 + 3 * 3 = 17 at 30 degrees: back 14.72, out 8.5.
    expect(out).toContain('<path d="M0 0 L100 0" fill="none" stroke="#1971c2" stroke-width="3"');
    expect(out).toContain('<path d="M85.28 8.5 L100 0 L85.28 -8.5" fill="none" stroke="#1971c2" stroke-width="3"');
  });

  it("draws a dashed curved connector with a hollow diamond at its start (board-export spec)", () => {
    const out = svg([{ id: "k", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, color: "#1e1e1e", width: 3, route: "curve", bend: 60, dash: "dashed", startHead: "hollow-diamond" }]);
    const paths = out.match(/<path [^>]*>/g) ?? [];
    expect(paths).toHaveLength(2);
    expect(paths[0]).toContain('stroke-dasharray="12 9"');
    expect(paths[0]!.match(/L/g)!.length).toBeGreaterThan(10);
    expect(paths[1]).toMatch(/Z" fill="none"/);
  });

  it("draws a stroke along the board's curve", () => {
    const out = svg([{ id: "s", type: "stroke", points: [0, 0, 10, 0, 10, 10], color: "#2f9e44", width: 3 }]);
    expect(out).toContain('<path d="M0 0 L5 0 Q10 0 10 5 L10 10" fill="none" stroke="#2f9e44" stroke-width="3"');
  });

  it("draws a see-through arrow opaque in one group, so that its head and line do not add up", () => {
    const out = svg([{ id: "a", type: "connector", x1: 0, y1: 0, x2: 100, y2: 0, color: "#7048e880", width: 6, endHead: "triangle", text: "calls" }]);
    const group = /<g opacity="0\.5">([\s\S]*)<\/g>\n<\/svg>/.exec(out)![1];
    expect(group.match(/<path /g)).toHaveLength(2);
    expect(group).toContain('stroke="#7048e8"');
    expect(group).toContain(">calls</text>");
    expect(out).not.toMatch(/7048e880|(stroke|fill)-opacity/);
  });

  it("gives the fill and the line of a shape their own opacity", () => {
    const shape = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 50, width: 3 } as const;
    expect(svg([{ ...shape, color: "#1e1e1e", fill: "#1971c240" }])).toContain('<rect x="0" y="0" width="100" height="50" fill="#1971c2" fill-opacity="0.25" stroke="#1e1e1e"');
    expect(svg([{ ...shape, color: "#1e1e1e80", fill: "#ffe3e3" }])).toContain(
      '<rect x="0" y="0" width="100" height="50" fill="#ffe3e3"/>\n<rect x="0" y="0" width="100" height="50" fill="none" stroke="#1e1e1e" stroke-opacity="0.5"',
    );
  });

  it("writes white on a dark note, and keeps the shadow from under a see-through one", () => {
    const note = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "Login" } as const;
    expect(svg([{ ...note, color: "#5f3dc4" }])).toContain('<g fill="#ffffff" text-anchor="middle"');
    const out = svg([{ ...note, color: "#5f3dc433" }]);
    expect(out).toContain('<g fill="#1e1e1e" text-anchor="middle"');
    expect(out).toContain('operator="out"');
    expect(out).toContain('<rect x="0" y="0" width="200" height="200" fill="#5f3dc4" fill-opacity="0.2"/>');
  });

  it("draws a dot as a circle", () => {
    const out = svg([{ id: "d", type: "stroke", points: [5, 5, 5, 5], color: "#1e1e1e", width: 6 }]);
    expect(out).toContain('<circle cx="5" cy="5" r="3" fill="#1e1e1e"/>');
  });

  it("writes a text as one text element per line, at the baseline", () => {
    const out = svg([{ id: "t", type: "text", x: 10, y: 20, text: "one\ntwo", size: 20, color: "#e03131" }]);
    const base = 20 + HALF_LEADING * 20 + 16;
    expect(out).toContain('<g fill="#e03131" font-family="system-ui, sans-serif" font-size="20">');
    expect(out).toContain(`<text x="10" y="${base}" xml:space="preserve" style="white-space: pre">one</text>`);
    expect(out).toContain(`<text x="10" y="${base + LINE_HEIGHT * 20}" xml:space="preserve" style="white-space: pre">two</text>`);
  });

  it("keeps spaces and escapes markup", () => {
    const out = svg([{ id: "t", type: "text", x: 0, y: 0, text: 'a  <b> & "c"\u0001', size: 16, color: "#1e1e1e" }]);
    expect(out).toContain('>a  &lt;b&gt; &amp; "c"</text>');
  });

  it("draws a note with its shadow and its text centred inside a clip", () => {
    const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "Login service", color: "#fcc2d7" };
    const out = svg([note]);
    expect(out).toContain('<filter id="note-shadow"');
    expect(out).toContain('<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.18"/>');
    expect(out).toContain('<clipPath id="note-clip-1"><rect x="0" y="0" width="200" height="200"/></clipPath>');
    expect(out).toContain('<rect x="0" y="0" width="200" height="200" fill="#fcc2d7" filter="url(#note-shadow)"/>');
    expect(out).toMatch(/<g fill="#1e1e1e" text-anchor="middle" clip-path="url\(#note-clip-1\)" font-family="system-ui, sans-serif" font-size="[\d.]+">/);
    // The text runs past 168 units at size 32, so it is wrapped onto two lines.
    expect(out).toMatch(/<text x="100" y="[\d.]+"[^>]*>Login<\/text>/);
    expect(out).toMatch(/<text x="100" y="[\d.]+"[^>]*>service<\/text>/);
    for (const [, y] of out.matchAll(/<text x="100" y="([\d.]+)"/g)) {
      expect(Number(y)).toBeGreaterThan(0);
      expect(Number(y)).toBeLessThan(200);
    }
  });

  it("writes the formatted text of a Markdown note, aligned left, without the marks (formatted-text spec)", () => {
    const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "# Plan\n**ship** *it* `now`\n- [x] done", color: "#ffec99", markdown: true };
    const out = svg([note]);
    expect(out).toMatch(/<g fill="#1e1e1e" clip-path="url\(#note-clip-1\)" font-family="system-ui, sans-serif">/);
    expect(out).toMatch(/<text x="16" y="[\d.]+" font-size="[\d.]+" font-weight="bold"[^>]*>Plan<\/text>/);
    expect(out).toMatch(/font-weight="bold"[^>]*>ship<\/text>/);
    expect(out).toMatch(/font-style="italic"[^>]*>it<\/text>/);
    expect(out).toMatch(/font-family="ui-monospace[^"]*"[^>]*>now<\/text>/);
    expect(out).not.toContain("**");
    expect(out).not.toContain("[x]");
    // The ticked box is drawn: a closed square and its tick.
    expect(out.match(/<path d="M[^"]*Z"/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps a link in a Markdown note a link, and an address not allowed as text (board-export spec, \"Links in an SVG\")", () => {
    const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 300, h: 200, text: '[plan](https://example.com/a?b=1&c="2")\n[x](javascript:alert(1))', color: "#ffec99", markdown: true };
    const out = svg([note]);
    expect(out).toMatch(/<a href="https:\/\/example.com\/a\?b=1&amp;c=%222%22" target="_blank" rel="noopener noreferrer"><text [^>]*>plan<\/text><\/a>/);
    expect(out).not.toContain('href="javascript');
    expect(out.match(/<a /g)).toHaveLength(1);
  });

  it("writes a Markdown shape's text formatted, centred and not cut, and a text's from its left (board-export spec)", () => {
    const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100, color: "#e03131", width: 3, text: "**API**", markdown: true };
    const text: BoardObject = { id: "t", type: "text", x: 300, y: 0, text: "**a** b", size: 24, color: "#1e1e1e", markdown: true };
    const out = svg([rect, text]);
    expect(out).toMatch(/<text x="100" y="[\d.]+" font-size="24" text-anchor="middle" font-weight="bold"[^>]*>API<\/text>/);
    expect(out).toMatch(/<text x="300" y="[\d.]+" font-size="24" font-weight="bold"[^>]*>a<\/text>/);
    expect(out).not.toContain("clip-path");
    expect(out).not.toContain("*");
  });

  it("writes a shape and a text without marks the same with Markdown on or off", () => {
    const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 120, h: 60, color: "#1e1e1e", width: 3, text: "one two three\nfour_five * six" };
    const text: BoardObject = { id: "t", type: "text", x: 300, y: 0, text: "  a b\nc", size: 24, color: "#1e1e1e" };
    expect(svg([{ ...rect, markdown: true }, { ...text, markdown: true }])).toBe(svg([rect, text]));
  });

  it("keeps a plain note's marks as typed in an export", () => {
    const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "**a**", color: "#ffec99" };
    expect(svg([note])).toContain(">**a**</text>");
  });

  it("gives every note its own clip, and an empty note no text", () => {
    const a: BoardObject = { id: "a", type: "note", x: 0, y: 0, w: 200, h: 200, text: "A", color: "#ffec99" };
    const b: BoardObject = { id: "b", type: "note", x: 300, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
    const c: BoardObject = { id: "c", type: "note", x: 600, y: 0, w: 200, h: 200, text: "C", color: "#ffec99" };
    const out = svg([a, b, c]);
    expect(out.match(/<filter /g)).toHaveLength(1);
    expect(out).toContain('id="note-clip-1"');
    expect(out).not.toContain('id="note-clip-2"');
    expect(out).toContain('id="note-clip-3"');
    expect(out.match(/<text /g)).toHaveLength(2);
  });

  describe("a diagram", () => {
    const diagram: BoardObject = { id: "m", type: "mermaid", x: 100, y: 0, w: 600, h: 600, source: "graph TD" };
    const drawing = { svg: '<svg width="300" height="100" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><text>Start</text></svg>', width: 300, height: 100, image: null };
    const withLook = (state: DiagramState) => toSvg([diagram], measure, ascent, "white", () => state)!;

    it("nests Mermaid's drawing fitted into the diagram's box, its labels as text", () => {
      const out = withLook({ kind: "drawn", drawing });
      expect(out).toContain('<svg x="100" y="200" width="600" height="200" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100"><text>Start</text></svg>');
    });

    it("draws a grey box while it is not drawn, with the words when it failed", () => {
      const pending = withLook({ kind: "pending" });
      expect(pending).toContain('<rect x="100" y="0" width="600" height="600" fill="#f1f3f5"/>');
      expect(pending).not.toContain("Mermaid error");
      expect(withLook({ kind: "failed", error: "Parse error" })).toMatch(/<text x="400" y="300"[^>]*>Mermaid error<\/text>/);
    });
  });

  describe("an image", () => {
    const png = pictureFrom(pngHeader(400, 300, 20))!;
    const image: BoardObject = { id: "i", type: "image", x: 100, y: 50, w: 200, h: 150, picture: png.name };

    it("holds its picture as a data URL, scaled to the image's box", () => {
      const out = toSvg([image], measure, ascent, "white", undefined, (name) => (name === png.name ? png : undefined))!;
      expect(out).toContain(
        `<svg x="100" y="50" width="200" height="150" overflow="hidden"><image x="0" y="0" width="200" height="150" preserveAspectRatio="none" xlink:href="data:image/png;base64,${toBase64(png.bytes)}"/></svg>`,
      );
      expect(out).toContain('xmlns:xlink="http://www.w3.org/1999/xlink"');
    });

    it("shows the picture as the image does in Fit and Crop, cut off at the box", () => {
      const pictured = (o: BoardObject) => toSvg([o], measure, ascent, "white", undefined, () => png)!;
      expect(pictured({ ...image, h: 200, fit: "fit" } as BoardObject)).toContain('<image x="0" y="25" width="200" height="150"');
      const cropped = { ...image, fit: "crop", crop: { x: -50, y: -10, w: 400, h: 300 } } as BoardObject;
      expect(pictured(cropped)).toContain('<image x="-50" y="-10" width="400" height="300"');
    });

    it("is a grey box when its picture is not there", () => {
      const out = toSvg([image], measure, ascent, "white")!;
      expect(out).toContain('<rect x="100" y="50" width="200" height="150" fill="#f1f3f5"/>');
      expect(out).not.toContain("<image");
    });

    it("needs no xlink namespace on a board without images", () => {
      expect(svg([rect])).not.toContain("xmlns:xlink");
    });
  });

    it("keeps the drawing order", () => {
    const ellipse: BoardObject = { id: "e", type: "shape", shape: "ellipse", x: 0, y: 0, w: 10, h: 10, color: "#1971c2", width: 3 };
    const out = svg([ellipse, rect]);
    expect(out.indexOf("<ellipse")).toBeLessThan(out.indexOf('<rect x="100"'));
  });
});

describe("links on the board in an SVG (board-export spec, 'Links on the board in an SVG')", () => {
  const id = "3f2a91bc-5d1e-4c07-9a3b-0e6f7d8c9b1a";
  const target: BoardObject = { ...rect, id };
  const from: BoardObject = { id: "n", type: "note", x: 400, y: 0, w: 200, h: 200, text: "[there](#3f2a91bc)", color: "#ffec99", markdown: true };
  const holds = (out: string) => out.split(`<g id="object-${id}">`)[1]?.split("</g>")[0];

  it("lead to the element that holds the object, whichever is drawn first", () => {
    for (const objects of [[target, from], [from, target]]) {
      const out = svg(objects);
      expect(out).toMatch(new RegExp(`<a href="#object-${id}"><text [^>]*>there</text></a>`));
      expect(holds(out)).toContain("#e03131");
      expect(out.match(/<g[ >]/g)!.length).toBe(out.match(/<\/g>/g)!.length);
    }
    expect(svg([target])).not.toContain("object-");
  });

  it("are text where the object is not in it, faint and dashed only when it is not on the board either", () => {
    const part = toSvg([from], measure, ascent, "white", undefined, undefined, undefined, () => false)!;
    expect(part).toContain(">there</text>");
    expect(part).not.toContain("<a ");
    expect(part).not.toContain("stroke-dasharray");
    const dead = svg([from]);
    expect(dead).not.toContain("<a ");
    expect(dead).toMatch(/fill-opacity="0.5"[^>]*>there</);
    expect(dead).toContain("stroke-dasharray");
  });
});
