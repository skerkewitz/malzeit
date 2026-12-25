// The cases in testdata/objects/, which agent/tests/test_objects.py runs against the rules of the
// coding agent's tool as well, and the parts of those rules that can be compared with the app's
// own (agent/malzeit-room/objects.json). A failure here after a new shape, colour or property means
// that objects.json needs it too, and testdata/objects/ a case.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMAT_VERSION, readStored } from "../src/engine/format";
import { LOOKS } from "../src/engine/diagramLooks";
import { FILL_KINDS } from "../src/engine/gradient";
import { GRID_ALIGNS } from "../src/engine/layoutGrid";
import { COLORS, HEAD_SHAPES, HIGHLIGHT_COLORS, LETTER_SPACING, NOTE_COLORS, TEXT_WEIGHTS } from "../src/engine/palette";
import { isFormMeaning, kindOf, MORE_SHAPES, SHAPE_KINDS, SHAPE_MEANINGS } from "../src/engine/shapes";

type Raw = Record<string, unknown>;
interface Case {
  name: string;
  object: Raw;
  unknown?: string[];
}
interface Rules {
  version: number;
  colours: Record<"line" | "note" | "highlight", Record<string, string>>;
  words: Record<string, string[]>;
  limits: Record<string, number>;
}

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
const cases = (name: string) => (read(`testdata/objects/${name}`) as Case[]).map((c) => [c.name, c] as const);
const rules = read("agent/malzeit-room/objects.json") as Rules;
const drawable = cases("drawable.json");

/** `raw` as the app holds it when a room sends it, with a stroke's points as they came. */
function taken(raw: Raw): Raw | null {
  const o = readStored(raw) as Raw | null;
  return o && raw.type === "stroke" ? { ...o, points: raw.points } : o;
}

describe("the objects in testdata/objects/", () => {
  it.each(drawable)("%s: is drawn with everything it has", (_, { object }) => {
    expect(taken(object)).toEqual(object);
  });

  it.each(cases("undrawable.json"))("%s: is not drawn", (_, { object }) => {
    expect(taken(object)).toBeNull();
  });

  it.each(cases("unknown.json"))("%s: is drawn without what malzeit does not know", (_, { object, unknown }) => {
    const known = Object.fromEntries(Object.entries(object).filter(([key]) => !unknown!.includes(key)));
    expect(taken(object)).toEqual(known);
  });
});

describe("agent/malzeit-room/objects.json", () => {
  const entries = [...SHAPE_KINDS, ...MORE_SHAPES, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)].map((k) => k.kind);
  const sorted = (words: Iterable<string>) => [...new Set(words)].sort();
  const named = (colours: readonly { name: string; value: string }[]) => Object.fromEntries(colours.map((c) => [c.name.toLowerCase(), c.value]));
  const example = (type: string) => drawable.find(([, c]) => c.object.type === type)![1].object;

  it("is of the app's file format", () => {
    expect(rules.version).toBe(FORMAT_VERSION);
  });

  it("has the app's shapes, meanings, heads, alignments, looks and colours", () => {
    expect(sorted(rules.words.shape)).toEqual(sorted(entries.map(kindOf)));
    expect(sorted(rules.words.meaning)).toEqual(sorted(entries.filter(isFormMeaning)));
    expect(sorted(rules.words.head)).toEqual(sorted(HEAD_SHAPES.map((h) => h.value)));
    expect(sorted(rules.words["grid-align"])).toEqual(sorted(GRID_ALIGNS));
    expect(sorted(rules.words.gradient)).toEqual(sorted(FILL_KINDS.map((k) => k.value).filter((k) => k !== "plain")));
    expect(sorted(rules.words.look)).toEqual(sorted(LOOKS.map((l) => l.value)));
    expect(rules.words.weight).toEqual(TEXT_WEIGHTS.map((w) => w.value));
    expect([rules.limits["letter-spacing-least"], rules.limits["letter-spacing"]]).toEqual([LETTER_SPACING.min, LETTER_SPACING.max]);
    expect(rules.colours).toEqual({ line: named(COLORS), note: named(NOTE_COLORS), highlight: named(HIGHLIGHT_COLORS) });
  });

  it.each([
    ["dash", "connector", "dash"],
    ["outline", "shape", "outline"],
    ["route", "connector", "route"],
    ["text-fit", "shape", "fit"],
    ["text-align", "shape", "textAlign"],
    ["shadow", "shape", "shadow"],
    ["shadow", "image", "shadow"],
  ])("has only words for %s that a %s takes as its %s", (words, type, property) => {
    for (const word of rules.words[words]) expect(taken({ ...example(type), [property]: word })).not.toBeNull();
  });

  const times = <T>(n: number, item: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => item(i));
  const grid = (more: Raw) => [{ kind: "rows", count: 1, align: "start", gutter: 0, margin: 0, size: 1, offset: 0, color: "#1e1e1e", opacity: 1, ...more }];
  it.each<[string, string, (n: number) => Raw]>([
    ["source", "mermaid", (n) => ({ source: "x".repeat(n) })],
    ["frame-name", "frame", (n) => ({ name: "x".repeat(n) })],
    ["image-name", "image", (n) => ({ name: "x".repeat(n) })],
    ["description", "image", (n) => ({ description: "x".repeat(n) })],
    ["groups", "note", (n) => ({ groups: times(n, String) })],
    ["via", "connector", (n) => ({ via: times(n, () => ({ t: 0.5, dx: 0, dy: 0 })) })],
    ["legs", "connector", (n) => ({ legs: times(n, (i) => ({ axis: i % 2 ? "x" : "y", t: 0.5, d: 0 })) })],
    ["grids", "frame", (n) => ({ grids: times(n, () => grid({})[0]) })],
    ["bands", "frame", (n) => ({ grids: grid({ count: n }) })],
    ["length", "frame", (n) => ({ grids: grid({ gutter: n }) })],
    ["step", "frame", (n) => ({ grids: [{ kind: "squares", step: n, color: "#1e1e1e", opacity: 1 }] })],
    ["radius", "shape", (n) => ({ radius: n })],
    ["shadow-offset", "shape", (n) => ({ shadow: { x: n, y: 0, blur: 0, color: "#1e1e1e" } })],
    ["shadow-blur", "image", (n) => ({ shadow: { x: 0, y: 0, blur: n, color: "#1e1e1e" } })],
    ["gradient", "shape", (n) => ({ fill: "#a5d8ff", gradient: { kind: "linear", from: [0, 0], to: [0, n], stops: [[1, "#1971c2"]] } })],
    ["polygon", "shape", (n) => ({ shape: "polygon", corners: times(n, () => [0, 0]) })],
  ])("has the app's limit for %s", (limit, type, props) => {
    const most = rules.limits[limit];
    expect(taken({ ...example(type), ...props(most) })).not.toBeNull();
    expect(taken({ ...example(type), ...props(most + 1) })).toBeNull();
  });
});
