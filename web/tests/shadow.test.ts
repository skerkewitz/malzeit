// Shadows of shapes and images (object-shadows spec): what the controls make of one, what is drawn and written, and which
// pictures are kept. How they look is in e2e/shadows.spec.ts.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { restyledObject, styleAfter, type StyledKind } from "../src/engine/commands";
import { differences, pasteStyle, styleOf } from "../src/engine/copiedStyle";
import { drawnBox } from "../src/engine/drawnBox";
import { toSvg } from "../src/engine/export";
import { checkedObject } from "../src/engine/format";
import { bounds } from "../src/engine/transform";
import { changedShadow, shadowsOf, type Caster } from "../src/engine/shadow";
import { ShadowPictures } from "../src/engine/shadowPictures";
import { canLackOutline, isSeeThrough, outlineOf } from "../src/engine/shapes";
import { DEFAULT_STYLE, newFormIn } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import type { BoardObject, ImageObject, Shadow, ShapeObject } from "../src/engine/types";
import { describeDifference } from "../src/ui/copiedStyle";
import { objectsStyle, toolStyle } from "../src/ui/styleChoice";

const measure: Measure = (line, size) => line.length * size * 0.5;
const own: Shadow = { x: 4, y: 40, blur: 5, color: "#1971c280" };
const shape = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "rect", x: 100, y: 100, w: 200, h: 100, color: "#1e1e1e", width: 2, fill: "#a5d8ff", ...more });
const image = (more: Partial<ImageObject> = {}): ImageObject => ({ id: "i", type: "image", x: 0, y: 0, w: 80, h: 40, picture: "p", ...more });
const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
const without = <T extends object, K extends keyof T>(o: T, key: K): Omit<T, K> => {
  const { [key]: _, ...rest } = o;
  return rest;
};
const empty = (more: Partial<ShapeObject> = {}) => without(shape(more), "fill") as ShapeObject;
const svg = (...objects: BoardObject[]) => toSvg(objects, measure, (size) => size * 0.8, "transparent")!;
const box = (o: BoardObject) => drawnBox([o], measure, new Set())!;

describe("a pick in the inspector", () => {
  it("gives shapes and images a look, and takes it away with None", () => {
    expect(restyledObject(shape(), { shadow: "raised" })).toEqual(shape({ shadow: "raised" }));
    expect(restyledObject(image(), { shadow: "sunken" })).toEqual(image({ shadow: "sunken" }));
    expect(restyledObject(shape({ shadow: "raised" }), { shadow: "none" })).toEqual(shape());
    expect(restyledObject(note, { shadow: "raised" })).toEqual(note);
  });

  it("starts Custom with the wide shadow of the look before it, and keeps a custom one", () => {
    const raised = { x: 0, y: 6, blur: 7, color: "#0000003d" };
    expect(changedShadow("raised", "custom")).toEqual(raised);
    expect(changedShadow(null, "custom")).toEqual(raised);
    expect(changedShadow("sunken", "custom")).toEqual({ x: 0, y: 3, blur: 4, color: "#00000033", inside: true });
    expect(changedShadow(own, "custom")).toBe(own);
  });

  it("starts Custom on a large object with the wide shadow it shows there", () => {
    const large = { w: 840, h: 400 };
    expect(restyledObject(shape({ ...large, shadow: "raised" }), { shadow: "custom" })).toMatchObject({ shadow: { x: 0, y: 18, blur: 21, color: "#00000052" } });
    expect(restyledObject(image({ ...large, shadow: "sunken" }), { shadow: "custom" })).toMatchObject({ shadow: { x: 0, y: 9, blur: 12, color: "#00000052", inside: true } });
    // One between has numbers as the inspector writes them: 37 above 100 make 1.37 times 6, 8.22.
    expect(restyledObject(shape({ h: 137 }), { shadow: "custom" })).toMatchObject({ shadow: { y: 8.2, blur: 9.6 } });
    expect(restyledObject(shape({ ...large, shadow: own }), { shadow: "custom" })).toMatchObject({ shadow: own });
  });

  it("changes parts of a custom shadow within the limits, and no other look", () => {
    expect(changedShadow(own, { x: -999, y: 7.26, blur: 1e9 })).toEqual({ ...own, x: -200, y: 7.3, blur: 100 });
    expect(changedShadow(own, { blur: -5, color: "red" })).toEqual({ ...own, blur: 0 });
    expect(changedShadow(own, { x: NaN })).toEqual(own);
    expect(changedShadow(changedShadow(own, { inside: true }), { inside: false })).toEqual(own);
    expect(changedShadow(changedShadow(own, { inside: true }), { x: 4 })).toEqual({ ...own, inside: true });
    expect(changedShadow("raised", { blur: 20 })).toBe("raised");
    expect(changedShadow(null, { blur: 20 })).toBeNull();
  });
});

