// The tab with a frame's title (frames spec, "The tab of a frame", "Hide the title of a frame"): its place, its colours and
// what it covers. How it is drawn on the board is in e2e/frame-title.spec.ts.
import { describe, expect, it, vi } from "vitest";
import { reframed } from "../src/engine/commands";
import { exportArea, toSvg } from "../src/engine/export";
import { uncovered, untitledFrames } from "../src/engine/frames";
import { hiddenByFrames, tabsOf } from "../src/engine/hidden";
import { forgetLayouts } from "../src/engine/layoutCache";
import { definitionOf } from "../src/engine/objects";
import { onTitle, TAB_HEIGHT, TAB_PAD, tabColors, titleBox } from "../src/engine/objects/frame";
import type { BoardObject, FrameObject } from "../src/engine/types";

/** Every letter is half as wide as the font is high. */
const measure = (text: string, size: number) => (text.length * size) / 2;
const LETTER = 6.5;
const frame = (more: Partial<FrameObject> = {}): FrameObject => ({ id: "f", type: "frame", x: 100, y: 100, w: 400, h: 300, name: "Plan", ...more });
const svg = (...objects: BoardObject[]) => toSvg(objects, measure, (size) => size, "white")!;

describe("the place of the tab", () => {
  it("is on the upper edge, as wide as the name needs and as large on the screen at every zoom", () => {
    expect(titleBox(frame(), measure, 1)).toEqual({ x: 100, y: 100 - TAB_HEIGHT, w: 4 * LETTER + 2 * TAB_PAD, h: TAB_HEIGHT });
    expect(titleBox(frame(), measure, 0.25)).toEqual({ x: 100, y: 100 - 4 * TAB_HEIGHT, w: 4 * (4 * LETTER + 2 * TAB_PAD), h: 4 * TAB_HEIGHT });
  });

  it("is on the outer side of a wide outline", () => {
    expect(titleBox(frame({ width: 24 }), measure, 1)).toMatchObject({ x: 88, y: 88 - TAB_HEIGHT, h: TAB_HEIGHT + 12 });
  });

  it("is no wider than the frame, and nowhere when no letter fits", () => {
    const long = frame({ name: "Everything a customer goes through", w: 100 });
    const { w } = titleBox(long, measure, 1)!;
    expect(w).toBeLessThanOrEqual(100);
    expect(w).toBeGreaterThan(100 - LETTER);
    expect(definitionOf(long).laid!(long, measure, "name", 1)).toMatchObject({ lines: ["Everything …"] });
    expect(titleBox(long, measure, 0.25)).toBeNull();
    expect(onTitle(long, 101, 95, measure, 0.25)).toBe(false);
    expect(svg({ ...long, w: 20 })).not.toContain("<text");
  });

  it("is hit all over, beside the name too, and not beyond", () => {
    const { x, y, w } = titleBox(frame(), measure, 1)!;
    for (const [px, py] of [[x + 1, y + 1], [x + w - 1, y + 1], [x + 1, 99]]) expect(onTitle(frame(), px, py, measure, 1)).toBe(true);
    for (const [px, py] of [[x + w + 1, y + 5], [x - 1, y + 5], [x + 5, y - 1], [x + 5, 101]]) expect(onTitle(frame(), px, py, measure, 1)).toBe(false);
  });
});

describe("a tab that was shown before", () => {
  const shown = frame({ name: "Everything a customer goes through", w: 200 });
  const name = (o: FrameObject, by = measure, pixel = 1) => (definitionOf(o).laid!(o, by, "name", pixel) as { lines: string[] }).lines[0];

  it("is not measured again at the same zoom", () => {
    const counted = vi.fn(measure);
    const o = { ...shown };
    const box = titleBox(o, counted, 1);
    const times = counted.mock.calls.length;
    expect(times).toBeGreaterThan(0);
    expect(titleBox(o, counted, 1)).toEqual(box);
    expect(onTitle(o, 101, 95, counted, 1)).toBe(true);
    expect(counted).toHaveBeenCalledTimes(times);
  });

  it("is new at once for a frame that was renamed, resized or recoloured, and at another zoom", () => {
    expect(svg(shown)).toContain('fill="#e9ecef"');
    expect(name(shown)).toBe("Everything a customer goes …");
    expect(name({ ...shown, name: "Plan" })).toBe("Plan");
    expect(name({ ...shown, w: 100 })).toBe("Everything …");
    expect(titleBox({ ...shown, x: 300 }, measure, 1)!.x).toBe(300);
    expect(svg({ ...shown, fill: "#1b3a5c" })).toContain('Z" fill="#1b3a5c"');
    expect(name(shown, measure, 2)).toBe("Everything …");
    expect(name(shown)).toBe("Everything a customer goes …");
  });

  it("is new once a font has loaded", () => {
    const narrow = (text: string, size: number) => measure(text, size) / 2;
    expect(name(shown)).toBe("Everything a customer goes …");
    forgetLayouts();
    expect(name(shown, narrow)).toBe("Everything a customer goes through");
    forgetLayouts();
  });
});

