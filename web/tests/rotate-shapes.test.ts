// Shapes and texts at an angle (ADR-6J3VPXSA, ADR-6J41HDEM; issue #279): what stays in place when their size
// changes, and where their handles, words, links and connect dots are.
import { describe, expect, it } from "vitest";
import { regrow, restyle } from "../src/engine/commands";
import { connectorGeometry } from "../src/engine/connectorPath";
import { onForm, outlinesIn, placeBoundEnds } from "../src/engine/connectors";
import { pasteStyle, styleOf } from "../src/engine/copiedStyle";
import { exportArea, toSvg } from "../src/engine/export";
import { hits, insideShape } from "../src/engine/hit";
import { patchesOf } from "../src/engine/patch";
import { place, placeOf } from "../src/engine/place";
import { rotate } from "../src/engine/rotate";
import { formOf, grown, MORE_SHAPES, SHAPE_KINDS } from "../src/engine/shapes";
import { DEFAULT_STYLE, reshaped } from "../src/engine/style";
import { addedAt, connectionPoint, copyBeside, dotAt, dotsOf } from "../src/engine/tools/dots";
import { arcHandles, polygonHandles, rotateHandle, selectionFrame, textSides } from "../src/engine/tools/handles";
import { SelectTool } from "../src/engine/tools/select";
import { resolvedText } from "../src/engine/tools/textWatch";
import { bounds, insideBox, ownBox } from "../src/engine/transform";
import { boardPlace, middleOf, turnedPlace } from "../src/engine/turn";
import type { Op } from "../src/engine/board";
import type { BoardObject, ConnectorObject, ShapeObject, TextObject } from "../src/engine/types";
import { drag, fakeToolContext, measure } from "./fakeToolContext";

const rect = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100, color: "#1e1e1e", width: 2, ...more });
const text = (more: Partial<TextObject> = {}): TextObject => ({ id: "t", type: "text", x: 0, y: 0, text: "Accounts", size: 20, color: "#1e1e1e", ...more });
const triangle = rect({ id: "p", shape: "polygon", h: 200, corners: [[0.5, 0], [1, 1], [0, 1]], angle: 30 });

/** The upper left corner of `o`, as seen in its own upright directions, on the board. */
function corner(o: BoardObject) {
  const own = ownBox(o, measure);
  const { x, y } = turnedPlace(own, middleOf(own), (o as TextObject).angle ?? 0);
  return { x: expect.closeTo(x, 3), y: expect.closeTo(y, 3) };
}
const cornerPlace = (o: BoardObject) => {
  const own = ownBox(o, measure);
  return turnedPlace(own, middleOf(own), (o as TextObject).angle ?? 0);
};
const near = (p: { x: number; y: number }, digits = 3) => ({ x: expect.closeTo(p.x, digits), y: expect.closeTo(p.y, digits) });
const after = <T extends BoardObject>(op: Op | null) => (op?.kind === "update" ? op.items[0]!.after : null) as T;
const only = (o: BoardObject) => new Set([o.id]);

function selecting(...objects: BoardObject[]) {
  const ctx = fakeToolContext(objects);
  ctx.selection.add(objects[0]!.id);
  return { ctx, tool: new SelectTool(ctx, false), now: <T extends BoardObject>() => ctx.at(objects[0]!.id) as T };
}

describe("turning", () => {
  it("works for every kind of shape, its box and its text unchanged", () => {
    for (const { kind } of [...SHAPE_KINDS, ...MORE_SHAPES]) {
      const form = formOf(kind as Parameters<typeof formOf>[0]) ?? { shape: "polygon" as const, corners: triangle.corners! };
      const o = rect({ ...form, text: "Go" });
      const turned = after<ShapeObject>(rotate("right", [o], only(o), measure));
      expect(turned, String(kind)).toEqual({ ...o, angle: 90 });
      expect(bounds(turned, measure), String(kind)).toMatchObject({ x: 50, y: -50, w: 100, h: 200 });
    }
  });

  it("turns a text about the middle of its measured box", () => {
    const o = text();
    expect(after(rotate("left", [o], only(o), measure))).toEqual({ ...o, angle: 270 });
    // 80 wide and 25 high.
    expect(bounds({ ...o, angle: 270 }, measure)).toEqual({ x: 27.5, y: -27.5, w: 25, h: 80 });
  });

  it("has the rotate handle of a shape beyond the connect dot, and that of a text near its frame", () => {
    const handle = (o: BoardObject) => rotateHandle(selectionFrame([o], only(o), measure, 1)!, 1);
    const dot = dotsOf(rect(), 1).find((d) => d.side === "top")!;
    expect(dot.y - handle(rect()).y).toBeGreaterThan(18);
    expect(dotAt(rect(), handle(rect()), 1)).toBeNull();
    expect(handle(text()).y).toBeGreaterThan(handle(rect()).y);
  });
});