describe("Raised and Sunken", () => {
  const sizes = (look: "raised" | "sunken", w: number, h: number) => shadowsOf(look, { w, h }).map(({ y, blur, color }) => [+y.toFixed(3), +blur.toFixed(3), color]);

  it("keep one look up to a shorter side of 100, and another from 300 on", () => {
    const small = [[1, 0, "#ffffff66"], [1, 1, "#00000038"], [6, 7, "#0000003d"]];
    const large = [[1.732, 0, "#ffffff66"], [1.732, 1.732, "#00000047"], [18, 21, "#00000052"]];
    for (const [w, h] of [[20, 10], [200, 100], [100, 4000]]) expect(sizes("raised", w, h)).toEqual(small);
    for (const [w, h] of [[300, 300], [840, 840], [4000, 300]]) expect(sizes("raised", w, h)).toEqual(large);
    expect(sizes("sunken", 100, 100)).toEqual([[1, 1, "#00000047"], [3, 4, "#00000033"], [1, 0, "#ffffff59"]]);
    expect(sizes("sunken", 300, 300)).toEqual([[1.732, 1.732, "#0000005c"], [9, 12, "#00000052"], [1.732, 0, "#ffffff59"]]);
  });

  it("grow evenly in between, and a custom one not at all", () => {
    expect(sizes("raised", 200, 500)[2]).toEqual([12, 14, "#00000048"]);
    expect(shadowsOf(own, { w: 840, h: 840 })).toEqual([own]);
  });
});

describe("new shapes and copied styles", () => {
  const after = (o: ShapeObject | undefined, ...of: StyledKind[]) => styleAfter(DEFAULT_STYLE, { shadow: "raised" }, new Set(of), o).shadow;

  it("take over what was picked for a shape or the tool, and nothing from an image", () => {
    expect(after(undefined, "shape")).toBe("raised");
    expect(after(shape({ shadow: own }), "shape", "image")).toBe(own);
    expect(after(undefined, "image")).toBeNull();
    expect(newFormIn({ ...DEFAULT_STYLE, shadow: "sunken" })).toEqual({ shadow: "sunken" });
    expect(newFormIn(DEFAULT_STYLE)).toEqual({});
  });

  it("carry a shadow from shapes to images and back, and None from a shape", () => {
    const paste = (from: BoardObject, to: BoardObject) => {
      const op = pasteStyle([to], new Set([to.id]), styleOf([from])!, { measure, resized: (_, o) => o });
      return op?.kind === "update" ? op.items[0].after : to;
    };
    expect(paste(shape({ shadow: "raised" }), image())).toEqual(image({ shadow: "raised" }));
    expect(paste(image({ shadow: own }), shape())).toEqual(shape({ shadow: own }));
    expect(paste(shape(), image({ shadow: "raised" }))).toEqual(image());
    expect(styleOf([image()])).toBeNull();
  });

  it("name a shadow in the list of what a paste changes", () => {
    const [change] = differences([image({ shadow: "raised" })], new Set(["i"]), { shadow: { ...own, inside: true } }).changes;
    expect(describeDifference(change)).toEqual({ name: "shadow", label: "Shadow", from: { text: "Raised" }, to: { text: "Inside 4, 40, blur 5", swatch: "#1971c280" } });
    expect(describeDifference({ name: "shadow", from: "mixed", to: null })).toMatchObject({ from: { text: "Mixed" }, to: { text: "None" } });
  });
});

