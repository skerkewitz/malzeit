import { describe, expect, it } from "vitest";
import { copiesAt, fromHtml, toClipboard } from "../src/engine/clipboard";
import type { Measure } from "../src/engine/text";
import type { BoardObject, LineObject } from "../src/engine/types";

const measure: Measure = (line, size) => line.length * size * 0.5;
const c = { color: "#1e1e1e", width: 3 };
const rect: BoardObject = { id: "r", type: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
const other: BoardObject = { id: "o", type: "ellipse", x: 500, y: 0, w: 100, h: 50, ...c };
const arrow: LineObject = { id: "a", type: "arrow", x1: 100, y1: 25, x2: 500, y2: 25, ...c, start: { id: "r", fx: 1, fy: 0.5 }, end: { id: "o", fx: 0, fy: 0.5 } };
const one: BoardObject = { id: "n1", type: "note", x: 0, y: 100, w: 200, h: 200, text: "one", color: "#ffec99" };
const two: BoardObject = { id: "t", type: "text", x: 0, y: 400, text: "two <b>", size: 24, color: "#e03131" };
const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 10, 10], ...c };

/** The HTML a payload of `data` would be pasted as. */
function html(data: unknown): string {
  return `<meta charset="utf-8"><div data-malzeit="${encodeURIComponent(JSON.stringify(data))}">x</div>`;
}

describe("toClipboard", () => {
  it("writes the texts of texts and notes as plain text, one per line", () => {
    expect(toClipboard([rect, one, stroke, two]).text).toBe("one\ntwo <b>");
    expect(toClipboard([rect]).text).toBe("");
  });

  it("writes the source of a diagram as plain text, between the texts in board order", () => {
    const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 100, h: 50, source: "graph TD\n  A --> B" };
    expect(toClipboard([one, diagram, two]).text).toBe("one\ngraph TD\n  A --> B\ntwo <b>");
  });

  it("writes HTML that shows the texts and carries the objects", () => {
    const { html } = toClipboard([one, two]);
    expect(html).toContain("one<br>two &lt;b&gt;");
    expect(fromHtml(html)).toEqual([one, two]);
  });

  it("round-trips every object type, bindings included", () => {
    const all = [stroke, rect, other, arrow, one, two];
    expect(fromHtml(toClipboard(all).html)).toEqual(all);
  });
});

describe("fromHtml", () => {
  it("finds the payload in the HTML a browser hands back", () => {
    const wrapped = `<html><body><!--StartFragment-->${toClipboard([rect]).html}<!--EndFragment--></body></html>`;
    expect(fromHtml(wrapped)).toEqual([rect]);
  });

  it("refuses HTML without a payload, a broken one, or one of another version", () => {
    expect(fromHtml("<p>hello</p>")).toBeNull();
    expect(fromHtml('<div data-malzeit="%7Bbroken">')).toBeNull();
    expect(fromHtml(html({ malzeit: 2, objects: [rect] }))).toBeNull();
    expect(fromHtml(html({ malzeit: 1, objects: [] }))).toBeNull();
  });

  it("refuses the whole payload when one object fails the check", () => {
    for (const bad of [
      { ...rect, x: "1" },
      { ...rect, w: -5 },
      { ...rect, color: "javascript:alert(1)" },
      { ...one, color: "#1e1e1e" },
      { ...stroke, points: [0, 0, 1] },
      { ...stroke, points: [0, 0, 1, null] },
      { ...two, size: 0 },
      { ...arrow, start: { id: "r", fx: "1", fy: 0 } },
      { ...rect, type: "script" },
      "rect",
    ]) {
      expect(fromHtml(html({ malzeit: 1, objects: [rect, bad] }))).toBeNull();
    }
  });

  it("keeps only the fields an object has", () => {
    const [clean] = fromHtml(html({ malzeit: 1, objects: [{ ...rect, onclick: "x", text: "y" }] }))!;
    expect(clean).toEqual(rect);
  });
});

describe("copiesAt", () => {
  it("gives new ids and centres the copies on the point", () => {
    const copies = copiesAt([rect, other], 1000, 1000, measure);
    expect(copies.map((o) => o.id)).not.toContain("r");
    expect(new Set(copies.map((o) => o.id)).size).toBe(2);
    // Bounds 0..600 by 0..50, centre (300, 25).
    expect(copies[0]).toMatchObject({ x: 700, y: 975, w: 100, h: 50 });
    expect(copies[1]).toMatchObject({ x: 1200, y: 975 });
  });

  it("keeps bindings between copies and drops the others", () => {
    const [r, a] = copiesAt([rect, arrow], 0, 0, measure) as [BoardObject, LineObject];
    expect(a.start).toEqual({ id: r.id, fx: 1, fy: 0.5 });
    expect(a.end).toBeUndefined();
  });
});
