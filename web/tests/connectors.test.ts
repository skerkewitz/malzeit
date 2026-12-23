import { describe, expect, it } from "vitest";
import { applyOp, Board, type Change, type Op } from "../src/engine/board";
import { bindTo, boundPoint, followUps, onEdge, placeBoundEnds, targetAt, touchedIds, withEndOn } from "../src/engine/connectors";
import { applyPatches, type Patch } from "../src/engine/patch";
import type { Measure } from "../src/engine/text";
import type { BoardObject, ConnectorObject, FrameObject, ShapeObject } from "../src/engine/types";

const measure: Measure = (line, size) => line.length * size * 0.5;
const c = { color: "#1e1e1e" };
const rect: ShapeObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 50, width: 3, ...c };
const note: BoardObject = { id: "n", type: "note", x: 300, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
const ellipse: BoardObject = { id: "e", type: "shape", shape: "ellipse", x: 0, y: 300, w: 200, h: 100, width: 3, ...c };
const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 500, 500], width: 3, ...c };
/** From the middle of the rectangle's right side to the middle of the note. */
const arrow: ConnectorObject = {
  id: "a",
  type: "connector", endHead: "arrow",
  x1: 100,
  y1: 25,
  x2: 400,
  y2: 100,
  width: 3,
  ...c,
  start: { id: "r", fx: 1, fy: 0.5 },
  end: { id: "n", fx: 0.5, fy: 0.5 },
};

describe("targets of every kind (connectors spec, 'Arrow from a diamond to a cylinder')", () => {
  it("sticks to the tip of a diamond and the side of a cylinder, with or without a fill", () => {
    const diamond: BoardObject = { id: "d", type: "shape", shape: "diamond", x: 0, y: 0, w: 100, h: 100, width: 3, ...c };
    const cylinder: BoardObject = { id: "y", type: "shape", shape: "cylinder", x: 300, y: 0, w: 100, h: 160, width: 3, fill: "#f1f3f5", ...c };
    expect(targetAt([diamond, cylinder], 100, 50, 6, measure)?.id).toBe("d");
    expect(targetAt([diamond, cylinder], 50, 50, 6, measure)?.id).toBe("d");
    expect(targetAt([diamond, cylinder], 300, 80, 6, measure)?.id).toBe("y");
    // Outside the diamond, in the corner of its box.
    expect(targetAt([diamond, cylinder], 8, 8, 2, measure)).toBeNull();
  });
});

describe("targetAt", () => {
  it("finds a target under the point, inside it or near its outline", () => {
    expect(targetAt([rect], 50, 25, 6, measure)?.id).toBe("r");
    expect(targetAt([rect], 104, 25, 6, measure)?.id).toBe("r");
    expect(targetAt([rect], 120, 25, 6, measure)).toBeNull();
  });

  it("follows an ellipse's outline, not its box", () => {
    expect(targetAt([ellipse], 100, 350, 6, measure)?.id).toBe("e");
    expect(targetAt([ellipse], 10, 310, 6, measure)).toBeNull();
  });

  it("takes the topmost target and never a stroke or line", () => {
    const over: BoardObject = { ...rect, id: "over" };
    expect(targetAt([rect, over], 50, 25, 6, measure)?.id).toBe("over");
    expect(targetAt([stroke], 250, 250, 6, measure)).toBeNull();
    expect(targetAt([rect, over], 50, 25, 6, measure, new Set(["over"]))?.id).toBe("r");
  });
});

describe("frames (connectors spec, 'Ends stick to a frame\'s edge')", () => {
  const frame: FrameObject = { id: "f", type: "frame", x: 0, y: 0, w: 400, h: 200, name: "F" };

  it("are targets at their edge only, below what lies there", () => {
    expect(targetAt([frame], 4, 60, 6, measure)?.id).toBe("f");
    expect(targetAt([frame], -4, 60, 6, measure)?.id).toBe("f");
    expect(targetAt([frame], 200, 100, 6, measure)).toBeNull();
    expect(targetAt([frame, rect], 2, 20, 6, measure)?.id).toBe("r");
  });

  it("take an end onto the nearest place of the edge", () => {
    expect(onEdge(frame, 4, 60)).toEqual({ x: 0, y: 60 });
    expect(onEdge(frame, 100, 204)).toEqual({ x: 100, y: 200 });
    expect(onEdge(frame, -3, -2)).toEqual({ x: 0, y: 0 });
    const line = withEndOn({ ...arrow, x2: 397, y2: 50 }, "end", frame, measure);
    expect(line).toMatchObject({ x2: 400, y2: 50, end: { id: "f", fx: 1, fy: 0.25 } });
  });
});

describe("bindings", () => {
  it("keep the end's place as fractions of the target's box", () => {
    const b = bindTo(rect as never, 100, 25, measure);
    expect(b).toEqual({ id: "r", fx: 1, fy: 0.5 });
    expect(boundPoint({ ...rect, x: 50, w: 200 } as never, b, measure)).toEqual({ x: 250, y: 25 });
  });
});