describe("what grows at an angle keeps its own upper left corner", () => {
  it("a text of another size, font or width, and one with a pasted style", () => {
    for (const angle of [30, 90, 270]) {
      const o = text({ angle });
      const bigger = after(restyle([o], only(o), { textSize: 40 }, measure));
      expect(bigger).toMatchObject({ size: 40, angle });
      expect(cornerPlace(bigger)).toEqual(corner(o));
      const style = styleOf([text({ id: "s", size: 60, color: "#e03131" })])!;
      const pasted = after(pasteStyle([o], only(o), style, { measure, resized: (x) => x }));
      expect(pasted).toMatchObject({ size: 60, color: "#e03131", angle });
      expect(cornerPlace(pasted)).toEqual(corner(o));
    }
  });

  it("a text whose conflict is settled", () => {
    const o = text({ angle: 270 });
    const settled = after<TextObject>(resolvedText([o], { object: o, id: "t", mine: "Accounts payable", theirs: "Accounts", by: "Anna", place: "text" }, "mine", measure));
    expect(settled.text).toBe("Accounts payable");
    expect(cornerPlace(settled)).toEqual(corner(o));
  });

  it("a shape that grows with its text, worked out before the turn", () => {
    const words = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen";
    const upright = rect({ fit: "grow", text: words });
    const o = { ...upright, angle: 90 };
    const now = grown(o, measure);
    expect(now.h).toBe(grown(upright, measure).h);
    expect(now.h).toBeGreaterThan(100);
    expect(cornerPlace(now)).toEqual(corner(o));
    expect(cornerPlace(after(regrow([o], only(o), measure)))).toEqual(corner(o));
  });

  it("leaves an upright object where it is, to the last digit", () => {
    expect(after(restyle([text({ x: 0.1 })], new Set(["t"]), { textSize: 40 }, measure))).toEqual(text({ x: 0.1, size: 40 }));
  });

  it("is one change for the room: the size with the place and the angle", () => {
    const o = text({ angle: 270 });
    const op = restyle([o], only(o), { textSize: 40 }, measure)!;
    expect(patchesOf(op, [o])).toEqual([{ set: "t", props: { size: 40, angle: 270, x: expect.any(Number), y: expect.any(Number) } }]);
  });
});

describe("the style", () => {
  it("leaves the angle out", () => {
    const style = styleOf([rect({ angle: 30, color: "#e03131" })])!;
    expect(JSON.stringify(style)).not.toContain("angle");
    expect(after(pasteStyle([rect()], new Set(["r"]), style, { measure, resized: (x) => x }))).not.toHaveProperty("angle");
  });

  it("another kind keeps the angle", () => {
    expect(reshaped(rect({ angle: 30 }), "diamond")).toMatchObject({ shape: "diamond", angle: 30 });
  });
});

describe("the inspector's fields", () => {
  it("show the angle, and for a text on its side the length of its lines as H", () => {
    const o = text({ angle: 270 });
    expect(placeOf([o], only(o), measure)).toMatchObject({ angle: 270, w: 25, h: 80 });
    const wrapped = after<TextObject>(place([o], only(o), "h", 40, measure));
    expect(wrapped).toMatchObject({ w: 40, size: 20, angle: 270 });
    expect(cornerPlace(wrapped)).toEqual(corner(o));
  });

  it("set the width of a text along its lines at a free angle", () => {
    const o = text({ angle: 30 });
    const wrapped = after<TextObject>(place([o], only(o), "w", 40, measure));
    expect(wrapped).toMatchObject({ w: 40, size: 20, angle: 30 });
    expect(cornerPlace(wrapped)).toEqual(corner(o));
  });
});

