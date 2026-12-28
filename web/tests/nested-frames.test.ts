// Frames in frames (frames spec, ADR-6J0YKWCT): how a frame gets into another one, what works through
// all levels, and the drawing order. The rules both the app and the agent's tool have are in
// frame-cases.test.ts.
import { describe, expect, it } from "vitest";
import { arrange, type ArrangeCommand } from "../src/engine/arrange";
import { applyOp, type Op } from "../src/engine/board";
import { copiesAt } from "../src/engine/clipboard";
import { remove } from "../src/engine/commands";
import { adopted, innerFrames, joins, uncovered } from "../src/engine/frames";
import { withContents } from "../src/engine/frameTree";
import { flowchartOf } from "../src/engine/flowchartSource";
import { inOrder } from "../src/engine/order";
import type { BoardObject, FrameObject } from "../src/engine/types";
import { smallestSquares, squaresGrid } from "../src/engine/layoutGrid";
import { ShapeTool } from "../src/engine/tools/shape";
import { box, drag, fakeToolContext, measure } from "./fakeToolContext";

const frame = (id: string, x: number, y: number, w: number, h: number, more: Partial<FrameObject> = {}): FrameObject => ({ id, type: "frame", x, y, w, h, name: id, ...more });
const put = (o: BoardObject, more: Partial<BoardObject>): BoardObject => ({ ...o, ...more }) as BoardObject;

/** The board after `op` and what follows from it, in drawing order. */
function after(objects: readonly BoardObject[], op: Op | null): BoardObject[] {
  const out = structuredClone(objects) as BoardObject[];
  if (!op) return inOrder(out);
  applyOp(out, op);
  for (const { after } of joins(out, op, measure)) out[out.findIndex((o) => o.id === after.id)] = after;
  return inOrder(out);
}
function set(objects: readonly BoardObject[], ...patches: (Partial<FrameObject> & { id: string })[]): Op {
  const items = patches.map((patch) => {
    const before = objects.find((o) => o.id === patch.id)!;
    return { before, after: put(before, patch as Partial<BoardObject>) };
  });
  return { kind: "update", items };
}
const homes = (objects: readonly BoardObject[]) => objects.map((o) => `${o.id}:${o.frame ?? "-"}`).sort().join(" ");
const drawn = (objects: readonly BoardObject[]) => inOrder(objects).map((o) => o.id).join(" ");
const arranged = (objects: readonly BoardObject[], command: ArrangeCommand, ...ids: string[]) => after(objects, arrange(command, inOrder(objects), new Set(ids), measure));

describe("a frame goes into a frame", () => {
  const outer = frame("o", 0, 0, 600, 600);

  it("when its middle is in it after it was moved, and out again, with all it holds", () => {
    const objects = [outer, frame("i", 900, 0, 200, 200), put(box("a", 920, 20), { frame: "i" })];
    const within = after(objects, set(objects, { id: "i", x: 100 }, { id: "a", x: 120 }));
    expect(homes(within)).toBe("a:i i:o o:-");
    expect(homes(after(within, set(within, { id: "i", x: 900 }, { id: "a", x: 920 })))).toBe("a:i i:- o:-");
  });

  it("when it is drawn there, and takes in what lies beside it in that frame", () => {
    const objects = [outer, put(box("a", 100, 100), { frame: "o" }), box("loose", 160, 160)];
    const inner = frame("i", 50, 50, 250, 250);
    const items = adopted(inner, objects, measure);
    expect(items.map((c) => c.before.id)).toEqual(["a"]);
    expect(homes(after(objects, { kind: "batch", ops: [{ kind: "add", items: [{ object: inner, index: 3 }] }, { kind: "update", items }] }))).toBe("a:i i:o loose:- o:-");
  });

  it("when a larger one is drawn around it, not the other way round", () => {
    const objects = [frame("i", 250, 250, 100, 100)];
    const items = adopted(outer, objects, measure);
    expect(homes(after(objects, { kind: "batch", ops: [{ kind: "add", items: [{ object: outer, index: 1 }] }, { kind: "update", items }] }))).toBe("i:o o:-");
  });

  it("not while it only lies there: not when the outer one or something else is moved", () => {
    const objects = [outer, frame("i", 250, 250, 100, 100), box("a", 900, 0)];
    expect(homes(after(objects, set(objects, { id: "o", x: 10 })))).toBe("a:- i:- o:-");
    expect(homes(after(objects, set(objects, { id: "a", x: 800 })))).toBe("a:- i:- o:-");
  });

  it("not into itself or what it holds, nor two moved at once into each other", () => {
    const objects = [outer, frame("i", 200, 200, 200, 200, { frame: "o" })];
    expect(homes(after(objects, set(objects, { id: "o", w: 150, h: 150 })))).not.toContain("o:i");
    const two = [frame("a", 0, 0, 200, 200), frame("b", 20, 20, 210, 210)];
    expect(homes(after(two, set(two, { id: "a", x: 5 }, { id: "b", x: 25 })))).toBe("a:b b:-");
  });

  it("when the outer one is made larger over it, and out when it is made smaller", () => {
    const objects = [outer, frame("i", 700, 100, 200, 200), put(box("a", 720, 120), { frame: "i" })];
    const wide = after(objects, set(objects, { id: "o", w: 1000 }));
    expect(homes(wide)).toBe("a:i i:o o:-");
    expect(homes(after(wide, set(wide, { id: "o", w: 600 })))).toBe("a:i i:- o:-");
  });

  it("what leaves a smaller inner frame goes to the outer one", () => {
    const objects = [outer, frame("i", 0, 0, 400, 400, { frame: "o" }), put(box("a", 300, 10), { frame: "i" })];
    expect(homes(after(objects, set(objects, { id: "i", w: 200 })))).toBe("a:o i:o o:-");
  });

  it("a text goes by its box at the width it has, also when only the width changes", () => {
    const text = { id: "t", type: "text", x: 20, y: 20, text: "a caption that wraps", size: 24, color: "#1e1e1e", w: 100, frame: "i" } as BoardObject;
    const objects = [outer, frame("i", 0, 0, 200, 400, { frame: "o" }), text];
    const wide = after(objects, set(objects, { id: "t", w: 500 }));
    expect(homes(wide)).toBe("i:o o:- t:o");
    expect(homes(after(wide, set(wide, { id: "t", w: 100 })))).toBe("i:o o:- t:i");
    const copies = copiesAt(objects, 0, 0, measure);
    expect(copies.find((o) => o.type === "text")).toMatchObject({ w: 100, frame: copies[1].id });
  });

  it("and only the frames in others are inner ones, also in a circle", () => {
    expect([...innerFrames([outer, frame("i", 0, 0, 9, 9, { frame: "o" })])]).toEqual(["i"]);
    expect([...innerFrames([frame("b", 0, 0, 9, 9, { frame: "a" }), frame("a", 0, 0, 9, 9, { frame: "b" })])]).toEqual(["b"]);
  });
});

