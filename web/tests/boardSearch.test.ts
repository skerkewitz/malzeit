// The search that is open on the board: which hit is the present one, and how the view goes to it (board-search spec).
import { beforeEach, describe, expect, it } from "vitest";
import { Board } from "../src/engine/board";
import { createSearch, type OpenSearch } from "../src/engine/boardSearch";
import type { BoardObject, View } from "../src/engine/types";

const size = { width: 1000, height: 800 };
const note = (id: string, x: number, y: number, text = "api", more = {}): BoardObject => ({ id, type: "note", x, y, w: 100, h: 100, text, color: "#ffec99", ...more });

let board: Board;
let view: View;
let selected: string[];
let viewOnly: boolean;
let went: number;
let search: OpenSearch;

function open(objects: BoardObject[], text?: string): void {
  board = new Board();
  board.commit({ kind: "add", items: objects.map((object, index) => ({ object, index })) });
  view = { x: 0, y: 0, zoom: 1 };
  selected = [];
  went = 0;
  search = createSearch({
    board,
    measure: (line, s) => (line.length * s) / 2,
    view: () => view,
    size,
    goTo: (next) => {
      went++;
      view = next;
    },
    diagramText: () => 16,
    liveChanged: () => {},
    select: (ids) => (selected = ids),
    viewOnly: () => viewOnly,
  });
  search.setCovered({ top: 60, bottom: 60, panel: { x: 12, y: 56, w: 300, h: 36 }, map: null });
  search.begin();
  if (text !== undefined) search.find(text);
}

const present = () => search.state()?.hits[search.state()!.at]?.id;

beforeEach(() => {
  viewOnly = false;
});

describe("the present hit", () => {
  it("is the first in sight, and stays while it is found", () => {
    open([note("above", 0, -900, "api"), note("seen", 400, 300, "apis")], "a");
    expect(present()).toBe("seen");
    expect(view).toEqual({ x: 0, y: 0, zoom: 1 });
    search.find("ap");
    expect(present()).toBe("seen");
    search.find("nothing");
    expect(search.state()).toMatchObject({ hits: [], at: -1 });
    search.step(1);
    expect(present()).toBeUndefined();
  });

  it("goes round at both ends", () => {
    open([note("a", 400, 200), note("b", 550, 200), note("c", 700, 200)], "api");
    const seen = [1, 1, 1, -1].map((by) => (search.step(by as 1 | -1), present()));
    expect(seen).toEqual(["b", "c", "a", "c"]);
  });

  it("stays with its object while the board changes, and the view stays when it is gone", () => {
    open([note("a", 400, 200), note("b", 550, 200), note("c", 4000, 200)], "api");
    search.step(1);
    const before = went;
    board.commit({ kind: "remove", items: [{ object: board.objects[0], index: 0 }] });
    search.boardChanged();
    expect(search.state()).toMatchObject({ at: 0 });
    expect(present()).toBe("b");
    board.commit({ kind: "remove", items: [{ object: board.objects[0], index: 0 }] });
    search.boardChanged();
    expect(present()).toBe("c");
    expect(went).toBe(before);
  });
});

describe("opening and closing", () => {
  it("does not open where the board is only looked at", () => {
    viewOnly = true;
    open([note("a", 400, 200)], "api");
    expect(search.state()).toBeNull();
    expect(search.end()).toBe(false);
  });

  it("selects the present hit when it ends, and nothing when it is closed for another reason", () => {
    open([note("a", 400, 200)], "api");
    expect(search.end()).toBe(true);
    expect(selected).toEqual(["a"]);
    open([note("a", 400, 200)], "api");
    search.close();
    expect(selected).toEqual([]);
    open([note("a", 400, 200)], "lunch");
    expect(search.end()).toBe(true);
    expect(selected).toEqual([]);
  });
});

describe("the view", () => {
  it("centres a hit that is out of sight or below the panel, and never zooms out", () => {
    open([note("far", 5000, 5000)], "api");
    expect(view.zoom).toBe(1);
    expect(5050 - view.x).toBeCloseTo(500);
    open([note("covered", 100, 70)], "api");
    expect(100 - view.x).toBeCloseTo(450);
    // Partly out of sight.
    open([note("edge", 950, 300)], "api");
    expect(1000 - view.x).toBeCloseTo(500);
  });

  it("zooms in only for what cannot be read, to 100% at most", () => {
    const text = (s: number): BoardObject => ({ id: "t", type: "text", x: 0, y: 0, text: "api", size: s, color: "#1e1e1e" });
    const zoomFor = (s: number, from: number) => {
      open([text(s)]);
      view = { x: -100, y: -100, zoom: from };
      search.find("api");
      return view.zoom;
    };
    expect(zoomFor(20, 0.5)).toBe(0.5);
    expect(zoomFor(20, 0.2)).toBeCloseTo(13 / 20);
    expect(zoomFor(4, 0.2)).toBe(1);
    expect(zoomFor(2, 3)).toBe(3);
  });

  it("shows the words of a text that is larger than the window", () => {
    const lines = Array.from({ length: 200 }, (_, i) => (i === 150 ? "the api" : `line ${i}`)).join("\n");
    open([{ id: "long", type: "text", x: 0, y: 0, text: lines, size: 20, color: "#1e1e1e" }], "api");
    const [word] = search.words();
    const y = (word.y - view.y) * view.zoom;
    expect(y).toBeGreaterThan(90);
    expect(y).toBeLessThan(740);
  });

  it("goes to the words of a text at an angle where they stand on the board", () => {
    // 2030 long, about (0, 0), and running upwards: its last word is at the top.
    open([{ id: "long", type: "text", x: -1015, y: -12.5, text: `${"line ".repeat(40)}api`, size: 20, color: "#1e1e1e", angle: 270 }], "api");
    const [word] = search.words();
    expect(word).toEqual({ x: -15, y: -1012.5, w: 30, h: 25, angle: 270 });
    expect((-1000 - view.y) * view.zoom).toBeGreaterThan(90);
    expect((-1000 - view.y) * view.zoom).toBeLessThan(740);
  });
});

describe("the words at an angle", () => {
  const label = (angle?: number): BoardObject => ({ id: "l", type: "text", x: 400, y: 300, text: "Accounts payable", size: 20, color: "#1e1e1e", ...(angle && { angle }) });

  it("are marked where they stand in the turned object", () => {
    open([label()], "payable");
    expect(search.words()).toEqual([{ x: 490, y: 300, w: 70, h: 25 }]);
    open([label(270)], "payable");
    expect(search.words()).toEqual([{ x: 445, y: 255, w: 70, h: 25, angle: 270 }]);
    open([{ id: "s", type: "shape", shape: "rect", x: 400, y: 300, w: 200, h: 100, text: "pay", color: "#1e1e1e", width: 2, angle: 30 }], "pay");
    // In the middle, about which the shape turns.
    const [{ x, y, w, h, angle }] = search.words();
    expect([x + w / 2, y + h / 2, angle]).toEqual([expect.closeTo(500), expect.closeTo(350), 30]);
  });
});

describe("going to the target of a link (formatted-text spec, 'Going to an object by a link')", () => {
  it("moves the view as to a hit, with the search closed", () => {
    open([note("far", 5000, 5000, "x"), note("near", 400, 300, "")]);
    search.close();
    search.showObject("near");
    expect(view).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(went).toBe(1);
    search.showObject("far");
    expect(view.zoom).toBe(1);
    expect(view.x + 500).toBeCloseTo(5050);
    expect(selected).toEqual([]);
    expect(search.state()).toBeNull();
    search.showObject("gone");
    expect(went).toBe(2);
  });
});