describe("the Select tool", () => {
  it("sets the width of a text at its turned sides, the other side staying", () => {
    for (const angle of [270, 30]) {
      const o = text({ w: 100, angle });
      for (const [side, fx] of [["right", 0], ["left", 1]] as const) {
        const { ctx, tool, now } = selecting(o);
        const at = textSides(ctx.board.objects, ctx.selection as unknown as Set<string>, measure, 1)!.sides[side];
        const out = side === "right" ? 40 : -40;
        const by = turnedPlace({ x: out, y: 0 }, { x: 0, y: 0 }, angle);
        const stays = (t: BoardObject) => {
          const own = ownBox(t, measure);
          return turnedPlace({ x: own.x + fx * own.w, y: own.y }, middleOf(own), angle);
        };
        drag(tool, [at, { x: at.x + by.x, y: at.y + by.y }], { ctrlKey: true });
        expect(now<TextObject>().w).toBeCloseTo(140, 3);
        expect(stays(now())).toEqual(near(stays(o)));
      }
    }
  });

  it("scales a text by a corner along its own sides", () => {
    const o = text({ angle: 30 });
    const { ctx, tool, now } = selecting(o);
    const frame = selectionFrame(ctx.board.objects, ctx.selection, measure, 1)!;
    const own = ownBox(o, measure);
    const grip = turnedPlace({ x: frame.x + frame.w, y: frame.y + frame.h }, middleOf(own), 30);
    const by = turnedPlace({ x: own.w, y: own.h }, { x: 0, y: 0 }, 30);
    drag(tool, [grip, { x: grip.x + by.x, y: grip.y + by.y }]);
    expect(now<TextObject>().size).toBeCloseTo(40, 1);
    expect(now<TextObject>().angle).toBe(30);
    expect(cornerPlace(now())).toEqual(near(cornerPlace(o), 1));
  });

  it("moves a corner of a polygon, the others staying", () => {
    const { tool, now } = selecting(triangle);
    const places = (o: ShapeObject) => polygonHandles(o, 1).corners.map((p) => boardPlace(p, o));
    const [top, right, left] = places(triangle);
    const to = { x: right!.x + 50, y: right!.y + 20 };
    drag(tool, [right!, to], { ctrlKey: true });
    expect(now<ShapeObject>().angle).toBe(30);
    expect(places(now())).toEqual([near(top!), near(to), near(left!)]);
  });

  it("makes a corner on the side of a polygon", () => {
    const { tool, now } = selecting(triangle);
    const corners = polygonHandles(triangle, 1).corners.map((p) => boardPlace(p, triangle));
    const side = boardPlace(polygonHandles(triangle, 1).sides[1]!, triangle);
    const to = { x: side.x + 5, y: side.y + 60 };
    drag(tool, [side, to], { ctrlKey: true });
    const four = polygonHandles(now<ShapeObject>(), 1).corners.map((p) => boardPlace(p, now<ShapeObject>()));
    expect(four).toHaveLength(4);
    expect(four).toEqual(expect.arrayContaining([...corners, to].map((p) => near(p))));
  });

  it("ticks a box where it is on the board", () => {
    const o = rect({ markdown: true, text: "- [ ] one\n- [ ] two", angle: 90 });
    // Every place of it answers as it did before the turn.
    const found: number[] = [];
    for (let x = 0; x <= 200; x += 4) {
      for (let y = 0; y <= 100; y += 4) {
        const { ctx, tool } = selecting(o);
        drag(tool, [boardPlace({ x, y }, o)], { ctrlKey: true });
        if (ctx.opened.includes("tick r 1")) found.push(x);
        const upright = selecting({ ...o, angle: undefined } as unknown as ShapeObject);
        drag(upright.tool, [{ x, y }], { ctrlKey: true });
        expect(ctx.opened, `${x} ${y}`).toEqual(upright.ctx.opened);
      }
    }
    expect(found.length).toBeGreaterThan(0);
  });

  it("opens the text of a shape at an angle inside its form alone", () => {
    const o = rect({ angle: 90 });
    const { ctx, tool } = selecting(o);
    tool.doubleClick?.({ x: 100, y: -30 });
    expect(ctx.opened).toEqual(["shape text r"]);
  });
});

