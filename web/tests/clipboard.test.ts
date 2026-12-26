import { describe, expect, it } from "vitest";
import { copiesAt, DUPLICATE_GAP, duplicatesOf, fromHtml, toClipboard } from "../src/engine/clipboard";
import { FORMAT_VERSION } from "../src/engine/format";
import { pictureFrom } from "../src/engine/picture";
import type { Measure } from "../src/engine/text";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { pngHeader } from "./pictureBytes";

const measure: Measure = (line, size) => line.length * size * 0.5;
const c = { color: "#1e1e1e", width: 3 };
const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
const other: BoardObject = { id: "o", type: "shape", shape: "ellipse", x: 500, y: 0, w: 100, h: 50, ...c };
const arrow: ConnectorObject = { id: "a", type: "connector", endHead: "arrow", x1: 100, y1: 25, x2: 500, y2: 25, ...c, start: { id: "r", fx: 1, fy: 0.5 }, end: { id: "o", fx: 0, fy: 0.5 } };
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

  it("writes the texts of a connector from its start to its end (clipboard spec, 'Copy a labelled arrow into a chat')", () => {
    expect(toClipboard([{ ...arrow, text: "reads", startText: "1", endText: "n" }]).text).toBe("1\nreads\nn");
    expect(toClipboard([{ ...arrow, endText: "n" }, arrow]).text).toBe("n");
  });

  it("writes the texts of shapes as plain text, and nothing for a shape without text (clipboard spec, 'Copy labelled shapes into a chat')", () => {
    const api: BoardObject = { ...(rect as ShapeObject), id: "a1", text: "API" };
    const ok: BoardObject = { ...(rect as ShapeObject), id: "d", shape: "diamond", text: "ok?" };
    expect(toClipboard([api, ok, other]).text).toBe("API\nok?");
  });

  it("carries the objects as a file of this version holds them, strokes compact (ADR-6HRH9KN6)", () => {
    const payload = (objects: BoardObject[]) => JSON.parse(decodeURIComponent(/data-malzeit="([^"]*)"/.exec(toClipboard(objects).html)![1]));
    expect(payload([rect])).toEqual({ malzeit: FORMAT_VERSION, objects: [rect] });
    expect(payload([stroke]).objects[0].points).toEqual(expect.any(String));
    // On one line, unlike a file (ADR-6J683VJX).
    expect(decodeURIComponent(toClipboard([rect, stroke]).html)).not.toContain("\n");
    const cloud: BoardObject = { ...(rect as ShapeObject), shape: "cloud", fill: "#d0ebff" };
    expect(fromHtml(toClipboard([cloud]).html)?.objects).toEqual([cloud]);
  });

  it("takes what an older malzeit copied", () => {
    const old = { id: "r", type: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
    expect(fromHtml(html({ malzeit: 1, objects: [old, stroke] }))?.objects).toEqual([rect, stroke]);
  });

  it("writes the source of a diagram as plain text, between the texts in board order", () => {
    const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 100, h: 50, source: "graph TD\n  A --> B" };
    expect(toClipboard([one, diagram, two]).text).toBe("one\ngraph TD\n  A --> B\ntwo <b>");
  });

  it("writes HTML that shows the texts and carries the objects", () => {
    const { html } = toClipboard([one, two]);
    expect(html).toContain("one<br>two &lt;b&gt;");
    expect(fromHtml(html)).toEqual({ objects: [one, two], pictures: [] });
  });

  it("round-trips every object type, bindings included", () => {
    const all = [stroke, rect, other, arrow, one, two];
    expect(fromHtml(toClipboard(all).html)).toEqual({ objects: all, pictures: [] });
  });
});