describe("what the inspector shows", () => {
  it("has the kind, the parts of custom ones, and whether any is seen", () => {
    expect(objectsStyle([note]).shadow).toBeNull();
    expect(objectsStyle([shape(), note]).shadow).toEqual({ kind: "none", custom: null, unseen: false });
    expect(objectsStyle([shape({ shadow: "raised" }), image()]).shadow).toMatchObject({ kind: null, custom: null });
    const mixed = objectsStyle([shape({ shadow: own }), shape({ id: "o", shadow: { ...own, blur: 9, inside: true } }), image({ shadow: "raised" })]).shadow;
    expect(mixed).toEqual({ kind: null, custom: { x: 4, y: 40, blur: null, color: own.color, side: null }, unseen: false });
    expect(objectsStyle([empty({ shadow: "raised" })]).shadow).toMatchObject({ kind: "raised", unseen: true });
    expect(objectsStyle([empty({ shadow: "raised" }), image({ shadow: "raised" })]).shadow).toMatchObject({ unseen: false });
  });

  it("has them for the shape tool and no other", () => {
    const state = { ...DEFAULT_STYLE, shadow: "raised" as const };
    expect(toolStyle({ ...state, tool: "shape" }).shadow).toEqual({ kind: "raised", custom: null, unseen: true });
    expect(toolStyle({ ...state, tool: "shape", fill: "#ffffff" }).shadow).toMatchObject({ unseen: false });
    for (const tool of ["pen", "text", "note", "arrow", "select"] as const) expect(toolStyle({ ...state, tool }).shadow).toBeNull();
  });
});

describe("what a shadow counts for", () => {
  it("is drawn with a fill only, and is nothing a shape is seen by", () => {
    expect(svg(shape({ shadow: "raised" }))).toContain("<filter");
    for (const o of [empty({ shadow: "raised" }), empty({ shape: "arc", shadow: "raised" })]) expect(svg(o)).not.toContain("<filter");
    expect(svg(shape({ shadow: "raised", outline: "none" }))).toContain("<filter");
    const bare = empty({ shadow: "raised", outline: "none" });
    expect([canLackOutline(bare), outlineOf(bare)]).toEqual([false, "solid"]);
  });

  it("belongs to the exported area and not to the object's box", () => {
    const o = shape({ shadow: own });
    expect(bounds(o, measure)).toEqual({ x: 100, y: 100, w: 200, h: 100 });
    // 40 down and three times the blur of 5, from the outer edge of an outline 2 wide.
    expect(box(o).y + box(o).h).toBe(256);
    expect(box({ ...o, width: 16 }).y + box({ ...o, width: 16 }).h).toBe(263);
    expect(box({ ...o, outline: "none" }).y + box({ ...o, outline: "none" }).h).toBe(255);
    const panel = box(shape({ w: 840, h: 840, width: 16, shadow: "raised" }));
    // 18 down and three times the blur of 21, and to the sides the blur alone.
    expect([panel.x, panel.y + panel.h]).toEqual([100 - 8 - 63, 940 + 8 + 18 + 63]);
    expect(box(shape({ shadow: { ...own, inside: true } }))).toEqual(box(shape()));
    expect(box(image({ shadow: own })).h).toBe(95);
  });

  it("lies below the object at every angle", () => {
    for (const angle of [90, 180, 270]) {
      const [plain, shaded] = [box(shape({ angle })), box(shape({ angle, shadow: own }))];
      expect(shaded.y + shaded.h).toBeCloseTo(bounds(shape({ angle }), measure).y + bounds(shape({ angle }), measure).h + 56, 6);
      expect(shaded.y).toBeCloseTo(plain.y, 6);
    }
    expect(svg(shape({ angle: 180, shadow: own }))).toContain('dx="-4" dy="-40"');
  });

  it("is cut out below a see-through fill, and below every image", () => {
    expect(isSeeThrough(shape({ fill: "#a5d8ff80" }))).toBe(true);
    expect([isSeeThrough(shape()), isSeeThrough(empty())]).toEqual([false, false]);
    const cut = 'in2="SourceAlpha" operator="out"';
    expect(svg(shape({ shadow: own }))).not.toContain(cut);
    expect(svg(shape({ shadow: own, fill: "#a5d8ff80" }))).toContain(cut);
    expect(svg(image({ shadow: own }))).toContain(cut);
    expect(svg(shape({ shadow: own, color: "#1e1e1e80" }))).toContain(cut);
    expect(svg(shape({ shadow: own, color: "#1e1e1e80", outline: "none" }))).not.toContain(cut);
  });
});

