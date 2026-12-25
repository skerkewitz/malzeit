// Elbows that go round the two objects they connect (connectors spec, "An elbow goes round its objects").
import { describe, expect, it } from "vitest";
import { connectorGeometry, geometryOf, elbowHandles, elbowSegmentMoved, elbowTidied, sameWay, type Outlines } from "../src/engine/connectorPath";
import { deriveConnectors } from "../src/engine/connectors";
import type { ConnectorObject, ShapeObject } from "../src/engine/types";

type Rect = [x: number, y: number, w: number, h: number];
type Place = readonly [fx: number, fy: number];
const [RIGHT, BOTTOM, LEFT, TOP]: Place[] = [[1, 0.5], [0.5, 1], [0, 0.5], [0.5, 0]];
const SIDES = [RIGHT, BOTTOM, LEFT, TOP];
const NAMES = new Map([[RIGHT, "right"], [BOTTOM, "bottom"], [LEFT, "left"], [TOP, "top"]]);
const A: Rect = [0, 0, 100, 80];

const corners = ([x, y, w, h]: Rect) => [x, y, x + w, y, x + w, y + h, x, y + h];
const outlinesOf = (a: Rect, b: Rect): Outlines => ({ start: corners(a), end: corners(b), widths: { start: 3, end: 3 } });

/** An elbow from the place `s` of the rectangle `a` to the place `e` of `b`. */
function elbow(a: Rect, b: Rect, s: Place, e: Place, props: Partial<ConnectorObject> = {}): ConnectorObject {
  const [x1, y1, x2, y2] = [a[0] + s[0] * a[2], a[1] + s[1] * a[3], b[0] + e[0] * b[2], b[1] + e[1] * b[3]];
  return { id: "l", type: "connector", route: "elbow", color: "#1e1e1e", width: 3, x1, y1, x2, y2, start: { id: "a", fx: s[0], fy: s[1] }, end: { id: "b", fx: e[0], fy: e[1] }, ...props };
}

const wayOf = (o: ConnectorObject, outlines: Outlines) => connectorGeometry(o, outlines).path;
/** The way an elbow had before it went round anything: one the user bent keeps it, here by next to nothing. */
const plain = (o: ConnectorObject, outlines: Outlines) => wayOf({ ...o, bend: Number.MIN_VALUE }, outlines);

/** Whether a way runs through the inside of `rect`. */
function crosses(way: number[], [x, y, w, h]: Rect): boolean {
  for (let i = 0; i + 3 < way.length; i += 2) {
    const [ax, ay, bx, by] = way.slice(i, i + 4);
    if (Math.max(ax, bx) > x + 0.01 && Math.min(ax, bx) < x + w - 0.01 && Math.max(ay, by) > y + 0.01 && Math.min(ay, by) < y + h - 0.01) return true;
  }
  return false;
}

/** Every side to every side, with the second box of the size `w` x `h` in 8 places round the first. */
function* cases(w: number, h: number, gap: number): Generator<{ name: string; b: Rect; s: Place; e: Place }> {
  for (const dx of [-1, 0, 1]) {
    for (const dy of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const b: Rect = [dx < 0 ? -gap - w : dx ? A[2] + gap : 20, dy < 0 ? -gap - h : dy ? A[3] + gap : 10, w, h];
      for (const s of SIDES) for (const e of SIDES) yield { name: `${b} ${NAMES.get(s)} to ${NAMES.get(e)}`, b, s, e };
    }
  }
}

