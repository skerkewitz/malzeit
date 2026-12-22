import { describe, expect, it } from "vitest";
import { deriveConnectors } from "../src/engine/connectors";
import { connectorTexts, placeToWrite, reversedTexts, withConnectorText, withTextAt, type ConnectorLabel } from "../src/engine/connectorText";
import { definitionOf } from "../src/engine/objects";
import { hits } from "../src/engine/hit";
import { toSvg } from "../src/engine/export";
import { bounds } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { measure } from "./fakeToolContext";

const c = { color: "#1e1e1e", width: 3 };
const line: ConnectorObject = { id: "a", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, ...c };
const arrow: ConnectorObject = { ...line, endHead: "arrow" };

const labelsOf = (o: ConnectorObject) => connectorTexts(o, measure).labels;
const label = (o: ConnectorObject, place: ConnectorLabel["place"]) => labelsOf(o).find((l) => l.place === place)!;
const middleOf = ({ box }: ConnectorLabel) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

/** Whether any point of the drawn line lies in the box of `l`. */
function runsThrough(o: ConnectorObject, { box }: ConnectorLabel): boolean {
  return connectorTexts(o, measure).line.some((part) => {
    for (let i = 0; i + 3 < part.length; i += 2) {
      for (let t = 0; t <= 1; t += 0.01) {
        const x = part[i]! + t * (part[i + 2]! - part[i]!);
        const y = part[i + 1]! + t * (part[i + 3]! - part[i + 1]!);
        if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) return true;
      }
    }
    return false;
  });
}

describe("the text on the line (connector-text spec, 'The text on the line lies in a gap')", () => {
  it("leaves the line whole without a text", () => {
    expect(connectorTexts(line, measure)).toMatchObject({ labels: [], line: [[0, 0, 300, 0]] });
  });

  it("lies in the middle, in a gap a little wider than the text", () => {
    const o = { ...line, text: "reads" };
    // Five characters of 8 units.
    expect(label(o, "text")).toMatchObject({ inLine: true, box: { x: 130, w: 40 }, lines: ["reads"], size: 16 });
    const parts = connectorTexts(o, measure).line;
    expect(parts).toHaveLength(2);
    expect(parts[0]).toEqual([0, 0, expect.closeTo(124.5), 0]);
    expect(parts[1]).toEqual([expect.closeTo(175.5), 0, 300, 0]);
  });

  it("lies at its share of the way, but leaves some of the line and the head at an end", () => {
    expect(middleOf(label({ ...line, text: "reads", textAt: 0.25 }, "text")).x).toBeCloseTo(75);
    const { box } = label({ ...arrow, text: "reads", textAt: 1 }, "text");
    expect(box.x + box.w).toBeLessThan(300 - 12 - 15);
    expect(box.x + box.w).toBeGreaterThan(240);
  });

  it("stands beside a line too short for a gap, and leaves that whole", () => {
    const o = { ...arrow, x2: 60, text: "depends on" };
    const text = label(o, "text");
    expect(text.inLine).toBe(false);
    expect(connectorTexts(o, measure).line).toHaveLength(1);
    expect(text.box.y + text.box.h).toBeLessThan(0);
    expect(runsThrough(o, text)).toBe(false);
  });

  it("lies in a gap of an elbow, a curve and a line through control points", () => {
    for (const shape of [{ route: "elbow" }, { route: "curve", via: [{ t: 0.5, dx: 0, dy: 60 }] }, { via: [{ t: 0.3, dx: 0, dy: 80 }] }] as Partial<ConnectorObject>[]) {
      const o = { ...arrow, y2: 200, ...shape, text: "yes" } as ConnectorObject;
      const text = label(o, "text");
      expect(text.inLine).toBe(true);
      expect(connectorTexts(o, measure).line.length).toBeGreaterThan(1);
      expect(runsThrough(o, text), JSON.stringify(shape)).toBe(false);
    }
  });

  it("wraps at 12.5 sizes and breaks a longer word", () => {
    const long = label({ ...line, text: "one two three four five six seven eight nine ten" }, "text");
    expect(long.lines.length).toBeGreaterThan(1);
    expect(long.box.w).toBeLessThanOrEqual(200);
    expect(label({ ...line, text: "x".repeat(60) }, "text").box.w).toBeLessThanOrEqual(200);
    expect(label({ ...line, text: "x".repeat(60), textSize: 36 }, "text").box.w).toBeLessThanOrEqual(450);
  });
});