describe("followUps", () => {
  it("moves the end stuck to a moved target", () => {
    const moved = { ...note, y: 200 };
    const [change] = followUps([rect, moved, arrow], new Set(["n"]), measure);
    expect(change.before).toBe(arrow);
    expect(change.after).toMatchObject({ x1: 100, y1: 25, x2: 400, y2: 300 });
  });

  it("keeps an end on the side of a resized target", () => {
    // Made wider to the left, the right side stays, and so does the end.
    expect(followUps([{ ...rect, x: -100, w: 200 }, note, arrow], new Set(["r"]), measure)).toEqual([]);
    const wider = { ...rect, w: 200 };
    const [change] = followUps([wider, note, arrow], new Set(["r"]), measure);
    expect(change.after).toMatchObject({ x1: 200, y1: 25 });
    const taller = { ...rect, h: 100 };
    expect(followUps([taller, note, arrow], new Set(["r"]), measure)[0].after).toMatchObject({ x1: 100, y1: 50 });
  });

  it("drops the binding of a removed target and leaves the end where it is", () => {
    const [change] = followUps([note, arrow], new Set(["r"]), measure);
    expect(change.after).toMatchObject({ x1: 100, y1: 25, end: arrow.end });
    expect((change.after as ConnectorObject).start).toBeUndefined();
  });

  it("changes nothing for an unbound line, an untouched target, or an end already in place", () => {
    const plain: ConnectorObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 50, y2: 50, width: 3, ...c };
    expect(followUps([rect, plain], new Set(["r"]), measure)).toEqual([]);
    expect(followUps([rect, note, arrow], new Set(["s"]), measure)).toEqual([]);
    expect(followUps([rect, note, arrow], new Set(["r", "n"]), measure)).toEqual([]);
  });
});

describe("touchedIds", () => {
  it("collects the ids of every kind of operation", () => {
    const ids = touchedIds({
      kind: "batch",
      ops: [
        { kind: "add", items: [{ object: rect, index: 0 }] },
        { kind: "update", items: [{ before: note, after: note }] },
        { kind: "remove", items: [{ object: stroke, index: 2 }] },
      ],
    });
    expect([...ids].sort()).toEqual(["n", "r", "s"]);
  });
});

// Changes from a room arrive in the server's order, and a browser fixes no ends of them by
// changes of its own: where a bound end is follows from the board (connectors spec, "Ends stay
// stuck whatever order changes arrive in"; ADR-6HRMMRE9).
describe("bound ends in a room", () => {
  const shape: ShapeObject = { ...rect, id: "r", x: 0, y: 0 };
  const loose: ConnectorObject = { id: "a", type: "connector", endHead: "arrow", x1: -200, y1: 25, x2: -50, y2: 25, width: 3, ...c };
  const newBoard = () => new Board((objects) => placeBoundEnds(objects, measure));

  /** Records `change` on `board` as the engine does: applied with its follow-ups, as one step. */
  function record(board: Board, change: Change): Patch[] {
    let op: Op = { kind: "update", items: [change] };
    applyOp(board.objects, op);
    const follow = followUps(board.objects, touchedIds(op), measure);
    if (follow.length) {
      const update: Op = { kind: "update", items: follow };
      applyOp(board.objects, update);
      op = { kind: "batch", ops: [op, update] };
    }
    return board.record(op);
  }

  function endOf(board: Board): { x: number; y: number } {
    const line = board.objects.find((o) => o.id === "a") as ConnectorObject;
    expect(line.end?.id).toBe("r");
    return { x: line.x2, y: line.y2 };
  }

  it("follows a target moved by someone else before the binding landed", () => {
    const server: BoardObject[] = [shape, loose];
    const anna = newBoard();
    const ben = newBoard();
    anna.replace(server);
    ben.replace(server);
    const move = record(anna, { before: shape, after: { ...shape, x: 300 } });
    const bind = record(ben, { before: loose, after: { ...loose, x2: 0, y2: 25, end: { id: "r", fx: 0, fy: 0.5 } } });
    applyPatches(server, move);
    applyPatches(server, bind);
    anna.receive(server);
    ben.receive(server);
    expect(endOf(anna)).toEqual({ x: 300, y: 25 });
    expect(endOf(ben)).toEqual({ x: 300, y: 25 });
    expect(anna.live().objects).toEqual([]);
  });

  it("follows the target back when the move is undone", () => {
    const server: BoardObject[] = [shape, loose];
    const anna = newBoard();
    const ben = newBoard();
    anna.replace(server);
    ben.replace(server);
    applyPatches(server, record(anna, { before: shape, after: { ...shape, x: 300 } }));
    ben.receive(server);
    const moved = ben.objects.find((o) => o.id === "r") as ShapeObject;
    applyPatches(server, record(ben, { before: loose, after: { ...loose, x2: 300, y2: 25, end: { id: "r", fx: 0, fy: 0.5 } } }));
    expect(moved.x).toBe(300);
    anna.receive(server);
    applyPatches(server, anna.undo());
    anna.receive(server);
    ben.receive(server);
    expect(endOf(anna)).toEqual({ x: 0, y: 25 });
    expect(endOf(ben)).toEqual({ x: 0, y: 25 });
  });

  it("keeps an end whose target is gone where it is, and binds it again when the delete is undone", () => {
    const bound: ConnectorObject = { ...loose, x2: 0, y2: 25, end: { id: "r", fx: 0, fy: 0.5 } };
    const objects: BoardObject[] = [bound];
    expect(placeBoundEnds(objects, measure).size).toBe(0);
    expect(objects[0]).toBe(bound);
    const back: BoardObject[] = [{ ...shape, x: 300 }, bound];
    expect([...placeBoundEnds(back, measure)]).toEqual(["a"]);
    expect((back[1] as ConnectorObject).x2).toBe(300);
  });
});