describe("fromHtml", () => {
  it("finds the payload in the HTML a browser hands back", () => {
    const wrapped = `<html><body><!--StartFragment-->${toClipboard([rect]).html}<!--EndFragment--></body></html>`;
    expect(fromHtml(wrapped)?.objects).toEqual([rect]);
  });

  it("refuses HTML without a payload, a broken one, or one of another version", () => {
    expect(fromHtml("<p>hello</p>")).toBeNull();
    expect(fromHtml('<div data-malzeit="%7Bbroken">')).toBeNull();
    expect(fromHtml(html({ malzeit: FORMAT_VERSION + 1, objects: [rect] }))).toBeNull();
    expect(fromHtml(html({ malzeit: 1, objects: [] }))).toBeNull();
  });

  it("refuses the whole payload when one object fails the check", () => {
    for (const bad of [
      { ...rect, x: "1" },
      { ...rect, w: -5 },
      { ...rect, color: "javascript:alert(1)" },
      { ...one, color: "teal" },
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
    const [clean] = fromHtml(html({ malzeit: 1, objects: [{ ...rect, onclick: "x", source: "y" }] }))!.objects;
    expect(clean).toEqual(rect);
  });
});

describe("pictures on the clipboard", () => {
  const png = pictureFrom(pngHeader(800, 450, 50))!;
  const image: BoardObject = { id: "i", type: "image", x: 0, y: 0, w: 800, h: 450, picture: png.name };

  it("carry the picture of a copied image once, as a file does", () => {
    const copy = { ...image, id: "i2" };
    const content = fromHtml(toClipboard([image, copy, rect], (name) => (name === png.name ? png : undefined)).html);
    expect(content).toEqual({ objects: [image, copy, rect], pictures: [png] });
  });

  it("add no line to the plain text (clipboard spec, 'An image in the copy')", () => {
    expect(toClipboard([one, image], (name) => (name === png.name ? png : undefined)).text).toBe("one");
  });

  it("accept a payload of version 2 and refuse one whose picture is missing", () => {
    expect(fromHtml(html({ malzeit: 2, objects: [rect] }))?.objects).toEqual([rect]);
    expect(fromHtml(html({ malzeit: 2, objects: [image], images: {} }))).toBeNull();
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
    const [r, a] = copiesAt([rect, arrow], 0, 0, measure) as [BoardObject, ConnectorObject];
    expect(a.start).toEqual({ id: r.id, fx: 1, fy: 0.5 });
    expect(a.end).toBeUndefined();
  });
});

describe("duplicatesOf (clipboard spec, 'Duplicate')", () => {
  it("places the copies 40 units to the right of the objects' bounds, level with them", () => {
    const [copy] = duplicatesOf([rect], measure);
    expect(DUPLICATE_GAP).toBe(40);
    expect(copy.id).not.toBe("r");
    expect(copy).toMatchObject({ type: "shape", x: 140, y: 0, w: 100, h: 50 });
  });

  it("makes a row when the copies are duplicated again", () => {
    const [first] = duplicatesOf([rect], measure);
    const [second] = duplicatesOf([first], measure);
    expect(second).toMatchObject({ x: 280, y: 0 });
  });

  it("moves several objects as one, keeping the bindings between the copies only", () => {
    const [r, o, a] = duplicatesOf([rect, other, arrow], measure) as [BoardObject, BoardObject, ConnectorObject];
    // Bounds 0..600: the copies start at 640.
    expect(r).toMatchObject({ x: 640, y: 0 });
    expect(o).toMatchObject({ x: 1140, y: 0 });
    expect(a.start?.id).toBe(r.id);
    expect(a.end?.id).toBe(o.id);
    const [lone] = duplicatesOf([arrow], measure) as [ConnectorObject];
    expect(lone.start).toBeUndefined();
    expect(lone.end).toBeUndefined();
  });

  it("gives an image's copy the same picture", () => {
    const image: BoardObject = { id: "i", type: "image", x: 0, y: 0, w: 80, h: 60, picture: "sha256-abc" };
    const [copy] = duplicatesOf([image], measure);
    expect(copy).toMatchObject({ type: "image", x: 120, picture: "sha256-abc" });
  });

  it("makes nothing of nothing", () => {
    expect(duplicatesOf([], measure)).toEqual([]);
  });
});

describe("links between copies (clipboard spec, 'Copies keep their links')", () => {
  it("lead to the copy of what was copied with them, and else to the original", () => {
    const target: BoardObject = { ...rect, id: "3f2a91bc-5d1e-4c07-9a3b-0e6f7d8c9b1a" };
    const from: BoardObject = { ...one, text: "[r](#3f2a91bc)", markdown: true } as BoardObject;
    const [a, b] = copiesAt([from, target], 0, 0, measure) as [{ text: string }, BoardObject];
    expect(a.text).toBe(`[r](#${b.id.slice(0, 8)})`);
    expect(b.id).not.toBe(target.id);
    expect(copiesAt([from], 0, 0, measure)[0]).toMatchObject({ text: "[r](#3f2a91bc)" });
  });
});
