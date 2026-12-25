import { describe, expect, it } from "vitest";
import type { TreeNode } from "../src/engine";
import { pinnedRows, ROW, rowsOf, runKey, wayTo } from "../src/ui/hierarchyRows";

const node = (id: string, kind: TreeNode["kind"] = "object", children: TreeNode[] = []): TreeNode => ({ id, kind, object: {} as TreeNode["object"], ids: [id], label: id, locked: false, children });
const many = (n: number, name = "o") => Array.from({ length: n }, (_, i) => node(`${name}${i}`));
const keys = (tree: TreeNode[], ...open: string[]) => rowsOf(tree, new Set(open)).map((r) => `${r.depth} ${r.node ? r.key : `${r.run.length} loose`}`);

describe("rowsOf (hierarchy spec, 'Loose objects beside frames')", () => {
  it("makes one row of more than eight in a run, only beside frames", () => {
    expect(keys([...many(9), node("f", "frame")])).toEqual(["0 9 loose", "0 f"]);
    expect(keys([...many(8), node("f", "frame")])).toHaveLength(9);
    expect(keys(many(70))).toHaveLength(70);
  });

  it("does the same in an unfolded frame, and unfolds the run by its key", () => {
    const inner = [...many(9), node("g", "frame")];
    const f = node("f", "frame", inner);
    expect(keys([f], "f")).toEqual(["0 f", "1 9 loose", "1 g"]);
    expect(keys([f], "f", runKey(inner, inner[4], f)).slice(0, 4)).toEqual(["0 f", "1 9 loose", "2 o0", "2 o1"]);
  });
});

describe("pinnedRows (hierarchy spec, 'The rows around stay in sight')", () => {
  const tree = [node("f", "frame", [node("g", "frame", many(6)), node("last")]), node("h", "frame", many(20, "p"))];
  const rows = rowsOf(tree, new Set(["f", "g", "h"]));
  const pinned = (scrolled: number, height = 400) => pinnedRows(rows, scrolled, height).map((p) => `${p.row.key} ${p.top}`);

  it("has none while nothing around is scrolled away", () => {
    expect(pinned(0)).toEqual([]);
  });

  it("has one for each level, the outer one first", () => {
    expect(pinned(10)).toEqual(["f 0", `g ${ROW}`]);
  });

  it("lets the end of a frame push its row out", () => {
    // g ends with row 7, f with row 8.
    expect(pinned(6 * ROW + 10)).toEqual(["f 0", `g ${ROW - 10}`]);
    expect(pinned(8 * ROW + 10)).toEqual(["f -10"]);
  });

  it("takes at most half of the list", () => {
    expect(pinned(10, 3 * ROW)).toEqual(["f 0"]);
    expect(pinned(10, ROW)).toEqual([]);
  });
});

it("wayTo gives the nodes down to an object", () => {
  expect(wayTo([node("f", "frame", [node("g", "frame", [node("a")])])], "a")?.map((n) => n.id)).toEqual(["f", "g", "a"]);
  expect(wayTo([node("f", "frame")], "a")).toBeNull();
});
