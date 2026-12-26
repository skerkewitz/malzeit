// Boards saved and kept by older malzeit versions still open as they were (board-files spec,
// board-storage spec). The fixtures were made by those versions' own apps:
// tests/fixtures/README.md says how.
import { afterEach, describe, expect, it, vi } from "vitest";
import { FORMAT_VERSION, parseBoard, serializeBoard } from "../src/engine/format";
import type { Picture } from "../src/engine/picture";
import type { BoardEntry } from "../src/engine/types";
import { restoreBoard } from "../src/ui/storage";
import { expectedAbout, expectedGrid, expectedObjects, fixture, VERSIONS, type Kept } from "./fixtures/old-versions";

/** The board's list: the entries of the description and the grid, if there are any, and the objects. */
const expected = (version: string) => [...expectedAbout(version), ...expectedGrid(version), ...expectedObjects(version)];

function opened(version: string): { objects: BoardEntry[]; pictures: Picture[] } {
  const board = parseBoard(fixture(`${version}.malzeit`));
  if ("error" in board) throw new Error(`${version}.malzeit: ${board.error}`);
  return board;
}

describe.each(VERSIONS)("the board saved by malzeit %s", (version) => {
  it("opens with the objects that version had on the board", () => {
    expect(opened(version).objects).toEqual(expected(version));
  });

  it("brings the picture of each image", () => {
    const board = opened(version);
    const shown = new Set(board.objects.flatMap((o) => (o.type === "image" ? [o.picture] : [])));
    expect(new Set(board.pictures.map((p) => p.name))).toEqual(shown);
  });

  it("is saved again in this version, with the same objects and pictures", () => {
    const board = opened(version);
    const pictures = new Map(board.pictures.map((p) => [p.name, p]));
    const text = serializeBoard(board.objects, (name) => pictures.get(name));
    const old = JSON.parse(fixture(`${version}.malzeit`));
    const saved = JSON.parse(text);
    expect(saved.malzeit).toBe(FORMAT_VERSION);
    expect(saved.images).toEqual(old.images);
    const again = parseBoard(text);
    expect(again).toEqual(board);
    // Opened and saved without a change, it is the same file (ADR-6J683VJX).
    if ("error" in again) throw new Error(again.error);
    expect(serializeBoard(again.objects, (name) => pictures.get(name))).toBe(text);
  });
});

describe.each(VERSIONS)("the board kept in the browser by malzeit %s", (version) => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const kept: Kept = JSON.parse(fixture(`${version}.storage.json`));

  it("comes back with its objects, name, saved state and view", () => {
    const items = new Map(Object.entries(kept.localStorage));
    vi.stubGlobal("localStorage", { getItem: (key: string) => items.get(key) ?? null });
    const written = JSON.parse(kept.localStorage["malzeit.board"]!);
    expect(restoreBoard()).toEqual({ objects: expected(version), name: written.name, unsaved: false, view: { x: 0, y: 0, zoom: 1 } });
  });

  it("has the picture of each image in the pictures' store", () => {
    const shown = expected(version).flatMap((o) => (o.type === "image" ? [o.picture] : []));
    expect(Object.keys(kept.pictures).sort()).toEqual(shown.sort());
  });
});