describe("an outline in an SVG", () => {
  const thrower = (o: ShapeObject) => /<path[^>]*filter="url[^>]*>/.exec(svg(o))![0];

  it("throws the shadow with the fill, as wide and as dashed as it is drawn", () => {
    expect(thrower(shape({ shape: "diamond", width: 16, shadow: own }))).toContain('stroke-width="16"');
    expect(thrower(shape({ shape: "diamond", width: 16, shadow: own, outline: "dashed" }))).toContain('stroke-dasharray="64 48"');
    expect(thrower(shape({ shape: "diamond", shadow: own, outline: "none" }))).not.toContain("stroke");
  });

  it("is left out of what throws a shadow inside", () => {
    const inside = { ...own, inside: true as const };
    expect(thrower(shape({ shape: "diamond", shadow: inside }))).toMatch(/fill="#ff0000" stroke="#000000"/);
    expect(svg(shape({ shape: "diamond", shadow: inside }))).toContain("<feColorMatrix");
    expect(svg(shape({ shape: "diamond", shadow: own }))).not.toContain("<feColorMatrix");
    expect(svg(shape({ shape: "diamond", shadow: inside, outline: "none" }))).not.toContain("<feColorMatrix");
  });

  it("covers the edge of a shadow inside, which ends below it, unless it is see-through", () => {
    const inside = { ...own, inside: true as const };
    expect(svg(shape({ width: 16, shadow: inside }))).toMatch(/<clipPath id="shadow-1-within"><path d="M100 100 L300 100 L300 200 L100 200 Z"/);
    expect(svg(shape({ width: 16, shadow: inside, color: "#1e1e1e80" }))).not.toContain("<clipPath");
    expect(svg(shape({ shadow: inside, outline: "none" }))).not.toContain("<clipPath");
  });

  it("needs no part in it on a rectangle and a circle, whose edge of the line is a path", () => {
    expect(thrower(shape({ width: 16, shadow: own }))).toMatch(/^<path d="M100 92 L300 92 [^"]*" filter/);
    expect(thrower(shape({ width: 16, shadow: { ...own, inside: true } }))).toContain('d="M108 108 L292 108 L292 192 L108 192 Z"');
    expect(thrower(shape({ h: 200, shape: "ellipse", width: 16, shadow: own }))).toMatch(/^<path d="M308 200 C[^"]*" filter/);
    for (const more of [{ shape: "ellipse" }, { outline: "dashed" }, { width: 120, shadow: { ...own, inside: true } }] as const) expect(thrower(shape({ shadow: own, ...more }))).toContain("stroke-width");
  });
});

describe("a shadow from a file", () => {
  it("comes back as it is, and is refused when it is none", () => {
    for (const shadow of ["raised", "sunken", own, { ...own, inside: true }]) expect(checkedObject(shape({ shadow: shadow as Shadow }))).toEqual(shape({ shadow: shadow as Shadow }));
    for (const shadow of [null, "none", [own], { ...own, x: 201 }, { ...own, inside: false }]) expect(checkedObject({ ...shape(), shadow })).toBeNull();
  });
});