describe("a shape with nothing but its words", () => {
  it("is hit at the turned box of these", () => {
    const o = rect({ w: 300, outline: "none", text: "A few words here", angle: 90 });
    const reach = 2;
    expect(hits(o, 150, 50, reach, measure)).toBe(true);
    // Up along the words, and beside them where they were before the turn.
    expect(hits(o, 150, 50 - 80, reach, measure)).toBe(true);
    expect(hits(o, 150 - 80, 50, reach, measure)).toBe(false);
  });
});

describe("connect dots at an angle", () => {
  it("stand outside the turned sides", () => {
    const upright = dotsOf(rect(), 1);
    for (const d of dotsOf(rect({ angle: 30 }), 1)) {
      const before = upright.find((u) => u.side === d.side)!;
      expect(d).toMatchObject(near(turnedPlace(before, { x: 100, y: 50 }, 30)));
    }
  });

  it("make a copy at the same angle, further along the direction of the dot", () => {
    const o = rect({ angle: 30 });
    const copy = copyBeside(o, "right", [o], measure) as ShapeObject;
    expect(copy).toMatchObject({ angle: 30, w: 200, h: 100 });
    const [dx, dy] = [copy.x - o.x, copy.y - o.y];
    expect(dy / dx).toBeCloseTo(Math.tan(Math.PI / 6), 6);
    expect(dx).toBeGreaterThan(0);
  });

  it("end at the side facing the arrow with Same again, and give an upright shape of another kind", () => {
    const o = rect({ angle: 90 });
    const [from, to] = [{ x: 100, y: 150 }, { x: 100, y: 400 }];
    const same = addedAt("same", o, from, to, DEFAULT_STYLE, measure);
    expect(same.object).toMatchObject({ angle: 90 });
    expect(connectionPoint(same.object, same.side, measure)).toEqual(near(to));
    // Further down on the board is the right side's direction, so the arrow comes to the left one.
    expect(same.side).toBe("left");
    expect(addedAt("ellipse", o, from, to, DEFAULT_STYLE, measure).object).not.toHaveProperty("angle");
  });
});

describe("a connector at a turned shape", () => {
  it("keeps its place on it while that turns", () => {
    const line: ConnectorObject = { id: "c", type: "connector", x1: 400, y1: 50, x2: 200, y2: 50, color: "#1e1e1e", width: 2, end: { id: "r", fx: 1, fy: 0.5 } };
    const { ctx } = selecting(rect(), line);
    ctx.commit(rotate("right", ctx.board.objects, new Set(["r"]), measure)!);
    const objects = ctx.board.objects.map((o) => ({ ...o }));
    placeBoundEnds(objects, measure);
    expect(objects[1]).toMatchObject({ x2: 100, y2: 150 });
  });
});

