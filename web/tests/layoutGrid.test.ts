// The layout grids of frames (frames spec), without a browser: their values, their checks, the
// file format, where columns and rows are, and what snaps to them.
import { describe, expect, it } from "vitest";
import { reframe } from "../src/engine/commands";
import { checkedObject, FORMAT_VERSION, parseBoard, serializeBoard } from "../src/engine/format";
import { bands, MAX_GRIDS, newGrid, squaresGrid, withKind, type BandsGrid, type LayoutGrid } from "../src/engine/layoutGrid";
import { guidesOf, snapBox, snapCorner, snapEnd, type BandLine, type GridsAt } from "../src/engine/snap";
import type { Box } from "../src/engine/transform";
import type { FrameObject } from "../src/engine/types";

const RED = "#e03131";
const BLUE = "#1971c2";
const frame = (grids?: unknown): Record<string, unknown> => ({ id: "f", type: "frame", x: 0, y: 0, w: 400, h: 300, name: "Login", ...(grids !== undefined && { grids }) });
const columns = (values: Partial<BandsGrid>): BandsGrid => ({ ...(newGrid() as BandsGrid), ...values });
const spans = (grid: BandsGrid, length: number) => bands(grid, 0, length);

describe("new grids", () => {
  it("are 12 stretched red columns at 10% with gutter and margin 20", () => {
    expect(newGrid()).toMatchObject({ kind: "columns", count: 12, align: "stretch", gutter: 20, margin: 20, color: RED, opacity: 0.1 });
  });

  it("keep their colour and take the first values of another kind", () => {
    const blue = { ...newGrid(), color: BLUE, hidden: true as const };
    expect(withKind(blue, "rows")).toMatchObject({ kind: "rows", count: 8, align: "stretch", gutter: 20, margin: 20, color: BLUE, hidden: true });
    expect(withKind(blue, "squares")).toEqual({ kind: "squares", step: 20, color: BLUE, opacity: 0.1, hidden: true });
  });
});

describe("the check of a frame", () => {
  it("takes a list of grids, and leaves an empty one out", () => {
    const grids = [squaresGrid(10), columns({ align: "start", size: 60 })];
    expect(checkedObject(frame(grids))).toEqual(frame(grids));
    expect(checkedObject(frame([]))).toEqual(frame());
  });

  it("turns the grid of an older frame into a grid of squares", () => {
    expect(checkedObject({ ...frame(), grid: 40 })).toEqual(frame([{ kind: "squares", step: 40, color: "#1e1e1e", opacity: 0.1 }]));
  });

  it("refuses grids malzeit does not draw", () => {
    const bad: unknown[] = [
      Array.from({ length: MAX_GRIDS + 1 }, () => squaresGrid(20)),
      [{ ...squaresGrid(20), kind: "dots" }],
      [{ ...squaresGrid(20), color: "teal" }],
      // Its opacity is a value of its own.
      [{ ...squaresGrid(20), color: "#12345680" }],
      [{ ...squaresGrid(20), opacity: 2 }],
      [columns({ count: 0 })],
      [columns({ count: 101 })],
      [columns({ count: 2.5 })],
      [columns({ gutter: -1 })],
      [columns({ margin: 10_001 })],
      [columns({ size: 0 })],
      [columns({ align: "left" as BandsGrid["align"] })],
      "squares",
    ];
    for (const grids of bad) expect(checkedObject(frame(grids))).toBeNull();
  });
});

describe("the file format", () => {
  it("opens a version 10 frame with its grid, and one without with none", () => {
    const old = { malzeit: 10, objects: [{ ...frame(), id: "a", grid: 40 }, { ...frame(), id: "b" }] };
    const board = parseBoard(JSON.stringify(old));
    if ("error" in board) throw new Error(board.error);
    expect((board.objects[0] as FrameObject).grids).toEqual([squaresGrid(40)]);
    expect((board.objects[1] as FrameObject).grids).toBeUndefined();
  });

  it("saves the grids as they are", () => {
    const grids: LayoutGrid[] = [{ ...squaresGrid(20), hidden: true }, columns({ count: 4, color: BLUE })];
    const saved = JSON.parse(serializeBoard([frame(grids) as unknown as FrameObject]));
    expect(saved.malzeit).toBe(FORMAT_VERSION);
    expect(saved.objects[0].grids).toEqual(grids);
    expect(saved.objects[0].grid).toBeUndefined();
  });
});

describe("reframe", () => {
  const f = frame([squaresGrid(20)]) as unknown as FrameObject;

  it("gives the frames the whole list in one change", () => {
    const op = reframe([f], new Set(["f"]), { grids: [squaresGrid(20), newGrid()] });
    expect(op).toMatchObject({ kind: "update", items: [{ before: f, after: { grids: [squaresGrid(20), newGrid()] } }] });
  });

  it("takes an empty list as no grids, and refuses one it cannot draw", () => {
    const op = reframe([f], new Set(["f"]), { grids: [] });
    expect(op?.kind === "update" && op.items[0].after).not.toHaveProperty("grids");
    expect(reframe([f], new Set(["f"]), { grids: [columns({ count: 0 })] })).toBeNull();
  });
});

