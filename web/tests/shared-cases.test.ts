// The cases in testdata/rooms/, which server/tests/test_shared_cases.py runs against the
// server's rules as well (issue #41): changes applied to a board, and messages the server takes
// or refuses. testdata/rooms/README.md says what the files hold.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { placeBoundEnds } from "../src/engine/connectors";
import { checkedObject } from "../src/engine/format";
import { inOrder } from "../src/engine/order";
import { applyPatches, type Patch } from "../src/engine/patch";
import type { BoardObject } from "../src/engine/types";
import { DEFAULT_LIMITS, drawablePatches, exceedsLimits } from "../src/room/session";

const CASES = new URL("../../testdata/rooms/", import.meta.url);

interface Change {
  patches: Patch[];
  refused?: number;
}

interface Case {
  name: string;
  limits?: { objects?: number; patches?: number };
  board: BoardObject[];
  changes: Change[];
  board_after: BoardObject[];
  drawn_after?: BoardObject[];
}

interface Example {
  name: string;
  message?: { type: string } & Record<string, unknown>;
  text?: string;
  refused?: number;
}

/** `value` with each generator in a list, {"repeat": n, "each": item, "from": start},
 * replaced by n copies of item in which "{i}" in a string becomes start, start + 1, ... */
function expand(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  if (!Array.isArray(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, expand(v)]));
  const out: unknown[] = [];
  for (const item of value) {
    const keys = typeof item === "object" && item !== null && !Array.isArray(item) ? Object.keys(item).filter((k) => k !== "from") : [];
    if (keys.length === 2 && keys.includes("repeat") && keys.includes("each")) {
      const { repeat, each, from = 0 } = item as { repeat: number; each: unknown; from?: number };
      const text = JSON.stringify(each);
      for (let i = from; i < from + repeat; i++) out.push(JSON.parse(text.replaceAll("{i}", String(i))));
    } else out.push(expand(item));
  }
  return out;
}

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, CASES), "utf8"));

const files = readdirSync(new URL("changes/", CASES))
  .filter((f) => f.endsWith(".json"))
  .sort();
const cases: [string, string][] = files.flatMap((file) => (read(`changes/${file}`) as Case[]).map((c): [string, string] => [file, c.name]));
// One text for each case: all of limits.json together are 32 MB.
const texts = new Map(files.flatMap((file) => (expand(read(`changes/${file}`)) as Case[]).map((c): [string, string] => [`${file}: ${c.name}`, JSON.stringify(c)])));
/** A new copy of the case, expanded. */
const caseOf = (file: string, name: string): Case => JSON.parse(texts.get(`${file}: ${name}`)!) as Case;
/** The limit of a case, in ms: limits.json fills boards with 20,000 objects and replaces them all, which is real
 * work of the app and takes a busy machine seconds (issue #561). */
const TIMEOUT = 30_000;
const accepted = (c: Case): Change[] => c.changes.filter((change) => change.refused === undefined);

describe("the changes in testdata/rooms/changes/", () => {
  it("are there, each with its own name", () => {
    expect(cases.length).toBeGreaterThan(30);
    expect(new Set(cases.map(([, name]) => name)).size).toBe(cases.length);
  });

  // A refused change never reaches a browser: the server sends only the changes it took.
  it.each(cases)("%s: %s, by the rules of applyPatches", (file, name) => {
    const c = caseOf(file, name);
    const objects = c.board;
    for (const change of accepted(c)) applyPatches(objects, change.patches);
    expect(objects).toEqual(c.board_after);
  }, TIMEOUT);

  it.each(cases)("%s: %s, as a browser in the room shows it", (file, name) => {
    const c = caseOf(file, name);
    // As RoomSession takes the welcome and each change from the server, and the board puts
    // the bound ends on their targets and the objects in drawing order (ADR-6HRMMRE9).
    const objects = c.board.map(checkedObject).filter((o): o is BoardObject => o !== null);
    for (const change of accepted(c)) applyPatches(objects, drawablePatches(objects, change.patches));
    placeBoundEnds(objects, (line, size) => line.length * size * 0.5);
    expect(inOrder(objects)).toEqual(c.drawn_after ?? c.board_after);
  }, TIMEOUT);

  // The browser checks its own change against the room's limits before sending it, and must
  // refuse exactly what the server refuses with 413.
  it.each(cases)("%s: %s, as a browser checks its own changes against the limits", (file, name) => {
    const c = caseOf(file, name);
    const limits = { ...DEFAULT_LIMITS, ...c.limits };
    const objects = c.board.map(checkedObject).filter((o): o is BoardObject => o !== null);
    for (const change of c.changes) {
      expect(exceedsLimits(objects, change.patches, limits) !== null).toBe(change.refused === 413);
      if (change.refused === undefined) applyPatches(objects, drawablePatches(objects, change.patches));
    }
  }, TIMEOUT);
});

describe("the messages in testdata/rooms/messages.json", () => {
  const data = expand(read("messages.json")) as { board: BoardObject[]; examples: Example[] };
  const valid = data.examples.filter((e) => e.refused === undefined);
  const message = (e: Example) => e.message ?? (JSON.parse(e.text!) as Record<string, unknown>);

  it("include a valid one of every type a browser or an agent sends", () => {
    expect(new Set(valid.map((e) => message(e).type))).toEqual(new Set(["change", "progress", "presence", "look", "drawn", "selection", "told", "leave"]));
  });

  // The server passes on a change it takes as it came, so every browser draws all of it.
  it.each(valid.filter((e) => message(e).type === "change").map((e) => [e.name, e] as const))("%s: a browser applies every patch", (_, e) => {
    const patches = message(e).patches as Patch[];
    expect(drawablePatches(data.board, patches)).toEqual(patches);
  });

  it.each(valid.filter((e) => message(e).type === "progress").map((e) => [e.name, e] as const))("%s: a browser shows every object", (_, e) => {
    const objects = message(e).objects as BoardObject[];
    expect(objects.map(checkedObject)).toEqual(objects);
  });
});