describe("an elbow between two boxes", () => {
  const sizes = [[100, 80], [300, 60], [40, 200], [30, 30]] as const;
  it.each(sizes.flatMap(([w, h]) => [24, 30, 50, 100, 400].map((gap) => [w, h, gap] as const)))("of %i x %i, %i apart, runs through neither, and keeps its way where it did not before", (w, h, gap) => {
    let before = 0;
    for (const { name, b, s, e } of cases(w, h, gap)) {
      const outlines = outlinesOf(A, b);
      const o = elbow(A, b, s, e);
      const [old, now] = [plain(o, outlines), wayOf(o, outlines)];
      expect(crosses(now, A) || crosses(now, b), name).toBe(false);
      for (let i = 0; i + 3 < now.length; i += 2) expect(now[i] === now[i + 2] || now[i + 1] === now[i + 3], name).toBe(true);
      const arrow = { ...o, endHead: "arrow" as const };
      if (crosses(old, A) || crosses(old, b)) before++;
      else for (const kind of [o, arrow]) expect(wayOf(kind, outlines), name).toEqual(plain(kind, outlines));
    }
    // Most of the 128 did, as the issue counted.
    expect(before).toBeGreaterThan(90);
  });

  it("runs through neither from any place on them, wide, tall or square", () => {
    const places = [0, 0.14, 0.4, 0.5, 0.95].flatMap((fx) => [0, 0.25, 0.5, 0.8].map((fy): Place => [fx, fy]));
    // Of the other end one place near each side, a corner and one deep inside.
    const others: Place[] = [[0.14, 0.25], [0.97, 0.4], [0.5, 0], [0.7, 0.9], [0, 1], [0.4, 0.5]];
    const forms = [[500, 80], [80, 500], [100, 100]] as const;
    let through = 0;
    for (const [aw, ah] of forms) {
      for (const [bw, bh] of forms) {
        const a: Rect = [0, 0, aw, ah];
        for (const gap of [24, 100]) {
          for (const b of [[aw + gap, 10, bw, bh], [20, ah + gap, bw, bh], [-bw - gap, ah + gap, bw, bh]] as Rect[]) {
            const outlines = outlinesOf(a, b);
            for (const s of places) {
              for (const e of others) {
                const way = wayOf(elbow(a, b, s, e), outlines);
                if (crosses(way, a) || crosses(way, b)) through++;
              }
            }
          }
        }
      }
    }
    expect(through).toBe(0);
  });

  it("goes the way it always went where there is no room", () => {
    for (const gap of [0, 10, 20]) {
      for (const { name, b, s, e } of cases(100, 80, gap)) {
        const outlines = outlinesOf(A, b);
        const now = wayOf(elbow(A, b, s, e), outlines);
        if (crosses(now, A) || crosses(now, b)) expect(now, name).toEqual(plain(elbow(A, b, s, e), outlines));
      }
    }
    // Overlapping, one in the other, and an end inside the other box.
    for (const b of [[50, 40, 100, 80], [20, 20, 40, 40], [90, 20, 200, 40]] as Rect[]) {
      for (const s of SIDES) for (const e of SIDES) expect(wayOf(elbow(A, b, s, e), outlinesOf(A, b))).toEqual(plain(elbow(A, b, s, e), outlinesOf(A, b)));
    }
  });

  it("takes the fewest turns, and of these the shorter way", () => {
    // The steps of issue #360: out to the right, down between the boxes, across and into the left side.
    expect(wayOf(elbow([150, 200, 100, 80], [180, 330, 100, 80], RIGHT, LEFT), outlinesOf([150, 200, 100, 80], [180, 330, 100, 80]))).toEqual([250, 240, 274, 240, 274, 305, 156, 305, 156, 370, 180, 370]);
    // Left to left turns twice, beyond the box that reaches farther.
    const aside: Rect = [90, 130, 100, 80];
    expect(wayOf(elbow(A, aside, LEFT, LEFT), outlinesOf(A, aside))).toEqual([0, 40, -24, 40, -24, 170, 90, 170]);
    // Over the top, as the second box lies higher.
    const beside: Rect = [200, -30, 100, 100];
    expect(wayOf(elbow(A, beside, LEFT, LEFT), outlinesOf(A, beside))).toEqual([0, 40, -24, 40, -24, -24, 150, -24, 150, 20, 200, 20]);
  });

  it("does not switch between two ways over and over while a box is dragged past the other", () => {
    const drags: ((t: number) => Rect)[] = [(t) => [t - 400, 110, 120, 60], (t) => [t - 400, 140, 120, 60], (t) => [130, t - 400, 120, 60], (t) => [t - 400, t * 0.8 - 300, 120, 60], (t) => [t - 400, 400 - t, 120, 60]];
    for (const [n, at] of drags.entries()) {
      for (const s of SIDES) {
        for (const e of SIDES) {
          let last: number[] = [];
          let jumps = 0;
          for (let t = 0; t < 900; t += 3) {
            const b = at(t);
            // Its inner corners move by no more than the box does, unless it takes another way.
            const way = wayOf(elbow(A, b, s, e), outlinesOf(A, b));
            if (last.length && (way.length !== last.length || way.some((v, i) => Math.abs(v - last[i]) > 9))) jumps++;
            last = way;
          }
          expect(jumps, `drag ${n}, ${NAMES.get(s)} to ${NAMES.get(e)}`).toBeLessThanOrEqual(8);
        }
      }
    }
    // 19,200 ways take half a second; on a busy machine it can pass Vitest's limit of 5 s (issue #455).
  }, 60_000);
});