describe("bands", () => {
  it("stretch columns between the margins", () => {
    expect(spans(columns({ count: 4, gutter: 20, margin: 20 }), 400)).toEqual([[20, 95], [115, 190], [210, 285], [305, 380]]);
  });

  it("put columns of a set width on the left, in the middle and on the right", () => {
    expect(spans(columns({ count: 3, align: "start", size: 60, gutter: 10, offset: 30 }), 400)).toEqual([[30, 90], [100, 160], [170, 230]]);
    expect(spans(columns({ count: 2, align: "center", size: 100, gutter: 20 }), 400)).toEqual([[90, 190], [210, 310]]);
    expect(spans(columns({ count: 2, align: "end", size: 50, gutter: 10, offset: 20 }), 400)).toEqual([[270, 320], [330, 380]]);
  });

  it("divide the height as rows the same way", () => {
    const rows = (values: Partial<BandsGrid>) => columns({ kind: "rows", ...values });
    expect(spans(rows({ count: 3, gutter: 0, margin: 0 }), 300)).toEqual([[0, 100], [100, 200], [200, 300]]);
    expect(spans(rows({ count: 2, align: "start", size: 40, gutter: 10, offset: 0 }), 300)).toEqual([[0, 40], [50, 90]]);
  });

  it("are cut at the frame's edge, and those outside it are left out", () => {
    expect(spans(columns({ count: 5, align: "start", size: 100, gutter: 20, offset: 0 }), 400)).toEqual([[0, 100], [120, 220], [240, 340], [360, 400]]);
  });

  it("are none when a stretched grid leaves no room", () => {
    expect(spans(columns({ count: 10, gutter: 20, margin: 0 }), 100)).toEqual([]);
  });

  it("follow the frame's size and place", () => {
    expect(spans(columns({ count: 4, gutter: 20, margin: 20 }), 800)).toEqual([[20, 195], [215, 390], [410, 585], [605, 780]]);
    expect(bands(columns({ count: 2, align: "start", size: 50, gutter: 10, offset: 0 }), 1000, 800)).toEqual([[1000, 1050], [1060, 1110]]);
  });
});

describe("snapping to columns and rows", () => {
  // The frame from x 0 to 400 with 4 stretched columns, gutter 20, margin 20.
  const edges = spans(columns({ count: 4, gutter: 20, margin: 20 }), 400)
    .flat()
    .map((at) => ({ at, kind: "edge" as const, from: 0, to: 300 }));
  const at = (squares: number | null = null, lines: readonly BandLine[] = edges): { boxes: never[]; grid: () => GridsAt } => ({
    boxes: [],
    grid: () => ({ squares: squares ? { step: squares, x: 0, y: 0 } : null, lines: { x: lines, y: [] }, reach: 6 }),
  });

  it("takes a left or a right edge within reach onto a column's edge", () => {
    expect(snapBox({ x: 117, y: 50, w: 50, h: 20 }, at(), 6)).toEqual({ x: -2, y: 0 });
    expect(snapBox({ x: 142, y: 50, w: 50, h: 20 }, at(), 6)).toEqual({ x: -2, y: 0 });
  });

  it("leaves what is out of reach where it is", () => {
    expect(snapBox({ x: 140, y: 50, w: 20, h: 20 }, at(), 6)).toEqual({ x: 0, y: 0 });
  });

  it("takes a corner being drawn onto a column's edge", () => {
    expect(snapCorner({ x: 22, y: 50 }, at(), 6)).toEqual({ x: 20, y: 50 });
    expect(snapCorner({ x: 93, y: 120 }, at(), 6)).toEqual({ x: 95, y: 120 });
  });

  it("prefers a column's edge to the squares, and an object to both", () => {
    expect(snapBox({ x: 113, y: 53, w: 50, h: 20 }, at(10), 6)).toEqual({ x: 2, y: -3 });
    const object = { ...at(10), boxes: [{ x: 111, y: 0, w: 10, h: 10 }] };
    expect(snapBox({ x: 113, y: 53, w: 50, h: 20 }, object, 6).x).toBe(-2);
  });

  it("is nothing without columns, hidden or with no room", () => {
    expect(snapBox({ x: 117, y: 50, w: 50, h: 20 }, at(null, []), 6)).toEqual({ x: 0, y: 0 });
  });

  describe("at their middles", () => {
    // One column from 100 to 200.
    const column = [
      { at: 100, kind: "edge" as const, from: 0, to: 300 },
      { at: 150, kind: "middle" as const, from: 0, to: 300 },
      { at: 200, kind: "edge" as const, from: 0, to: 300 },
    ];
    const by = (x: number, w: number, boxes: Box[] = []) => snapBox({ x, y: 50, w, h: 20 }, { ...at(null, column), boxes }, 6).x;

    it("takes a middle to the middle, and no edge", () => {
      expect(by(136, 20)).toBe(4);
      expect(by(147, 40)).toBe(0);
    });

    it("takes the nearer of edge and middle", () => {
      // Both edges are 4 and more from the column's, the middle half a unit; then the left edge is nearest.
      expect(by(105, 91)).toBe(-0.5);
      expect(by(101, 94)).toBe(-1);
    });

    it("goes before an object that is farther away, and not before a nearer one", () => {
      const neighbour = { x: 143, y: 200, w: 20, h: 20 };
      expect(by(139, 20, [neighbour])).toBe(1);
      expect(by(142, 20, [neighbour])).toBe(1);
    });

    it("takes a loose end to a middle, and the corner of a shape not", () => {
      expect(snapEnd({ x: 153, y: 50 }, at(null, column))).toEqual({ x: 150, y: 50 });
      expect(snapCorner({ x: 153, y: 50 }, at(null, column), 6)).toEqual({ x: 153, y: 50 });
    });

    it("shows a line across the frame for the middle only", () => {
      expect(guidesOf({ x: 140, y: 50, w: 20, h: 20 }, at(null, column))).toEqual([{ axis: "x", at: 150, from: 0, to: 300 }]);
      expect(guidesOf({ x: 100, y: 50, w: 20, h: 20 }, at(null, column))).toEqual([]);
    });
  });
});
