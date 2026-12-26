// The description and the tags of a board (board-description spec), without a browser.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkedAbout, DEFAULT_ABOUT, MAX_DESCRIPTION, MAX_TAG, MAX_TAGS, tagsOf, withAbout } from "../src/engine/about";
import { Board } from "../src/engine/board";
import { toClipboard } from "../src/engine/clipboard";
import { replaceAll } from "../src/engine/commands";
import { checkedEntry, parseBoard, serializeBoard } from "../src/engine/format";
import { gridEntry } from "../src/engine/grid";
import { applyPatches, type Patch } from "../src/engine/patch";
import type { AboutEntry, BoardEntry, BoardObject } from "../src/engine/types";
import { drawablePatches } from "../src/room/session";
import { box as black } from "./fakeToolContext";

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
const box = (id: string) => ({ ...black(id, 0, 0), color: "#1e1e1e" }) as BoardEntry & BoardObject;
const LOGIN = withAbout(DEFAULT_ABOUT, { description: "How login works", "tag:login": "Login", "tag:api": "API" });

function boardOf(entries: BoardEntry[]): Board {
  const board = new Board();
  board.replace(entries);
  return board;
}
const change = (board: Board, changes: Parameters<typeof withAbout>[1]): Patch[] => board.commit({ kind: "about", to: withAbout(board.about(), changes) });

describe("the description and the tags", () => {
  it("are taken without blanks around them, and blanks only are none", () => {
    const about = withAbout(DEFAULT_ABOUT, { description: "  Login\n", "tag:api": " API " });
    expect(about).toEqual({ ...DEFAULT_ABOUT, description: "Login", "tag:api": "API" });
    expect(withAbout(about, { description: " \n ", "tag:api": null })).toEqual(DEFAULT_ABOUT);
    expect(tagsOf(LOGIN)).toEqual(["API", "Login"]);
  });

  it("are one change that undo takes back and redo brings again, and no object", () => {
    const board = boardOf([gridEntry({ on: true, step: 20 }), box("a")]);
    change(board, { description: "Login", "tag:api": "API" });
    expect(board.objects.map((o) => o.id)).toEqual(["a"]);
    board.undo();
    expect(board.about()).toEqual(DEFAULT_ABOUT);
    expect(board.canUndo).toBe(false);
    board.redo();
    expect(board.about()).toEqual({ ...DEFAULT_ABOUT, description: "Login", "tag:api": "API" });
  });

  it("make no change when they stay as they are", () => {
    expect(change(boardOf([LOGIN]), { description: "How login works" })).toEqual([]);
    expect(change(boardOf([]), {})).toEqual([]);
  });

  it("puts an object where it belongs with the entry before, between and after the others", () => {
    for (const at of [0, 1, 2]) {
      const list: BoardEntry[] = [box("a"), box("b")];
      list.splice(at, 0, LOGIN);
      const board = boardOf(list);
      board.commit({ kind: "add", items: [{ object: box("c"), index: 1 }] });
      board.reset();
      expect(board.objects.map((o) => o.id)).toEqual(["a", "c", "b"]);
    }
  });

  it("of two people who change them at once both hold, and undo takes back only the own", () => {
    const [anna, stefan] = [boardOf([]), boardOf([])];
    const annas = change(anna, { "tag:api": "API", description: "Login" });
    const stefans = change(stefan, { "tag:retro": "Retro" });
    const room: BoardEntry[] = [];
    applyPatches(room, annas);
    applyPatches(room, stefans);
    anna.receive(room);
    expect(tagsOf(anna.about())).toEqual(["API", "Retro"]);
    applyPatches(room, anna.undo());
    expect(room).toEqual([{ ...DEFAULT_ABOUT, "tag:retro": "Retro" }]);
  });

  it("come and go with a board that takes the place of another", () => {
    const board = boardOf([LOGIN, box("a")]);
    board.commit(replaceAll(board.objects, [withAbout(DEFAULT_ABOUT, { "tag:retro": "Retro" }), box("b")]));
    expect(board.about()).toEqual({ ...DEFAULT_ABOUT, "tag:retro": "Retro" });
    board.undo();
    expect(board.about()).toEqual(LOGIN);
  });
});

describe("in a file", () => {
  it("they are the first line of the objects, which can be read by itself", () => {
    const board = boardOf([gridEntry({ on: true, step: 20 }), box("a"), LOGIN]);
    const text = serializeBoard(board.entries());
    expect(text.split("\n").slice(0, 5)).toEqual([
      "{",
      '"malzeit":21',
      ',"objects":[',
      '{"id":"about","type":"about","description":"How login works","tag:api":"API","tag:login":"Login"}',
      ',{"id":"grid","type":"grid","on":true,"step":20}',
    ]);
    const opened = parseBoard(text);
    if ("error" in opened) throw new Error(opened.error);
    expect(serializeBoard(boardOf(opened.objects).entries())).toBe(text);
  });

  it("a board without them has no line for them, also after they were taken away", () => {
    const board = boardOf([LOGIN, box("a")]);
    change(board, { description: null, "tag:api": null, "tag:login": null });
    expect(board.entries().map((e) => e.id)).toEqual(["a"]);
  });

  it("a connector cannot stick to them", () => {
    const line = { id: "l", type: "connector", x1: 0, y1: 0, x2: 9, y2: 9, color: "#1e1e1e", width: 2, start: { id: "about", fx: 0, fy: 0 } };
    const opened = parseBoard(JSON.stringify({ malzeit: 21, objects: [LOGIN, line] }));
    expect("error" in opened ? opened : opened.objects[1]).not.toHaveProperty("start");
  });

  it("copied objects do not take them along", () => {
    const board = boardOf([LOGIN, box("a")]);
    const { html, text } = toClipboard(board.objects);
    expect(decodeURIComponent(html) + text).not.toContain("login");
  });
});

describe("from outside", () => {
  const cases = read("testdata/objects/about.json") as { name: string; entry: AboutEntry; taken: boolean }[];

  it.each(cases.map((c) => [c.name, c] as const))("%s", (_, { entry, taken }) => {
    expect(checkedEntry(entry)).toEqual(taken ? entry : null);
    expect(parseBoard(JSON.stringify({ malzeit: 21, objects: [entry] }))).toEqual(taken ? { objects: [entry], pictures: [] } : { error: "invalid" });
  });

  it("they are taken without what malzeit does not know, and only under their id", () => {
    expect(checkedAbout({ ...LOGIN, extra: 1 })).toEqual(LOGIN);
    expect(checkedAbout({ ...DEFAULT_ABOUT, description: "  " })).toEqual(DEFAULT_ABOUT);
    expect(checkedEntry({ ...LOGIN, id: "x" })).toBeNull();
    expect(checkedEntry({ ...box("a"), id: "about" })).toBeNull();
    expect(drawablePatches([LOGIN], [{ set: "about", props: { "tag:api": 5 } }])).toEqual([]);
  });

  it("the agent's tool has the same limits", () => {
    const { limits } = read("agent/malzeit-room/objects.json") as { limits: Record<string, number> };
    expect([limits["board-description"], limits.tag, limits.tags]).toEqual([MAX_DESCRIPTION, MAX_TAG, MAX_TAGS]);
  });
});
