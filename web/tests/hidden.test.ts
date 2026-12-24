// What frames hide wholly, which a box and a lasso pass over (frames spec, "Behind a frame").
import { describe, expect, it } from "vitest";
import { hiddenByFrames } from "../src/engine/hidden";
import type { BoardObject } from "../src/engine/types";
import { box, measure, segment } from "./fakeToolContext";

const frame = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "frame", x, y, w, h, name: id, ...more }) as BoardObject;
const filled = (o: BoardObject) => ({ ...o, fill: "#fff" }) as BoardObject;

/** Whether the frames, which are drawn after it, hide `o`. */
const hidden = (o: BoardObject, ...frames: BoardObject[]) => hiddenOn([o, ...frames], o);
const hiddenOn = (objects: BoardObject[], o: BoardObject) => hiddenByFrames(objects, new Set([o.id]), measure, 1).has(o.id);

describe("hiddenByFrames", () => {
  const f = frame("f", 0, 0, 200, 200);

  it("is so for what lies wholly behind a frame, and not for what is beside or in front of it", () => {
    const o = box("a", 50, 50);
    expect(hidden(o, f)).toBe(true);
    expect(hidden(box("a", 300, 50), f)).toBe(false);
    expect(hiddenOn([f, o], o)).toBe(false);
  });

  it("is not so when a part sticks out, the outline's width included", () => {
    expect(hidden(box("a", 150, 50), f)).toBe(false);
    expect(hidden(box("a", 100, 50), f)).toBe(false);
    expect(hidden(box("a", 99, 50), f)).toBe(true);
  });

  it("goes by all frames together", () => {
    const g = frame("g", 200, 0, 200, 200);
    expect(hidden(box("a", 150, 50), f, g)).toBe(true);
    expect(hidden(box("a", 150, 50), f, frame("g", 210, 0, 200, 200))).toBe(false);
  });

  it("goes by what is drawn, not by the box around it", () => {
    const g = frame("g", 200, 200, 200, 200);
    // Along the diagonal of the two frames, and across the other one.
    expect(hidden(segment("l", 50, 60, 350, 340), f, g)).toBe(false);
    expect(hidden(segment("l", 50, 50, 350, 350), frame("f", 0, 0, 210, 210), g)).toBe(true);
    expect(hidden(segment("l", 350, 50, 50, 350), f, g)).toBe(false);
    // The corner of the ellipse's box is outside the frame, the ellipse is not.
    const ellipse = { ...filled(box("e", 20, 20)), shape: "ellipse" } as BoardObject;
    const [low, wide] = [frame("f", 0, 30, 200, 170), frame("g", 35, 0, 70, 200)];
    expect(hidden(ellipse, low, wide)).toBe(true);
    expect(hidden(filled(box("e", 20, 20)), low, wide)).toBe(false);
  });

  it("finds a thin line that sticks out far away", () => {
    expect(hidden(segment("l", 100, 100, 9000, 7123), f)).toBe(false);
  });

  it("counts the title of a frame, where one is drawn", () => {
    const [back, front] = [frame("Till", 20, 0, 100, 100), frame("f", 0, 0, 200, 200, { layer: true })];
    expect(hidden(back, front)).toBe(false);
    expect(hidden({ ...back, y: 50 } as BoardObject, front)).toBe(true);
    const shop = frame("s", -50, -50, 400, 400);
    const inner = { ...back, frame: "s" } as BoardObject;
    expect(hiddenOn([shop, inner, front], inner)).toBe(true);
  });

  it("counts any part of a frame that is left, also with its title covered", () => {
    const back = frame("Till", 20, 50, 100, 300);
    expect(hidden(back, f)).toBe(false);
    expect(hidden(back, f, frame("g", 0, 200, 200, 200))).toBe(true);
  });

  it("says it of the asked objects alone, all in one pass", () => {
    const [a, b, c] = [box("a", 50, 50), box("b", 60, 60), box("c", 500, 50)];
    expect([...hiddenByFrames([a, b, c, f], new Set(["a", "c"]), measure, 1)]).toEqual(["a"]);
    expect(hiddenByFrames([a, b, c], new Set(["a", "b", "c"]), measure, 1).size).toBe(0);
  });
});