describe("through all levels", () => {
  const objects = [frame("o", 0, 0, 600, 600), frame("i", 10, 10, 300, 300, { frame: "o" }), put(box("a", 20, 20), { frame: "i" }), put(box("b", 400, 20), { frame: "o" }), box("c", 900, 0)];
  const left = (ids: string[], on = objects) => homes(after(on, remove(on, new Set(ids))));

  it("a frame is deleted with everything", () => {
    expect(left(["o"])).toBe("c:-");
    expect(left(["i"])).toBe("b:o c:- o:-");
  });

  it("what is locked stays: an object in the next frame out, a frame with what it holds", () => {
    const locking = (id: string) => objects.map((o) => (o.id === id ? put(o, { locked: true }) : o));
    expect(left(["i"], locking("a"))).toBe("a:o b:o c:- o:-");
    expect(left(["o"], locking("i"))).toBe("a:i c:- i:o");
  });

  it("Remove frame leaves what it held in the frame around it, and undo of the op is whole", () => {
    expect(homes(arranged(objects, "ungroup", "i"))).toBe("a:o b:o c:- o:-");
    // Without one around it, they name the one that is gone, which counts as none.
    expect(innerFrames(arranged(objects, "ungroup", "o")).size).toBe(0);
  });

  it("copies hold what the originals held", () => {
    const all = withContents(objects, ["o"]);
    const copies = copiesAt(objects.filter((o) => all.has(o.id)), 0, 0, measure);
    const [o, i, a, b] = copies;
    expect([o.frame, i.frame, a.frame, b.frame]).toEqual([undefined, o.id, i.id, o.id]);
  });
});

