// selection spec, "Select connected": the search through the connections.
import { describe, expect, it } from "vitest";
import { connected, ConnectedCheck } from "../src/engine/connected";
import type { BoardObject, FrameObject } from "../src/engine/types";
import { box, segment } from "./fakeToolContext";

/** A connector whose ends stick to the objects `start` and `end`; without one the end is loose. */
function line(id: string, start?: string, end?: string): BoardObject {
  const bound = (target: string) => ({ id: target, fx: 0.5, fy: 0.5 });
  return { ...segment(id, 0, 0, 100, 0), ...(start && { start: bound(start) }), ...(end && { end: bound(end) }) } as BoardObject;
}
const boxes = (ids: string): BoardObject[] => [...ids].map((id) => box(id, 0, 0));
const grouped = (o: BoardObject, ...groups: string[]): BoardObject => ({ ...o, groups });
const locked = (o: BoardObject): BoardObject => ({ ...o, locked: true });
const frame = (id: string): FrameObject => ({ id, type: "frame", x: 0, y: 0, w: 500, h: 500, name: id });

/** What is selected after the command on `ids`, sorted. */
const from = (objects: BoardObject[], ...ids: string[]) => [...connected(objects, ids)].sort().join(" ");

describe("connected", () => {
  it("follows connectors both ways, whichever way they point", () => {
    const objects = [...boxes("abcd"), line("ab", "a", "b"), line("cb", "c", "b")];
    for (const id of ["a", "b", "c", "ab", "cb"]) expect(from(objects, id)).toBe("a ab b c cb");
    expect(from(objects, "d")).toBe("d");
  });

  it("ends in a cycle, with two lines between the same objects and with a line from an object to itself", () => {
    const objects = [...boxes("abc"), line("ab", "a", "b"), line("bc", "b", "c"), line("ca", "c", "a"), line("ba", "b", "a"), line("aa", "a", "a")];
    expect(from(objects, "b")).toBe("a aa ab b ba bc c ca");
  });

  it("starts from everything selected", () => {
    const objects = [...boxes("abcdef"), line("ab", "a", "b"), line("cd", "c", "d"), line("ef", "e", "f")];
    expect(from(objects, "a", "d")).toBe("a ab b c cd d");
  });

  it("takes a connector with one loose end, and none with two", () => {
    const objects = [...boxes("a"), line("in", undefined, "a"), line("out", "a"), line("loose")];
    expect(from(objects, "a")).toBe("a in out");
    expect(from(objects, "out")).toBe("a in out");
    expect(from(objects, "loose")).toBe("loose");
  });

  it("takes a group whole and goes on from all its members", () => {
    const [a, b, c, d] = boxes("abcd");
    const objects = [a, grouped(b, "g"), grouped(c, "g"), d, line("ab", "a", "b"), line("cd", "c", "d")];
    expect(from(objects, "a")).toBe("a ab b c cd d");
    // One member picked inside the group stands for the group too.
    expect(from(objects, "b")).toBe("a ab b c cd d");
  });

  it("takes the outermost of nested groups, and a connector's own group", () => {
    const [a, b, c, d, e] = boxes("abcde");
    const objects = [a, grouped(b, "in", "out"), grouped(c, "in", "out"), grouped(d, "out"), grouped(e, "pair"), line("ab", "a", "b"), grouped(line("de", "d"), "pair")];
    expect(from(objects, "a")).toBe("a ab b c d de e");
  });

  it("leaves locked objects out and does not go on past them", () => {
    const [a, b, c] = boxes("abc");
    expect(from([a, locked(b), c, line("ab", "a", "b"), line("bc", "b", "c")], "a")).toBe("a ab");
    expect(from([a, b, locked(line("ab", "a", "b"))], "a")).toBe("a");
    // One locked member locks its group.
    expect(from([a, grouped(b, "g"), locked(grouped(c, "g")), line("ab", "a", "b")], "a")).toBe("a ab");
    // Nothing to start from.
    expect(from([locked(a), b, line("ab", "a", "b")], "a")).toBe("");
  });

  it("takes a frame and its other connectors, not what is in it, nor the frame of an object", () => {
    const [a, b, c, d] = boxes("abcd");
    const objects = [frame("f"), a, { ...b, frame: "f" }, { ...c, frame: "f" }, d, line("af", "a", "f"), line("bc", "b", "c"), line("fd", "f", "d")];
    expect(from(objects, "a")).toBe("a af d f fd");
    expect(from(objects, "f")).toBe("a af d f fd");
    expect(from(objects, "b")).toBe("b bc c");
  });

  it("passes over a binding to what is gone or holds no ends, such as another connector", () => {
    const objects = [...boxes("ab"), line("gone", "a", "x"), line("ab", "a", "b"), line("on", undefined, "ab")];
    expect(from(objects, "a")).toBe("a ab b gone");
    expect(from(objects, "x")).toBe("");
  });

  it("goes through a chain of 20,000 objects and a hub with as many lines", () => {
    const n = 20_000;
    const chain = Array.from({ length: n }, (_, i) => [box(`b${i}`, 0, 0), line(`l${i}`, `b${i}`, `b${i + 1}`)]).flat();
    expect(connected(chain, ["b0"]).size).toBe(2 * n);
    const hub = [box("hub", 0, 0), ...Array.from({ length: n }, (_, i) => [box(`b${i}`, 0, 0), line(`l${i}`, "hub", `b${i}`)]).flat()];
    expect(connected(hub, ["b7"]).size).toBe(2 * n + 1);
    // The size is the point: two boards of 40,000 objects take a busy machine seconds (issue #561).
  }, 30_000);
});

describe("ConnectedCheck", () => {
  it("says whether anything would be added", () => {
    const check = new ConnectedCheck([...boxes("abc"), line("ab", "a", "b")]);
    expect(check.adds(["a"])).toBe(true);
    expect(check.adds(["a", "b", "ab"])).toBe(false);
    expect(check.adds(["c"])).toBe(false);
    expect(check.adds([])).toBe(false);
  });

  it("searches again only for other objects or after a change to the board", () => {
    const objects = boxes("ab");
    const check = new ConnectedCheck(objects);
    expect(check.adds(["a"])).toBe(false);
    objects.push(line("ab", "a", "b"));
    // Not told of the change, it gives the answer it has.
    expect(check.adds(["a"])).toBe(false);
    expect(check.adds(["b"])).toBe(true);
    objects.pop();
    expect(check.adds(["b"])).toBe(true);
    check.boardChanged();
    expect(check.adds(["b"])).toBe(false);
  });
});