it("is derived again when an object it sticks to changes, although the elbow itself did not", () => {
  const shape = (id: string, [x, y, w, h]: Rect): ShapeObject => ({ id, type: "shape", shape: "rect", x, y, w, h, color: "#1e1e1e", width: 3 });
  const o = elbow(A, [200, 130, 100, 80], BOTTOM, LEFT);
  const measure = () => 0;
  deriveConnectors([shape("a", A), shape("b", [200, 130, 100, 80]), o], measure);
  const before = geometryOf(o);
  deriveConnectors([shape("a", A), shape("b", [200, 130, 100, 80]), o], measure);
  expect(geometryOf(o)).toBe(before);
  // Wider to the left, with the end where it was: now it is inside.
  deriveConnectors([shape("a", A), shape("b", [160, 130, 140, 80]), o], measure);
  expect(geometryOf(o).path.slice(-2)).toEqual([160, 170]);
});

describe("what an elbow does not go round", () => {
  const below: Rect = [30, 130, 100, 80];
  const outlines = outlinesOf(A, below);

  it("keeps the shape the user gave it, also through a box", () => {
    const bent = elbow(A, below, RIGHT, LEFT, { bend: 10 });
    expect(crosses(wayOf(bent, outlines), A)).toBe(true);
    const shaped = elbow(A, below, RIGHT, LEFT, { legs: [{ axis: "x", t: 0.5, d: 0 }] });
    expect(crosses(wayOf(shaped, outlines), A)).toBe(true);
  });

  it("is a frame, or an object it stays inside", () => {
    const o = elbow(A, below, RIGHT, LEFT);
    const frame = { ...outlines, open: { start: true, end: true } };
    expect(wayOf(o, frame)).toEqual(plain(o, frame));
    const picture: Rect = [0, 0, 400, 300];
    const inside: ConnectorObject = { ...elbow(picture, picture, [0.5, 0.5], [0.2, 0.7]), end: { id: "a", fx: 0.2, fy: 0.7, exact: true }, start: { id: "a", fx: 0.6, fy: 0.5, exact: true } };
    expect(wayOf(inside, outlinesOf(picture, picture))).toEqual(plain(inside, outlinesOf(picture, picture)));
  });

  it("keeps a way that only starts deep inside and leaves by another side", () => {
    const o = elbow(A, below, [0.7, 0.5], [0.3, 0]);
    expect(wayOf(o, outlines)).toEqual([60, 80, 60, 130]);
  });

  it("goes round the one box of an elbow with a free end", () => {
    const { end: _, ...free } = elbow(A, below, RIGHT, LEFT, { x2: -200, y2: 60 });
    const way = wayOf(free, { start: corners(A), end: null });
    expect(crosses(way, A)).toBe(false);
    // Level into the free end, along the larger distance to the start.
    expect(way.slice(-4)).toEqual([-112, 60, -200, 60]);
  });

  it("goes round an object from one side of it to another", () => {
    const own = elbow(A, A, RIGHT, LEFT, { end: { id: "a", fx: 0, fy: 0.5 } });
    expect(wayOf(own, outlinesOf(A, A))).toEqual([100, 40, 124, 40, 124, -24, -24, -24, -24, 40, 0, 40]);
  });
});

describe("the segments of an elbow that goes round its boxes (move-and-resize spec, 'Shape an elbow by its segments')", () => {
  it("move alone and stay connected, from every side to every side", () => {
    for (const { name, b, s, e } of cases(120, 60, 60)) {
      const outlines = outlinesOf(A, b);
      const o = elbow(A, b, s, e);
      const handles = elbowHandles(o, outlines);
      if (sameWay(o, { ...o, bend: Number.MIN_VALUE }, outlines)) continue;
      for (const handle of handles.filter((h) => !h.adds)) {
        // Little enough that the segment keeps the least room there is beside its box.
        const by = 8;
        const moved = elbowSegmentMoved(o, handle.segment, handle.place + by, outlines);
        expect(moved.legs, name).toHaveLength(handles.length - 2);
        expect(moved, name).not.toHaveProperty("bend");
        const after = elbowHandles(moved, outlines);
        expect(after.map((h) => h.axis), name).toEqual(handles.map((h) => h.axis));
        after.forEach((h, i) => expect(h.place, `${name}, ${i}`).toBeCloseTo(handles[i].place + (i === handle.segment ? by : 0), 6));
        // Back where it was, it goes round by itself again.
        const back = elbowTidied(elbowSegmentMoved(moved, handle.segment, handle.place, outlines), outlines);
        expect(back.legs, name).toBeUndefined();
      }
    }
  });
});