describe("the pictures that are kept", () => {
  let made = 0;
  let closed = 0;
  const nothing = () => {};
  const matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  /** A canvas that counts what is drawn: `images` from pictures, `fills` without one. */
  const canvas = (width = 4000, height = 4000) => {
    const calls = { images: [] as number[][], fills: 0 };
    let now = matrix;
    const saved: (typeof matrix)[] = [];
    const ctx = new Proxy({ canvas: { width, height }, getTransform: () => now, setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => (now = { a, b, c, d, e, f }), save: () => saved.push(now), restore: () => (now = saved.pop()!), fill: () => calls.fills++, drawImage: (_: unknown, ...at: number[]) => calls.images.push(at) } as Record<string, unknown>, { get: (o, k) => o[k as string] ?? nothing, set: () => true });
    return { calls, ctx: ctx as unknown as CanvasRenderingContext2D, zoom: (z: number, x = 0) => (now = { ...matrix, a: z, d: z, e: x }) };
  };
  class FakeCanvas {
    constructor(
      readonly width: number,
      readonly height: number,
    ) {}
    getContext = () => canvas().ctx;
    transferToImageBitmap = () => (made++, { width: this.width, height: this.height, close: () => closed++ });
  }
  beforeEach(() => {
    [made, closed] = [0, 0];
    Object.assign(globalThis, { OffscreenCanvas: FakeCanvas });
  });
  afterEach(() => {
    delete (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas;
  });

  const caster = (id = "a", x = 100, w = 100): Caster => ({ owner: { id }, segs: [{ op: "M", p: [x, 100] }, { op: "L", p: [x + w, 200] }, { op: "Z" }], evenOdd: false, box: { x, y: 100, w, h: 100 }, seeThrough: false });
  /** One frame with `casters`. */
  const frame = (pictures: ShadowPictures, ctx: CanvasRenderingContext2D, casters: Caster[], zooming = false) => {
    pictures.begin(zooming);
    for (const c of casters) pictures.draw(ctx, c, [own]);
    return pictures.end();
  };

  it("are made once, also for an object that moves, and again when it changes", () => {
    const { ctx, calls } = canvas();
    const pictures = new ShadowPictures();
    const one = caster();
    for (let i = 0; i < 3; i++) frame(pictures, ctx, [one]);
    frame(pictures, ctx, [caster("a", 150)]);
    expect([made, calls.images.length, calls.fills]).toEqual([1, 4, 0]);
    expect(calls.images[3][0] - calls.images[0][0]).toBeCloseTo(50, 6);
    frame(pictures, ctx, [caster("a", 100, 120)]);
    expect([made, closed, pictures.size.pictures]).toEqual([2, 1, 1]);
  });

  it("are made anew when only the outline changes", () => {
    const { ctx } = canvas();
    const pictures = new ShadowPictures();
    const lined = (width: number): Caster => ({ ...caster(), line: { width, dash: [], flat: false, seeThrough: false } });
    for (const width of [2, 2, 16]) frame(pictures, ctx, [lined(width)]);
    expect([made, pictures.size.pictures]).toEqual([2, 1]);
  });

  it("are stretched while the zoom changes, and made anew when it rests", () => {
    const { ctx, calls, zoom } = canvas();
    const pictures = new ShadowPictures();
    const one = caster();
    frame(pictures, ctx, [one]);
    zoom(2);
    frame(pictures, ctx, [one], true);
    expect(made).toBe(1);
    expect(calls.images[1][2]).toBe(calls.images[0][2] * 2);
    frame(pictures, ctx, [one]);
    expect(made).toBe(2);
    // What comes into view meanwhile is drawn without one.
    frame(pictures, ctx, [one, caster("b")], true);
    expect([made, calls.fills]).toEqual([2, 1]);
  });

  it("are not made for what is out of view or too large", () => {
    const { ctx, calls } = canvas(500, 500);
    const pictures = new ShadowPictures();
    frame(pictures, ctx, [caster("far", 900)]);
    expect([made, calls.fills]).toEqual([0, 0]);
    frame(pictures, ctx, [caster("large", 0, 90000)]);
    expect([made, calls.fills]).toEqual([0, 1]);
  });

  it("stay within the memory they may take, and do not push out what is in view", () => {
    const { ctx, calls, zoom } = canvas(40000, 40000);
    const pictures = new ShadowPictures();
    const many = Array.from({ length: 60 }, (_, i) => caster(`s${i}`, 100, 200));
    zoom(8);
    for (let i = 0; i < 3; i++) while (frame(pictures, ctx, many));
    expect(pictures.size.pixels).toBeLessThanOrEqual(32e6);
    expect(made).toBeGreaterThan(1);
    expect(made).toBe(pictures.size.pictures);
    expect(calls.fills).toBeGreaterThan(0);
    // Others take their place once those are no longer drawn.
    const before = made;
    for (let i = 0; i < 3; i++) frame(pictures, ctx, [caster("new", 100, 200)]);
    expect([made - before, closed > 0]).toEqual([1, true]);
  });
});