describe("the colours of the tab", () => {
  const GREY = { fill: "#e9ecef", ink: "#1e1e1e" };
  const gradient = { kind: "linear", from: [0, 0], to: [1, 0], stops: [[1, "#1e1e1e"]] } as FrameObject["gradient"] & object;
  it.each<[string, Partial<FrameObject>, object]>([
    ["a new frame", {}, { ...GREY, line: "#adb5bd" }],
    ["a fill", { fill: "#d0ebff" }, { fill: "#d0ebff", line: "#adb5bd", ink: "#1e1e1e" }],
    ["a dark fill", { fill: "#1e1e1e" }, { fill: "#1e1e1e", line: "#adb5bd", ink: "#ffffff" }],
    ["an outline before the fill", { fill: "#d0ebff", color: "#e8590c", width: 8 }, { fill: "#e8590c", line: null, ink: "#ffffff" }],
    ["a dashed outline", { color: "#1971c2", width: 3, outline: "dashed" }, { fill: "#1971c2", line: null, ink: "#ffffff" }],
    ["a white outline", { color: "#ffffff", width: 3 }, { fill: "#ffffff", line: null, ink: "#1e1e1e" }],
    ["no fill", { fill: "none" }, { ...GREY, line: "#adb5bd" }],
    ["no fill, and an outline", { fill: "none", color: "#1971c2", width: 3 }, { fill: "#1971c2", line: null, ink: "#ffffff" }],
    ["no outline, whose colour then does not count", { fill: "#d0ebff", outline: "none", color: "#e8590c", width: 8 }, { fill: "#d0ebff", line: null, ink: "#1e1e1e" }],
    ["no outline and a white fill", { outline: "none" }, { ...GREY, line: null }],
    ["neither, so that it is drawn with its line", { fill: "none", outline: "none" }, { ...GREY, line: "#adb5bd" }],
    ["a gradient", { fill: "#1b3a5c", gradient }, { fill: "#1b3a5c", line: "#adb5bd", ink: "#ffffff" }],
    ["a gradient that begins in white", { gradient }, { ...GREY, line: "#adb5bd" }],
    ["a see-through fill, as on white", { fill: "#00000080" }, { fill: "#7f7f7f", line: "#adb5bd", ink: "#ffffff" }],
    ["a fill that is hardly there", { fill: "#1e1e1e00" }, { ...GREY, line: "#adb5bd" }],
    ["a see-through outline", { color: "#1971c280", width: 8 }, { fill: "#8cb8e0", line: null, ink: "#1e1e1e" }],
    ["a bright colour that is dark by its weight alone", { fill: "#00d900" }, { fill: "#00d900", line: "#adb5bd", ink: "#1e1e1e" }],
  ])("%s", (_name, look, colours) => {
    expect(tabColors(frame(look))).toEqual(colours);
  });

  it("let the name be read on every colour", () => {
    const light = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    let least = Infinity;
    for (let r = 0; r < 256; r += 17)
      for (let g = 0; g < 256; g += 17)
        for (let b = 0; b < 256; b += 17) {
          const { fill, ink } = tabColors(frame({ fill: `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}` }));
          const [low, high] = [light(fill), light(ink)].sort((a, b) => a - b);
          least = Math.min(least, (high + 0.05) / (low + 0.05));
        }
    expect(least).toBeGreaterThanOrEqual(3);
  });
});

describe("a hidden title", () => {
  const hidden = frame({ hideTitle: true });

  it("is one property, which goes when the title shows", () => {
    expect(reframed(frame(), { hideTitle: true })).toEqual(hidden);
    expect(reframed(hidden, { hideTitle: false })).toEqual(frame());
    expect(reframed(hidden, { name: "Login" })).toEqual({ ...hidden, name: "Login" });
  });

  it("is not drawn, as that of an inner frame", () => {
    const inner = frame({ id: "i", x: 200, y: 200, w: 50, h: 50, frame: "f" });
    expect([...untitledFrames([hidden, inner, frame({ id: "g" })])]).toEqual(["f", "i"]);
    expect(svg(frame())).toContain(">Plan</text>");
    expect(svg(hidden)).not.toContain("Plan");
    expect(exportArea([hidden], measure)!.y).toBe(100 - 24.5);
  });
});

describe("what a tab covers", () => {
  const note = (x: number, w = 10): BoardObject => ({ id: "n", type: "note", x, y: 82, w, h: 10, text: "", color: "#ffec99" });
  const front = frame({ layer: true });
  const at = (objects: BoardObject[], x: number, y: number) => uncovered(objects, x, y, tabsOf(objects, measure, 1)).map((o) => o.id);

  it("is hidden from the pointer and from a box, and not without the tab", () => {
    const covered = [note(105), front];
    expect(at(covered, 108, 85)).toEqual(["f"]);
    expect([...hiddenByFrames(covered, new Set(["n"]), measure, 1)]).toEqual(["n"]);
    const seen = [note(105), { ...front, hideTitle: true as const }];
    expect(at(seen, 108, 85)).toEqual(["n", "f"]);
    expect(hiddenByFrames(seen, new Set(["n"]), measure, 1).size).toBe(0);
  });

  it("is seen where it sticks out, and in front of the frame", () => {
    expect(hiddenByFrames([note(105, 200), front], new Set(["n"]), measure, 1).size).toBe(0);
    expect(hiddenByFrames([front, note(105)], new Set(["n"]), measure, 1).size).toBe(0);
    expect(at([front, note(105)], 108, 85)).toEqual(["f", "n"]);
  });
});