describe("the drawing order", () => {
  // All overlap; x and y are in f, a and b are beside it.
  const objects = [box("a", 0, 0), frame("f", 0, 0, 200, 200), put(box("x", 10, 10), { frame: "f" }), box("b", 20, 20), put(box("y", 30, 30), { frame: "f" })];

  it("is that of an older malzeit until someone orders a frame", () => {
    expect(drawn(objects)).toBe("f a x b y");
  });

  it("takes all a frame holds along to the front, one step up and to the back", () => {
    expect(drawn(arranged(objects, "front", "f"))).toBe("a b f x y");
    expect(drawn(arranged(objects, "forward", "f"))).toBe("a f x y b");
    expect(drawn(arranged(objects, "back", "f"))).toBe("f x y a b");
    expect(drawn(arranged(arranged(objects, "front", "f"), "backward", "f"))).toBe("a f x y b");
    expect(drawn(arranged(arranged(objects, "front", "f"), "back", "f"))).toBe("f x y a b");
  });

  it("puts an object behind a frame and before it again", () => {
    const behind = arranged(objects, "back", "a");
    expect(drawn(behind)).toBe("a f x b y");
    expect(drawn(arranged(behind, "forward", "a"))).toBe("f a x b y");
    expect(drawn(arranged(behind, "front", "a"))).toBe("f x b y a");
    expect(drawn(arranged(behind, "back", "b"))).toBe("b a f x y");
    expect(drawn(arranged(arranged(behind, "back", "b"), "forward", "b"))).toBe("a b f x y");
    expect(drawn(arranged(behind, "back", "f"))).toBe("f x y a b");
  });

  it("never puts what a frame holds behind it", () => {
    expect(drawn(arranged(objects, "back", "y"))).toBe("f y a x b");
    const layer = arranged(objects, "front", "f");
    expect(drawn(arranged(layer, "back", "y"))).toBe("a b f y x");
    expect(drawn(arranged(layer, "front", "x"))).toBe("a b f y x");
  });

  it("leaves an object before a frame it does not touch", () => {
    const apart = [frame("f", 900, 900, 50, 50), box("a", 0, 0), box("b", 20, 20)];
    expect(drawn(arranged(apart, "back", "b"))).toBe("f b a");
  });

  it("does nothing where nothing would change", () => {
    const layer = arranged(objects, "front", "f");
    expect(arrange("front", layer, new Set(["f"]), measure)).toBeNull();
    expect(arrange("back", [frame("f", 0, 0, 9, 9)], new Set(["f"]), measure)).toBeNull();
    const behind = arranged(objects, "back", "a");
    expect(arrange("back", behind, new Set(["a"]), measure)).toBeNull();
  });

  it("orders a frame in a frame with what is beside it there", () => {
    const nested = [frame("o", 0, 0, 500, 500), frame("i", 0, 0, 200, 200, { frame: "o" }), put(box("x", 10, 10), { frame: "i" }), put(box("a", 20, 20), { frame: "o" })];
    expect(drawn(nested)).toBe("o i x a");
    const front = arranged(nested, "front", "i");
    expect(drawn(front)).toBe("o a i x");
    expect(drawn(arranged(front, "front", "o"))).toBe("o a i x");
  });

  it("puts what leaves a frame that is a layer right in front of it, and what comes in on top", () => {
    const board = arranged([...objects, box("c", 25, 25)], "front", "f");
    const higher = arranged(board, "front", "c");
    expect(drawn(higher)).toBe("a b f x y c");
    const out = after(higher, set(higher, { id: "x", x: 160, y: 160 }));
    expect(homes(out)).toContain("x:-");
    expect(drawn(out)).toBe("a b f y x c");
    // a was behind the frame, and would be hidden by it.
    const into = after(higher, set(higher, { id: "a", x: 40 }));
    expect(homes(into)).toContain("a:f");
    expect(drawn(into)).toBe("b f x y a c");
  });

  it("keeps the place of a removed layer for what it held", () => {
    const layer = arranged(objects, "forward", "f");
    expect(drawn(layer)).toBe("a f x y b");
    expect(drawn(arranged(layer, "ungroup", "f"))).toBe("a x y b");
  });

  it("changes no keys when a frame on the floor is moved, or something in or out of it", () => {
    const moved = after(objects, set(objects, { id: "x", x: 700 }, { id: "a", x: 1 }));
    expect(moved.some((o) => "order" in o)).toBe(false);
  });

  it("hides what is behind a frame from the pointer", () => {
    const behind = arranged(objects, "back", "a");
    expect(uncovered(behind, 5, 5, () => false).map((o) => o.id)).toEqual(["f", "x", "b", "y"]);
    expect(uncovered(behind, 500, 5, () => false)).toHaveLength(5);
  });
});

describe("a flowchart", () => {
  it("has a subgraph in a subgraph for a frame in a frame, and none for what is empty", () => {
    const shape = (id: string, x: number, y: number, more: Partial<BoardObject> = {}) => put(box(id, x, y), { text: id, ...more } as Partial<BoardObject>);
    const objects = [
      frame("Shop", 0, 0, 900, 900),
      frame("Till", 300, 0, 300, 300, { frame: "Shop" }),
      frame("Empty", 0, 600, 100, 100, { frame: "Shop" }),
      shape("pay", 320, 20, { frame: "Till" }),
      shape("cart", 20, 20, { frame: "Shop" }),
      shape("out", 1000, 20),
    ];
    const { source } = flowchartOf(objects, ["Shop", "out"], measure)!;
    expect(source.split("\n").slice(1, 8)).toEqual(['  subgraph shop ["Shop"]', '    cart["cart"]', '    subgraph till ["Till"]', '      pay["pay"]', "    end", "  end", '  out["out"]']);
  });
});

it("a new frame starts with the smallest squares that show in the frame around it, not with the board's", () => {
  const grids = [squaresGrid(40), { ...squaresGrid(20), color: "#1971c2" }, { ...squaresGrid(10), hidden: true as const }];
  expect(smallestSquares(grids)).toEqual(grids[1]);
  const drawn = (more: Partial<FrameObject>, to: number) => {
    const ctx = fakeToolContext([frame("o", 0, 0, 600, 600, more)]);
    drag(new ShapeTool(ctx, "frame"), [{ x: 10, y: 10 }, { x: to, y: to }]);
    return (ctx.board.objects.find((o) => o.id !== "o") as FrameObject).grids;
  };
  expect(drawn({ grids }, 200)).toEqual([grids[1]]);
  expect(drawn({}, 200)).toBeUndefined();
  // Larger than the other one, it is in none, and the board's grid is off.
  expect(drawn({ grids }, 900)).toBeUndefined();
});
