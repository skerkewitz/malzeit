// The trails of the laser pointer: how they fade, and what of them travels (laser-pointer spec, ADR-6J41JTXY).
import { describe, expect, it } from "vitest";
import { FADE, HELD, HOLD, MAX_TRAIL_POINTS, MAX_TRAILS, OwnTrails, strengthAt, Trails } from "../src/engine/laser";

const p = (x: number, y = 0) => ({ x, y });

describe("how a trail fades", () => {
  it("keeps a point while the button is held, long enough for a circle", () => {
    expect(strengthAt({ ended: null }, 0, HELD)).toBe(1);
    expect(strengthAt({ ended: null }, 0, HELD + FADE / 2)).toBeCloseTo(0.5);
    expect(strengthAt({ ended: null }, 0, HELD + FADE)).toBe(0);
  });

  it("fades the end a second after it was drawn, and the start before it", () => {
    const trail = { ended: 1000 };
    expect(strengthAt(trail, 1000, 1000 + HOLD)).toBe(1);
    expect(strengthAt(trail, 1000, 1000 + HOLD + FADE)).toBe(0);
    const now = 1000 + HOLD;
    const along = [0, 250, 500, 750, 1000].map((at) => strengthAt(trail, at, now));
    expect(along).toEqual([...along].sort((a, b) => a - b));
    expect(along[0]).toBeLessThan(1);
  });

  it("does not jump when the button comes up", () => {
    for (const at of [0, 500, 2000, HELD, HELD + 300, HELD + 900]) {
      const now = HELD + 1000;
      expect(strengthAt({ ended: now }, now - at, now)).toBeCloseTo(strengthAt({ ended: null }, now - at, now));
    }
  });
});

describe("the user's trails on their way to the others", () => {
  it("sends each point once, with its age, and says that the button came up", () => {
    const own = new OwnTrails();
    own.begin(p(1, 2), 1000);
    own.add([p(3.14159, 4)], 1010);
    expect(own.take(1030)).toEqual([{ id: 1, points: [1, 2, 30, 3.14, 4, 20] }]);
    expect(own.take(1060)).toEqual([]);
    own.end(1070);
    expect(own.take(1090)).toEqual([{ id: 1, points: [], ended: true }]);
    expect(own.take(1120)).toEqual([]);
  });

  it("spreads the points the browser put into one move over the time since the last", () => {
    const own = new OwnTrails();
    own.begin(p(0), 1000);
    own.add([p(10), p(20)], 1010);
    expect(own.take(1010)[0]!.points).toEqual([0, 0, 10, 10, 0, 5, 20, 0, 0]);
  });

  it("never sends more than a message may hold, and the rest with the next", () => {
    const own = new OwnTrails();
    own.begin(p(0), 1000);
    own.add(Array.from({ length: MAX_TRAIL_POINTS + 99 }, (_, i) => p(i + 1)), 1010);
    own.end(1011);
    const [first, second] = [own.take(1020), own.take(1050)];
    expect(first).toHaveLength(1);
    expect(first[0]!.points).toHaveLength(3 * MAX_TRAIL_POINTS);
    expect(first[0]!.ended).toBeUndefined();
    expect(second[0]!.points).toHaveLength(3 * 100);
    expect(second[0]!.ended).toBe(true);

    for (let i = 0; i < MAX_TRAILS + 2; i++) {
      own.begin(p(i), 1100 + i);
      own.end(1100 + i);
    }
    expect([own.take(1200).length, own.take(1230).length, own.take(1260).length]).toEqual([MAX_TRAILS, 2, 0]);
  });

  it("forgets what nobody took in time, as without a room", () => {
    const own = new OwnTrails();
    own.begin(p(0), 0);
    own.add([p(5)], 10);
    own.end(20);
    own.begin(p(9), 10_000);
    expect(own.take(10_000)).toEqual([{ id: 2, points: [9, 0, 0] }]);
  });

  it("gives up a trail: it is gone here, and the others are told", () => {
    const own = new OwnTrails();
    own.begin(p(0), 0);
    own.take(0);
    own.add([p(5)], 10);
    own.drop(20);
    expect(own.shown.visible(20)).toEqual([]);
    expect(own.take(30)).toEqual([{ id: 1, points: [], dropped: true }]);
  });
});

describe("the trails of others", () => {
  it("shows a trail as it was drawn, whatever the clocks say", () => {
    const [own, theirs] = [new OwnTrails(), new Trails()];
    own.begin(p(0), 1000);
    own.add([p(10)], 1010);
    theirs.receive(own.take(1030), 777_030);
    own.add([p(20)], 1050);
    own.end(1060);
    theirs.receive(own.take(1060), 777_060);
    expect(theirs.visible(777_060)).toEqual([{ id: 1, points: [{ x: 0, y: 0, at: 777_000 }, { x: 10, y: 0, at: 777_010 }, { x: 20, y: 0, at: 777_050 }], ended: 777_060 }]);
    expect(theirs.visible(777_060 + HOLD + FADE)).toEqual([]);
  });

  it("does not run backwards when a message was faster than the one before", () => {
    const theirs = new Trails();
    theirs.receive([{ id: 1, points: [0, 0, 0] }], 1000);
    theirs.receive([{ id: 1, points: [5, 0, 20] }], 1010);
    expect(theirs.visible(1010)[0]!.points.map(({ at }) => at)).toEqual([1000, 1000]);
  });

  it("goes at once when it was given up, and takes no notice of what is no trail", () => {
    const theirs = new Trails();
    theirs.receive([{ id: 1, points: [0, 0, 0] }], 0);
    for (const wrong of [null, "x", [null], [{ id: "1", points: [] }], [{ id: 1, points: ["a", 0, 0] }], [{ id: 1 }]]) theirs.receive(wrong, 0);
    expect(theirs.visible(0)).toHaveLength(1);
    theirs.receive([{ id: 1, points: [], dropped: true }], 10);
    expect(theirs.visible(10)).toEqual([]);
  });
});