describe("the texts at the ends (connector-text spec, 'Texts at the ends stand beside the line')", () => {
  it("stand above a horizontal line and right of a vertical one, without a gap", () => {
    const o = { ...arrow, startText: "1", endText: "n" };
    expect(connectorTexts(o, measure).line).toHaveLength(1);
    for (const l of labelsOf(o)) expect(l.box.y + l.box.h).toBeLessThan(0);
    expect(middleOf(label(o, "startText")).x).toBeLessThan(30);
    expect(middleOf(label(o, "endText")).x).toBeGreaterThan(250);
    const down = { ...o, x2: 0, y2: 300 };
    for (const l of labelsOf(down)) expect(l.box.x).toBeGreaterThan(0);
  });

  it("stay clear of the objects the ends stick to, and follow them", () => {
    const box = (id: string, x: number, y: number): ShapeObject => ({ id, type: "shape", shape: "rect", x, y, w: 100, h: 60, ...c });
    const stuck: ConnectorObject = { ...arrow, startText: "0..1", endText: "many", start: { id: "p", fx: 0.5, fy: 0.5 }, end: { id: "q", fx: 0.5, fy: 0.5 } };
    for (const [x, y] of [[300, 0], [300, 200], [0, 250], [-250, 120]] as const) {
      const boxes = [box("p", 0, 0), box("q", x, y)];
      const o: ConnectorObject = { ...stuck, x1: 50, y1: 30, x2: x + 50, y2: y + 30 };
      deriveConnectors([...boxes, o], measure);
      for (const l of labelsOf(o)) {
        for (const b of boxes) {
          const apart = l.box.x >= b.x + b.w || l.box.x + l.box.w <= b.x || l.box.y >= b.y + b.h || l.box.y + l.box.h <= b.y;
          expect(apart, `${l.place} at ${x},${y}`).toBe(true);
        }
        expect(runsThrough(o, l)).toBe(false);
      }
    }
  });

  it("do not lie over each other on a short line", () => {
    const [a, b] = labelsOf({ ...arrow, x2: 40, startText: "one", endText: "two" });
    const apart = a!.box.x >= b!.box.x + b!.box.w || b!.box.x >= a!.box.x + a!.box.w || a!.box.y >= b!.box.y + b!.box.h || b!.box.y >= a!.box.y + a!.box.h;
    expect(apart).toBe(true);
  });
});

describe("Markdown in a connector's texts", () => {
  it("formats, but shows a lone list mark as typed", () => {
    expect(label({ ...line, text: "**reads**", markdown: true }, "text").formatted).not.toBeNull();
    expect(label({ ...line, text: "**reads**" }, "text").formatted).toBeNull();
    for (const mark of ["*", "-", "+", "1."]) expect(label({ ...line, endText: mark, markdown: true }, "endText")).toMatchObject({ formatted: null, lines: [mark] });
    expect(label({ ...line, text: "* a\n* b", markdown: true }, "text").formatted).not.toBeNull();
  });
});

describe("writing and changing the texts", () => {
  it("opens the text at the pointer, an end's close to it, and the one on the line elsewhere", () => {
    const at = (o: ConnectorObject, x: number, y = 0, zoom = 1) => placeToWrite(o, { x, y }, measure, zoom);
    expect([0, 47, 49, 150, 251, 253, 300].map((x) => at(line, x))).toEqual(["startText", "startText", "text", "text", "text", "endText", "endText"]);
    // Screen pixels, and a quarter of a short line at most.
    expect(at(line, 30, 0, 2)).toBe("text");
    expect([14, 16, 44, 46].map((x) => at({ ...line, x2: 60 }, x))).toEqual(["startText", "text", "text", "endText"]);
    expect(at({ ...line, text: "reads", textAt: 0.1 }, 40)).toBe("text");
  });

  it("puts the text on the line nearest to a point, the middle left out", () => {
    expect(withTextAt(line, { x: 210, y: 80 }, 6)).toEqual({ ...line, textAt: 0.7 });
    expect(withTextAt({ ...line, textAt: 0.7 }, { x: 155, y: 0 }, 6)).toEqual(line);
    expect(withTextAt(line, { x: 900, y: 0 }, 6)).toEqual({ ...line, textAt: 1 });
  });

  it("keeps no text of only spaces", () => {
    expect(withConnectorText(line, "endText", " n")).toEqual({ ...line, endText: " n" });
    expect(withConnectorText({ ...line, text: "a", endText: "n" }, "endText", " \n ")).toEqual({ ...line, text: "a" });
  });

  it("swaps the texts of a connector turned round", () => {
    expect(reversedTexts({ ...line, startText: "1", textAt: 0.25 })).toEqual({ endText: "1", textAt: 0.75 });
    expect(reversedTexts(line)).toEqual({});
  });
});

describe("the texts as part of the connector", () => {
  const o: ConnectorObject = { ...arrow, text: "reads", endText: "many" };

  it("are hit, and the gap beside them is not", () => {
    const { x, y } = middleOf(label(o, "endText"));
    expect(hits(o, x, y, 0, measure)).toBe(true);
    expect(hits(o, 150, 0, 0, measure)).toBe(true);
    expect(hits(o, x, -60, 6, measure)).toBe(false);
  });

  it("are inside its bounds", () => {
    const { box } = label(o, "endText");
    expect(bounds(o, measure).y).toBeLessThanOrEqual(box.y);
    expect(bounds({ ...arrow, text: "one two three four five six seven eight nine ten" }, measure).h).toBeGreaterThanOrEqual(40);
  });

  it("are text in an SVG, with the line in two parts (board-export spec, 'A labelled arrow in an SVG')", () => {
    const svg = (object: BoardObject) => toSvg([object], measure, (size) => size * 0.8, "transparent")!;
    const out = svg({ ...o, text: "**reads**", markdown: true } as BoardObject);
    expect(out).toMatch(/font-weight="(bold|[67]00)"[^>]*>reads</);
    expect(out).toContain(">many</text>");
    expect(out).not.toContain("*");
    expect(svg(arrow)).not.toContain("<text");
  });

  it("are its words, from the start to the end", () => {
    const { words } = definitionOf(o);
    expect(words({ ...o, startText: "1" })).toBe("1\nreads\nmany");
    expect(words(line)).toBe("");
  });
});