describe("an arc at an angle", () => {
  /** On its own a quarter from the top to the right; the angles count before the turn. */
  const quarter = (more: Partial<ShapeObject> = {}) => rect({ shape: "arc", h: 200, arcStart: 0, arcEnd: 90, angle: 90, ...more });
  const line = (more: Partial<ConnectorObject>): ConnectorObject => ({ id: "c", type: "connector", x1: 500, y1: 100, x2: 0, y2: 0, color: "#1e1e1e", width: 2, ...more });

  it("has its handles at its ends on the board", () => {
    expect(arcHandles(quarter(), 1)).toEqual([{ ...near({ x: 200, y: 100 }), which: "arcStart" }, { ...near({ x: 100, y: 200 }), which: "arcEnd" }]);
  });

  it("gets its end where the pointer is, counted from its own top", () => {
    const { tool, now } = selecting(quarter());
    drag(tool, [{ x: 100, y: 200 }, { x: 50, y: 150 }, { x: 0, y: 100 }]);
    expect(now()).toEqual(quarter({ arcEnd: 180 }));
    // With Shift in steps of its own angles: 57° of its own, which are 87° on the board turned by 30°.
    const other = selecting(quarter({ angle: 30 }));
    const to = boardPlace({ x: 100 + 90 * Math.sin((57 * Math.PI) / 180), y: 100 - 90 * Math.cos((57 * Math.PI) / 180) }, quarter({ angle: 30 }));
    drag(other.tool, [boardPlace({ x: 200, y: 100 }, quarter({ angle: 30 })), to], { shiftKey: true });
    expect(other.now()).toEqual(quarter({ angle: 30, arcEnd: 60 }));
  });

  it("is hit at what is drawn of it, and its text anywhere in the turned ellipse", () => {
    const [drawn, upright] = [{ x: 170.7, y: 170.7 }, { x: 170.7, y: 29.3 }];
    expect([drawn, upright].map((p) => hits(quarter(), p.x, p.y, 2, measure))).toEqual([true, false]);
    const wide = quarter({ h: 100 });
    // On the board it is 100 wide and 200 high, about (100, 50).
    expect([insideShape(wide, 100, -40), insideShape(wide, 10, 50)]).toEqual([true, false]);
  });

  it("takes up the room of its whole ellipse, as an upright one does", () => {
    const o = quarter({ h: 100, angle: 45 });
    const half = Math.hypot(100, 50) / Math.SQRT2;
    const box = bounds(o, measure);
    expect([box.x, box.y, box.w, box.h].map((v) => Math.round(v))).toEqual([100 - half, 50 - half, 2 * half, 2 * half].map((v) => Math.round(v)));
    expect(insideBox(o, { x: box.x - 1, y: box.y - 1, w: box.w + 2, h: box.h + 2 }, measure)).toBe(true);
    // A box around the drawn quarter alone does not select it.
    expect(insideBox(quarter(), { x: 95, y: 95, w: 110, h: 110 }, measure)).toBe(false);
  });

  it("holds the ends of connectors on what is drawn of it on the board", () => {
    const { arcStart: _start, arcEnd: _end, ...knob } = quarter();
    const ends = (o: ShapeObject, fx: number, fy: number) => {
      const objects = [o, line({ end: { id: "r", fx, fy } })];
      placeBoundEnds(objects, measure);
      const { x2, y2 } = objects[1] as ConnectorObject;
      return { x: x2, y: y2 };
    };
    expect(ends(knob, 0.5, 0)).toEqual(near({ x: 200, y: 100 }));
    const { angle: _angle, ...upright } = knob;
    // At the gap it is the place it has upright, turned with the arc.
    expect(ends(knob, 0.5, 1)).toEqual(near(turnedPlace(ends(upright, 0.5, 1), { x: 100, y: 100 }, 90)));
    // The pointer in the gap, which is at the left on the board.
    expect(onForm(knob, 0, 100, measure)).toEqual(near(ends(knob, 0.5, 1)));
    // Out of the hole of a ring segment, halfway into the ring on the board.
    expect(onForm(quarter({ fill: "#a5d8ff", hole: 0.5 }), 110, 110, measure)).toEqual(near({ x: 100 + 75 * Math.SQRT1_2, y: 100 + 75 * Math.SQRT1_2 }));
  });

  it("offers its connection points on what is drawn, turned", () => {
    const { arcStart: _start, arcEnd: _end, ...knob } = quarter();
    expect(connectionPoint(knob, "top", measure)).toEqual(near({ x: 200, y: 100 }));
  });

  it("is exported turned as one, with its text in the middle", () => {
    const o = quarter({ h: 100, text: "42 %" });
    const svg = toSvg([o], measure, (size) => size * 0.8, "transparent")!;
    expect(svg).toContain('transform="rotate(90 100 50)"');
    const area = exportArea([o], measure)!;
    expect(area.h).toBeGreaterThan(200);
    expect(area.w).toBeLessThan(200);
  });
});

describe("a flat end at a turned shape", () => {
  it("runs on into the outline as at a diamond of the same form", () => {
    const line: ConnectorObject = { id: "c", type: "connector", x1: -300, y1: 40, x2: 0, y2: 0, color: "#1e1e1e", width: 16, ends: "flat", end: { id: "r", fx: 0.5, fy: 0.5 } };
    const ending = (target: ShapeObject, o = line) => {
      const objects = [target, { ...o }];
      placeBoundEnds(objects, measure);
      const placed = objects[1] as ConnectorObject;
      const [x, y] = connectorGeometry(placed, outlinesIn(placed, objects, measure)).line.slice(-2);
      return { x: x!, y: y! };
    };
    const side = 100 * Math.SQRT2;
    const square = rect({ x: 100 - side / 2, y: 100 - side / 2, w: side, h: side, angle: 45 });
    const diamond = rect({ shape: "diamond", h: 200 });
    expect(ending(square)).toEqual(near(ending(diamond)));
    const { ends: _ends, ...round } = line;
    expect(ending(square).x - ending(square, round).x).toBeGreaterThan(1);
  });
});
