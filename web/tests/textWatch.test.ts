import { describe, expect, it } from "vitest";
import { DUPLICATE_GAP } from "../src/engine/clipboard";
import { resolvedText, textOf, TextWatch, type TextConflict } from "../src/engine/tools/textWatch";
import type { EditField } from "../src/engine/tools/field";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { fakeToolContext, measure } from "./fakeToolContext";

const note = (text: string): BoardObject => ({ id: "n", type: "note", x: 0, y: 0, w: 100, h: 100, text, color: "#ffec99" });

/** A watch of the note "API" and the lines its field showed. */
function watching() {
  const ctx = fakeToolContext([note("API")]);
  const lines: string[] = [];
  const field = { warn: (line: string) => lines.push(line) } as unknown as EditField;
  return { ctx, lines, watch: new TextWatch("n", "API", field, ctx) };
}

describe("a text two people write in (shared-board spec)", () => {
  it("says once in the field who changed the text while it is open", () => {
    const { ctx, lines, watch } = watching();
    watch.received(new Map());
    expect(lines).toEqual([]);
    ctx.board.receive([note("API Monday")]);
    watch.received(new Map([["n", "Anna"]]));
    ctx.board.receive([note("API Monday!")]);
    watch.received(new Map([["n", "Anna"]]));
    expect(lines).toEqual(["Anna changed this text"]);
  });

  it("says Someone when the room did not say who", () => {
    const { ctx, lines, watch } = watching();
    ctx.board.receive([note("API Monday")]);
    watch.received(new Map());
    expect(lines).toEqual(["Someone changed this text"]);
  });

  it("is a conflict only when both changed the text, to different texts", () => {
    const { ctx, watch } = watching();
    expect(watch.conflict("API Tuesday")).toBeNull();
    ctx.board.receive([note("API Monday")]);
    watch.received(new Map([["n", "Anna"]]));
    expect(watch.conflict("API")).toBeNull();
    expect(watch.conflict("API Monday")).toBeNull();
    expect(watch.conflict("API Tuesday")).toMatchObject({ id: "n", mine: "API Tuesday", theirs: "API Monday", by: "Anna" });
    ctx.board.receive([]);
    expect(watch.conflict("API Tuesday")).toBeNull();
  });
});

describe("the texts of one connector (shared-board spec, 'Two people at the texts of one connector')", () => {
  const arrow: ConnectorObject = { id: "k", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1e1e1e", width: 3 };
  const at = (place: "text" | "startText" | "endText") => {
    const ctx = fakeToolContext([arrow]);
    const lines: string[] = [];
    return { ctx, lines, watch: new TextWatch("k", "", { warn: (line: string) => lines.push(line) } as unknown as EditField, ctx, place) };
  };

  it("does not mind a text written at another place", () => {
    const { ctx, lines, watch } = at("endText");
    ctx.board.receive([{ ...arrow, startText: "1" }]);
    watch.received(new Map([["k", "Anna"]]));
    expect(lines).toEqual([]);
    expect(watch.conflict("n")).toBeNull();
  });

  it("is a conflict at the same place, and mine goes to that place", () => {
    const { ctx, lines, watch } = at("endText");
    const now = { ...arrow, startText: "1", endText: "0..1" };
    ctx.board.receive([now]);
    watch.received(new Map([["k", "Anna"]]));
    expect(lines).toEqual(["Anna changed this text"]);
    const conflict = watch.conflict("n")!;
    expect(conflict).toMatchObject({ mine: "n", theirs: "0..1", place: "endText" });
    expect(resolvedText([now], conflict, "mine", measure)).toEqual({ kind: "update", items: [{ before: now, after: { ...now, endText: "n" } }] });
    const both = resolvedText([now], conflict, "both", measure);
    expect(both).toMatchObject({ kind: "add", items: [{ object: { type: "connector", startText: "1", endText: "n" } }] });
  });
});

describe("what an answer changes", () => {
  const conflict = (object: BoardObject, mine: string): TextConflict => ({ id: object.id, mine, theirs: textOf(object), by: "Anna", object });

  it("keeping mine sets the text", () => {
    const now = note("API Monday");
    expect(resolvedText([now], conflict(now, "API Tuesday"), "mine", measure)).toEqual({ kind: "update", items: [{ before: now, after: note("API Tuesday") }] });
  });

  it("keeping both adds a copy with mine, placed as a duplicate", () => {
    const now = note("API Monday");
    const op = resolvedText([now], conflict(now, "API Tuesday"), "both", measure);
    expect(op?.kind).toBe("add");
    const copy = op?.kind === "add" ? op.items[0]!.object : null;
    expect(copy).toMatchObject({ type: "note", text: "API Tuesday", x: 100 + DUPLICATE_GAP, y: 0 });
    expect(copy?.id).not.toBe("n");
  });

  it("keeps nothing of mine on an object someone deleted, but a copy still", () => {
    const gone = note("API Monday");
    expect(resolvedText([], conflict(gone, "API Tuesday"), "mine", measure)).toBeNull();
    expect(resolvedText([], conflict(gone, "API Tuesday"), "both", measure)?.kind).toBe("add");
  });

  it("removes a text object whose text I emptied, and grows a shape with mine", () => {
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "Hello", size: 20, color: "#1e1e1e" };
    expect(resolvedText([text], conflict(text, ""), "mine", measure)).toEqual({ kind: "remove", items: [{ object: text, index: 0 }] });
    const shape: ShapeObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 60, h: 40, color: "#1e1e1e", width: 2, text: "A" };
    const op = resolvedText([shape], conflict(shape, "A long text that needs more lines than one"), "mine", measure);
    const after = op?.kind === "update" ? (op.items[0]!.after as ShapeObject) : null;
    expect(after?.text).toBe("A long text that needs more lines than one");
    expect(after!.h).toBeGreaterThanOrEqual(40);
  });
});
