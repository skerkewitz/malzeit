import { describe, expect, it } from "vitest";
import { arrange, type ArrangeCommand } from "../src/engine/arrange";
import { applyOp } from "../src/engine/board";
import { moveInTree, treeOf, type TreeNode, type TreePlace } from "../src/engine/boardTree";
import { joins } from "../src/engine/frames";
import { inOrder } from "../src/engine/order";
import type { BoardObject, FrameObject } from "../src/engine/types";
import { box, measure } from "./fakeToolContext";

const frame = (id: string, x: number, y: number, w = 300, h = 300): FrameObject => ({ id, type: "frame", x, y, w, h, name: id });
const inside = <T extends BoardObject>(o: T, id: string): T => ({ ...o, frame: id });
const said = (nodes: TreeNode[]): string => nodes.map((n) => n.id + (n.children.length ? `(${said(n.children)})` : "")).join(" ");

function move(objects: BoardObject[], ids: string[], to: TreePlace): BoardObject[] {
  const result = moveInTree(objects, ids, to, measure);
  if (!result || "refused" in result) throw new Error(result ? result.refused : "nothing");
  const out = structuredClone(objects);
  applyOp(out, structuredClone(result.op));
  return inOrder(out);
}

describe("the board as a tree", () => {
  const board = inOrder([frame("f", 0, 0), frame("g", 400, 0), inside(box("a", 10, 10), "f"), inside(box("b", 100, 10), "f"), box("c", 800, 0)]);

  it("shows frames with what they hold, front first", () => {
    expect(said(treeOf(board))).toBe("c g f(b a)");
  });

  it("moves an object into the frame it is dropped on, on the board too", () => {
    const after = move(board, ["a"], { parent: "g" });
    expect(said(treeOf(after))).toBe("c g(a) f(b)");
    const a = after.find((o) => o.id === "a")! as BoardObject & { x: number };
    expect(a.x).toBeGreaterThanOrEqual(400);
  });

  it("puts an object behind a frame, and between two frames", () => {
    expect(said(treeOf(move(board, ["c"], { parent: null, behind: "f" })))).toBe("g f(b a) c");
    expect(said(treeOf(move(board, ["c"], { parent: null, behind: "g" })))).toBe("g c f(b a)");
  });

  it("says why something cannot go there", () => {
    const line: BoardObject = { id: "l", type: "connector", x1: 50, y1: 60, x2: 700, y2: 700, start: { id: "a", fx: 0.5, fy: 0.5 }, color: "#000", width: 2 } as BoardObject;
    const grouped = (id: string, x: number, locked = false) => ({ ...box(id, x, 900), groups: [locked ? "L" : "G"], ...(locked && { locked: true }) }) as BoardObject;
    const more = inOrder([...board, line, inside(frame("in", 20, 150, 100, 100), "f"), frame("small", 0, 400, 80, 80), { ...box("k", 1000, 0), locked: true }, grouped("g1", 0), grouped("g2", 150), grouped("l1", 400, true), grouped("l2", 550, true)]);
    const why = (id: string, parent: string | null) => {
      const result = moveInTree(more, [id], { parent }, measure);
      return result && "refused" in result ? result.refused : null;
    };
    expect(why("f", "f")).toBe("It cannot go into itself");
    expect(why("f", "in")).toBe("It cannot go into itself");
    expect(why("g", "small")).toBe("This frame is not larger");
    expect(why("g", "G")).toBe("A frame cannot be in a group");
    expect(why("c", "L")).toBe("This group is locked");
    expect(why("k", "f")).toBe("Locked objects stay where they are");
    expect(why("l", "g")).toBe("A connected line stays with what it connects");
    expect(why("c", "G")).toBeNull();
  });

  it("puts what goes into a group into the groups around it too, with their opacity", () => {
    const member = (id: string, x: number, groups: string[]) => ({ ...box(id, x, 900), groups, groupOpacity: { out: 0.5 } }) as BoardObject;
    const after = move([member("x", 0, ["in", "out"]), member("y", 150, ["in", "out"]), member("z", 300, ["out"]), box("n", 600, 900)], ["n"], { parent: "in" });
    expect(after.find((o) => o.id === "n")).toMatchObject({ groups: ["in", "out"], groupOpacity: { out: 0.5 }, x: 600, y: 900 });
  });

  // 150 boards in a row from the seed 7, in ten tests of 15: each has a limit of its own, which a busy machine
  // does not reach (issue #561). The other seeds are where the row stands after every 15 boards.
  it.each([7, 91063245, 122731465, 1744014520, 617566258, 1470702185, 2037642626, 2089878434, 741760898, 445471247])("lands exactly where it was dropped, on any board: 15 from the seed %i", (start) => {
    let seed = start;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    let moves = 0;
    const refused: Record<string, number> = {};
    for (let round = 0; round < 15; round++) {
      let objects: BoardObject[] = [frame("F", 0, 0, 1600, 1600), inside(frame("G", 50, 50, 700, 700), "F"), inside(frame("H", 60, 60, 300, 300), "G"), frame("I", 2000, 0, 900, 900), frame("J", 3200, 0, 600, 600)];
      for (let i = 0; i < 9; i++) objects.push(box(`o${i}`, random(3800), random(1000)));
      for (const { after } of joins(objects, { kind: "add", items: objects.map((object, index) => ({ object, index })) }, measure)) objects = objects.map((o) => (o.id === after.id ? after : o));
      objects = inOrder(objects);
      for (let step = 0; step < 14; step++) {
        const any = () => objects[random(objects.length)].id;
        if (random(3) === 0) {
          const op = arrange((["group", "front", "back", "forward", "backward"] as ArrangeCommand[])[random(5)], objects, new Set([any(), any()]), measure);
          if (op) {
            objects = [...objects];
            applyOp(objects, op);
            const more = joins(objects, op, measure);
            if (more.length) applyOp(objects, { kind: "update", items: more });
            objects = inOrder(objects);
          }
          continue;
        }
        const all: TreeNode[] = [];
        const walk = (list: TreeNode[]) => list.forEach((n) => (all.push(n), walk(n.children)));
        const tree = treeOf(objects);
        walk(tree);
        const parents = [null, ...all.filter((n) => n.kind !== "object")];
        const parent = parents[random(parents.length)];
        const children = parent?.children ?? tree;
        const behind = random(4) === 0 || !children.length ? null : children[random(children.length)].id;
        const node = all[random(all.length)];
        const result = moveInTree(objects, [node.id], { parent: parent?.id ?? null, behind }, measure);
        if (!result) continue;
        if ("refused" in result) {
          refused[result.refused] = (refused[result.refused] ?? 0) + 1;
          continue;
        }
        moves++;
        const rest = children.filter((n) => n.id !== node.id).map((n) => n.id);
        let front = children.findIndex((n) => n.id === behind);
        if (front >= 0 && children[front].id === node.id) front--;
        const at = front < 0 ? 0 : rest.indexOf(children[front].id) + 1;
        const expected = [...rest.slice(0, at), node.id, ...rest.slice(at)];
        const before = said(tree);
        objects = [...objects];
        applyOp(objects, result.op);
        objects = inOrder(objects);
        const next: TreeNode[] = [];
        const again = (list: TreeNode[]) => list.forEach((n) => (next.push(n), again(n.children)));
        const after = treeOf(objects);
        again(after);
        const now = parent ? next.find((n) => n.id === parent.id)?.children : after;
        const what = `${round}/${step}: ${node.id} into ${parent?.id} behind ${behind}\n${before}\n${said(after)}`;
        // A group of one that is left over shows as none.
        const shown = new Set(next.map((n) => n.id));
        expect(now?.map((n) => n.id).filter((id) => expected.includes(id)), what).toEqual(expected.filter((id) => shown.has(id)));
        // The board agrees: putting it down where it is changes nothing. Only a new order can put a frame
        // over what stays beside it, as Bring to front does.
        if (children.includes(node)) continue;
        const moved = objects.filter((o) => node.ids.includes(o.id));
        const touch = { kind: "update" as const, items: moved.map((after) => ({ before: { ...after, x: -9999 } as BoardObject, after })) };
        expect(joins(objects, touch, measure).filter((c) => node.ids.includes(c.before.id) && c.before.frame !== c.after.frame), what).toEqual([]);
      }
    }
    expect(moves).toBeGreaterThan(75);
    expect(Object.keys(refused)).toEqual(expect.arrayContaining(["It cannot go into itself", "This frame is not larger"]));
  });
});
