import { describe, expect, it } from "vitest";
import { checkedObject, fileText, FORMAT_VERSION, parseBoard, readStored, serializeBoard, storedForm } from "../src/engine/format";
import { applyPatches } from "../src/engine/patch";
import { MAX_SOURCE } from "../src/engine/mermaid";
import { encodePoints } from "../src/engine/strokes";
import { pictureFrom, toBase64, type Picture } from "../src/engine/picture";
import type { BoardEntry, BoardObject, ImageObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { jpegHeader, pngHeader } from "./pictureBytes";

const c = { color: "#1e1e1e", width: 3 };
const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 10, 10], ...c };
const line: BoardObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 50, y2: 0, color: "#e03131", width: 6 };
const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
/** The rectangle as files of version 1 and 2 hold it. */
const oldRect = { id: "r", type: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
const ellipse: BoardObject = { id: "e", type: "shape", shape: "ellipse", x: 200, y: 0, w: 100, h: 50, ...c };
const text: BoardObject = { id: "t", type: "text", x: 0, y: 100, text: "hello\nworld", size: 24, color: "#1971c2" };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 200, w: 200, h: 200, text: "API", color: "#fcc2d7" };
const arrow: ConnectorObject = { id: "a", type: "connector", endHead: "arrow", x1: 100, y1: 25, x2: 100, y2: 300, ...c, start: { id: "r", fx: 1, fy: 0.5 }, end: { id: "n", fx: 0.5, fy: 0.5 } };
const diagram: BoardObject = { id: "m", type: "mermaid", x: 300, y: 0, w: 240, h: 120, source: "flowchart LR\n  A --> B" };
const png = pictureFrom(pngHeader(800, 450, 100))!;
const jpeg = pictureFrom(jpegHeader(640, 480))!;
const shot: ImageObject = { id: "i", type: "image", x: 0, y: 500, w: 800, h: 450, picture: png.name, name: "Login page" };
const copy: ImageObject = { id: "i2", type: "image", x: 900, y: 500, w: 400, h: 225, picture: png.name };
const photo: ImageObject = { id: "p", type: "image", x: 0, y: 1000, w: 640, h: 480, picture: jpeg.name, description: "The whiteboard" };
const pictures = new Map<string, Picture>([png, jpeg].map((p) => [p.name, p]));
const pictureOf = (name: string) => pictures.get(name);

/** A text of this version with `objects` and the given `images` table. */
function withImages(objects: unknown[], images: unknown): string {
  return JSON.stringify({ malzeit: FORMAT_VERSION, objects, images });
}

describe("serializeBoard and parseBoard", () => {
  it("round-trip every object type in order, bindings included", () => {
    const all = [stroke, line, rect, ellipse, text, note, arrow, diagram];
    const text_ = serializeBoard(all);
    expect(parseBoard(text_)).toEqual({ objects: all, pictures: [] });
  });

  it("write every board in this version, also one that malzeit 0.1.0 could show (ADR-6HRH9KN6)", () => {
    const data = JSON.parse(serializeBoard([rect, note, arrow], pictureOf));
    expect(data).toEqual({ malzeit: FORMAT_VERSION, objects: [rect, note, arrow] });
  });

  it("write a board with images with each picture once", () => {
    const data = JSON.parse(serializeBoard([shot, rect, copy, photo], pictureOf));
    expect(data.malzeit).toBe(FORMAT_VERSION);
    expect(data.objects).toEqual([shot, rect, copy, photo]);
    expect(data.images).toEqual({
      [png.name]: { type: "image/png", data: toBase64(png.bytes) },
      [jpeg.name]: { type: "image/jpeg", data: toBase64(jpeg.bytes) },
    });
  });

  it("round-trip images with their pictures", () => {
    const result = parseBoard(serializeBoard([shot, copy, photo], pictureOf));
    expect(result).toEqual({ objects: [shot, copy, photo], pictures: [png, jpeg] });
  });

  it("leave out an image whose picture is not there, and say so", () => {
    const data = JSON.parse(serializeBoard([rect, shot, photo], (name) => (name === jpeg.name ? jpeg : undefined)));
    expect(data.objects).toEqual([rect, photo]);
    expect(Object.keys(data.images)).toEqual([jpeg.name]);
  });

  it("keep whether a note reads Markdown, and read notes of older files as plain", () => {
    const md: BoardObject = { ...note, id: "m", markdown: true };
    expect(parseBoard(serializeBoard([note, md]))).toEqual({ objects: [note, md], pictures: [] });
    expect(parseBoard(JSON.stringify({ malzeit: 12, objects: [note] }))).toEqual({ objects: [note], pictures: [] });
    // false is the same as leaving it out.
    expect(parseBoard(JSON.stringify({ malzeit: FORMAT_VERSION, objects: [{ ...note, markdown: false }] }))).toEqual({ objects: [note], pictures: [] });
    expect(parseBoard(JSON.stringify({ malzeit: FORMAT_VERSION, objects: [{ ...note, markdown: "yes" }] }))).toEqual({ error: "invalid" });
  });

  it("keep Markdown on shapes and texts and the alignment of shapes, both left out at their default", () => {
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "**a**", size: 24, color: "#1e1e1e" };
    const objects: BoardObject[] = [{ ...rect, text: "**a**", markdown: true, textAlign: "left" } as BoardObject, { ...text, markdown: true }];
    expect(parseBoard(serializeBoard(objects))).toEqual({ objects, pictures: [] });
    const read = (o: object, malzeit = FORMAT_VERSION) => parseBoard(JSON.stringify({ malzeit, objects: [o] }));
    expect(read(text, 13)).toEqual({ objects: [text], pictures: [] });
    expect(read({ ...rect, markdown: false, textAlign: "center" })).toEqual({ objects: [rect], pictures: [] });
    expect(read({ ...text, markdown: 1 })).toEqual({ error: "invalid" });
    expect(read({ ...rect, markdown: "yes" })).toEqual({ error: "invalid" });
    expect(read({ ...rect, textAlign: "right" })).toEqual({ objects: [{ ...rect, textAlign: "right" }], pictures: [] });
    expect(read({ ...rect, textAlign: "end" })).toEqual({ error: "invalid" });
  });

  it("read a version 1 file as before", () => {
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [rect, note] }))).toEqual({ objects: [rect, note], pictures: [] });
  });

  it("refuse an image whose picture the file lacks", () => {
    expect(parseBoard(withImages([shot, photo], { [png.name]: { type: "image/png", data: toBase64(png.bytes) } }))).toEqual({ error: "invalid" });
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [shot] }))).toEqual({ error: "invalid" });
  });

  it("refuse a picture whose bytes do not match its name or its type", () => {
    const other = pictureFrom(pngHeader(10, 10))!;
    for (const entry of [
      { type: "image/png", data: toBase64(other.bytes) },
      { type: "image/jpeg", data: toBase64(png.bytes) },
      { type: "image/png", data: "not base64!" },
      { type: "image/png" },
      "iVBOR",
    ]) {
      expect(parseBoard(withImages([shot], { [png.name]: entry }))).toEqual({ error: "invalid" });
    }
    expect(parseBoard(withImages([], { "sha256-xyz": { type: "image/png", data: toBase64(png.bytes) } }))).toEqual({ error: "invalid" });
    expect(parseBoard(withImages([shot], [png.name]))).toEqual({ error: "invalid" });
  });

  it("read images without pictures from the browser's storage, where pictures live apart", () => {
    expect(parseBoard(JSON.stringify({ malzeit: 2, objects: [shot] }), { picturesElsewhere: true })).toEqual({ objects: [shot], pictures: [] });
  });

  it("read an empty board", () => {
    expect(parseBoard(serializeBoard([]))).toEqual({ objects: [], pictures: [] });
  });

  it("refuse what is not a malzeit board", () => {
    for (const t of ["\x89PNG\r\n", "", "[]", "null", '{"objects": []}', '{"malzeit": "1", "objects": []}', '{"malzeit": 1}', '{"malzeit": 0, "objects": []}']) {
      expect(parseBoard(t)).toEqual({ error: "not-malzeit" });
    }
  });

  it("refuse a newer version", () => {
    expect(parseBoard(JSON.stringify({ malzeit: FORMAT_VERSION + 1, objects: [rect] }))).toEqual({ error: "newer" });
    expect(FORMAT_VERSION).toBe(22);
  });

  it("refuse an object malzeit cannot draw, and two objects with one id", () => {
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [rect, { ...rect, id: "x", w: "big" }] }))).toEqual({ error: "invalid" });
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [rect, { ...ellipse, id: "r" }] }))).toEqual({ error: "invalid" });
  });

  it("refuse a diagram without a source, with a source too long, or without a size", () => {
    const { source: _, ...noSource } = diagram as Extract<BoardObject, { type: "mermaid" }>;
    for (const bad of [noSource, { ...diagram, source: 7 }, { ...diagram, source: "x".repeat(MAX_SOURCE + 1) }, { ...diagram, w: 0 }, { ...diagram, h: -1 }]) {
      expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [bad] }))).toEqual({ error: "invalid" });
    }
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [{ ...diagram, source: "x".repeat(MAX_SOURCE) }] }))).not.toHaveProperty("error");
  });

  it("drop the bindings to objects that are not in the file", () => {
    const result = parseBoard(serializeBoard([rect, arrow]));
    if (!("objects" in result)) throw new Error("refused");
    const a = result.objects[1] as ConnectorObject;
    expect(a.start).toEqual({ id: "r", fx: 1, fy: 0.5 });
    expect(a.end).toBeUndefined();
  });
});

describe("shapes in files (board-files spec, ADR-6J5CE0X0)", () => {
  const diamond: ShapeObject = { id: "d", type: "shape", shape: "diamond", x: 0, y: 0, w: 100, h: 60, ...c };
  const full: ShapeObject = {
    id: "f",
    type: "shape",
    shape: "cylinder",
    x: 10,
    y: 20,
    w: 120,
    h: 160,
    color: "#1971c2",
    width: 6,
    fill: "#f1f3f5",
    outline: "dashed",
    text: "orders",
    textSize: 36,
    fit: "grow",
  };

  it("read the rectangles and ellipses of malzeit 0.1.0 as shapes of that kind", () => {
    const old = JSON.stringify({ malzeit: 1, objects: [oldRect, { id: "e", type: "ellipse", x: 200, y: 0, w: 100, h: 50, ...c }] });
    expect(parseBoard(old)).toEqual({ objects: [rect, ellipse], pictures: [] });
  });

  it("read a file of malzeit 0.2.0 with rectangles, an ellipse and an image", () => {
    const old = withImages([oldRect, { id: "e", type: "ellipse", x: 200, y: 0, w: 100, h: 50, ...c }, shot], { [png.name]: { type: "image/png", data: toBase64(png.bytes) } });
    const result = parseBoard(old.replace('"malzeit":3', '"malzeit":2'));
    expect(result).toEqual({ objects: [rect, ellipse, shot], pictures: [png] });
  });

  it("write a board with a new kind with its images", () => {
    expect(JSON.parse(serializeBoard([rect, diamond]))).toEqual({ malzeit: FORMAT_VERSION, objects: [rect, diamond] });
    const data = JSON.parse(serializeBoard([diamond, shot], pictureOf));
    expect(data.objects).toEqual([diamond, shot]);
    expect(Object.keys(data.images)).toEqual([png.name]);
  });

  it("round-trip every property of a shape", () => {
    expect(parseBoard(serializeBoard([full, rect]))).toEqual({ objects: [full, rect], pictures: [] });
  });

  it("take any fill colour, with or without transparency", () => {
    const result = parseBoard(JSON.stringify({ malzeit: 3, objects: [{ ...diamond, fill: "#1971C240" }] }));
    expect(result).toEqual({ objects: [{ ...diamond, fill: "#1971c240" }], pictures: [] });
  });

  it("leave out properties at their default", () => {
    const result = parseBoard(JSON.stringify({ malzeit: 3, objects: [{ ...diamond, outline: "solid", text: "", textSize: 24, fit: "shrink" }] }));
    expect(result).toEqual({ objects: [diamond], pictures: [] });
  });

  it("refuse an unknown kind, a broken fill, outline, text size or fit", () => {
    for (const bad of [
      { ...diamond, shape: "octagon" },
      { ...diamond, fill: "red" },
      { ...diamond, fill: "#12345" },
      { ...diamond, outline: "wavy" },
      { ...diamond, text: 7 },
      { ...diamond, textSize: 0 },
      { ...diamond, fit: "squeeze" },
    ]) {
      expect(parseBoard(JSON.stringify({ malzeit: 3, objects: [bad] }))).toEqual({ error: "invalid" });
    }
  });

  it("turn an old rectangle from a room into a shape, as the check of incoming objects does", () => {
    expect(checkedObject(oldRect)).toEqual(rect);
    expect(checkedObject({ ...full, extra: 1 })).toEqual(full);
  });

  it("keep the board for the browser's storage in this version, shapes as shapes", () => {
    expect(storedForm([rect, note, full])).toEqual({ malzeit: FORMAT_VERSION, objects: [rect, note, full] });
  });
});

describe("strokes in files (board-files spec, ADR-6HRH9JCS)", () => {
  const drawn: BoardObject = { id: "k", type: "stroke", points: [10.12345, 20.98765, 12.5, 21.0001, 15.04, 19.96], ...c };
  const onTenth: BoardObject = { ...drawn, points: [10.1, 21, 12.5, 21, 15, 20] };

  it("write a stroke's points as compact text, rounded to a tenth", () => {
    const data = JSON.parse(serializeBoard([drawn]));
    expect(data.objects[0]).toEqual({ ...drawn, points: encodePoints(onTenth.points) });
    expect(parseBoard(JSON.stringify(data))).toEqual({ objects: [onTenth], pictures: [] });
  });

  it("read the points of strokes from version 1 to 3 as lists, rounded to a tenth", () => {
    for (const malzeit of [1, 2, 3]) {
      expect(parseBoard(JSON.stringify({ malzeit, objects: [drawn] }))).toEqual({ objects: [onTenth], pictures: [] });
    }
  });

  it("refuse a list of points in this version, and text that is not points", () => {
    expect(parseBoard(JSON.stringify({ malzeit: FORMAT_VERSION, objects: [drawn] }))).toEqual({ error: "invalid" });
    for (const points of ["", "A", "!!", "g", "ABC", 7]) {
      expect(parseBoard(JSON.stringify({ malzeit: FORMAT_VERSION, objects: [{ ...drawn, points }] }))).toEqual({ error: "invalid" });
    }
    expect(parseBoard(JSON.stringify({ malzeit: 3, objects: [{ ...drawn, points: encodePoints(onTenth.points) }] }))).toEqual({ error: "invalid" });
  });

  it("take a list of points from a room only when asked to", () => {
    expect(readStored(drawn)).toBeNull();
    expect(readStored(drawn, { either: true })).toEqual(onTenth);
    expect(readStored({ ...drawn, points: encodePoints(drawn.points as number[]) })).toEqual(onTenth);
  });
});

describe("connectors in files (board-files spec, ADR-6J5CE00R)", () => {
  const full = { id: "k", type: "connector", x1: 0, y1: 0, x2: 100, y2: 50, ...c, startHead: "hollow-diamond", endHead: "triangle", dash: "dotted", route: "curve", via: [{ t: 0.25, dx: 0, dy: -20 }, { t: 0.75, dx: 5, dy: 20 }], bend: -30 };

  it("round-trip a connector with every property", () => {
    expect(parseBoard(serializeBoard([full as BoardObject]))).toEqual({ objects: [full], pictures: [] });
  });

  it("leave out the defaults and a head of none", () => {
    expect(checkedObject({ ...full, startHead: "none", endHead: "none", dash: "solid", route: "straight", via: [], bend: undefined })).toEqual({ id: "k", type: "connector", x1: 0, y1: 0, x2: 100, y2: 50, ...c });
  });

  it("refuse a property malzeit cannot draw", () => {
    for (const wrong of [{ startHead: "star" }, { endHead: 3 }, { dash: "wavy" }, { route: "spline" }, { bend: "deep" }, { bend: Infinity },
      { via: "zigzag" }, { via: [{ t: 0.5, dx: 0 }] }, { via: [{ t: 0, dx: 0, dy: 0 }] }, { via: [{ t: 1, dx: 0, dy: 0 }] }, { via: [{ t: 0.6, dx: 0, dy: 0 }, { t: 0.4, dx: 0, dy: 0 }] }, { via: [{ t: 0.5, dx: NaN, dy: 0 }] },
      { via: Array.from({ length: 201 }, () => ({ t: 0.5, dx: 0, dy: 0 })) }]) {
      expect(checkedObject({ ...full, ...wrong })).toBeNull();
    }
  });

  it("keep an elbow's legs, and refuse ones that do not take turns or lie outside its ends (ADR-6J5CE00R)", () => {
    const elbow = { id: "k", type: "connector", x1: 0, y1: 0, x2: 100, y2: 50, ...c, route: "elbow", legs: [{ axis: "x", t: 0, d: 24 }, { axis: "y", t: 0.25, d: -40 }, { axis: "x", t: 1, d: -24 }] };
    expect(parseBoard(serializeBoard([elbow as BoardObject]))).toEqual({ objects: [elbow], pictures: [] });
    expect(checkedObject({ ...elbow, legs: [] })).not.toHaveProperty("legs");
    for (const legs of ["three", [{ axis: "z", t: 0, d: 0 }], [{ axis: "x", t: 1.5, d: 0 }], [{ axis: "x", t: 0 }], [{ axis: "x", t: 0, d: 0 }, { axis: "x", t: 1, d: 0 }]]) {
      expect(checkedObject({ ...elbow, legs })).toBeNull();
    }
  });

  it("read lines and arrows of format 4 and older as connectors, an arrow with an open arrow at its end", () => {
    const old = { malzeit: 4, objects: [{ id: "l", type: "line", x1: 0, y1: 0, x2: 50, y2: 0, color: "#e03131", width: 6 }, { ...arrow, type: "arrow", endHead: undefined }, rect, note] };
    const board = parseBoard(JSON.stringify(old));
    expect(board).toEqual({ objects: [{ id: "l", type: "connector", x1: 0, y1: 0, x2: 50, y2: 0, color: "#e03131", width: 6 }, arrow, rect, note], pictures: [] });
  });

  it("read an old arrow from a room whose end head was set to none as a connector without heads", () => {
    const raw = { id: "a", type: "arrow", x1: 0, y1: 0, x2: 10, y2: 0, ...c, endHead: "none" };
    expect(checkedObject(raw)).toEqual({ id: "a", type: "connector", x1: 0, y1: 0, x2: 10, y2: 0, ...c });
    expect(checkedObject({ ...raw, endHead: "bar" })).toMatchObject({ endHead: "bar" });
  });
});

describe("connector texts in files (board-files spec, 'Connector texts in a file')", () => {
  const plain = { id: "k", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, ...c };

  it("round-trip the texts with their place, size and Markdown", () => {
    const full = { ...plain, text: "reads", startText: "1", endText: "n", textAt: 0.7, textSize: 36, markdown: true } as ConnectorObject;
    expect(parseBoard(serializeBoard([full]))).toEqual({ objects: [full], pictures: [] });
  });

  it("leave out empty texts and defaults", () => {
    expect(checkedObject({ ...plain, text: "", startText: "", endText: "", textAt: 0.5, textSize: 16, markdown: false })).toEqual(plain);
  });

  it("refuse texts that are none, and a place off the line", () => {
    for (const bad of [{ text: 1 }, { startText: {} }, { endText: [] }, { textAt: 1.5 }, { textAt: -0.1 }, { textAt: "0.5" }, { textSize: 0 }, { markdown: "yes" }]) {
      expect(checkedObject({ ...plain, ...bad }), JSON.stringify(bad)).toBeNull();
    }
  });

  it("read a connector of format 14 without texts and with Markdown off", () => {
    expect(parseBoard(JSON.stringify({ malzeit: 14, objects: [plain] }))).toEqual({ objects: [plain], pictures: [] });
  });
});

describe("the lines of a file (board-files spec, 'A line for each object'; ADR-6J683VJX)", () => {
  const grid: BoardEntry = { id: "grid", type: "grid", on: true, step: 20 };
  const palette: BoardEntry = { id: "palette", type: "palette", "#123456": { name: "Ours", place: 1 } };
  /** The lines of `after` that `before` does not have, and the other way round. */
  const changed = (before: string, after: string) => {
    const [a, b] = [before.split("\n"), after.split("\n")];
    return { gone: a.filter((l) => !b.includes(l)), come: b.filter((l) => !a.includes(l)) };
  };

  it("are the version, each entry, each object and each picture, and end with a line break", () => {
    const data = (p: Picture) => toBase64(p.bytes);
    expect(serializeBoard([grid, palette, rect, shot, photo], pictureOf)).toBe(
      [
        "{",
        `"malzeit":${FORMAT_VERSION}`,
        ',"objects":[',
        '{"id":"grid","type":"grid","on":true,"step":20}',
        ',{"id":"palette","type":"palette","#123456":{"name":"Ours","place":1}}',
        ',{"id":"r","type":"shape","color":"#1e1e1e","h":50,"shape":"rect","w":100,"width":3,"x":0,"y":0}',
        `,{"id":"i","type":"image","h":450,"name":"Login page","picture":"${png.name}","w":800,"x":0,"y":500}`,
        `,{"id":"p","type":"image","description":"The whiteboard","h":480,"picture":"${jpeg.name}","w":640,"x":0,"y":1000}`,
        "]",
        ',"images":{',
        `"${png.name}":{"type":"image/png","data":"${data(png)}"}`,
        `,"${jpeg.name}":{"type":"image/jpeg","data":"${data(jpeg)}"}`,
        "}",
        "}",
        "",
      ].join("\n"),
    );
    expect(serializeBoard([])).toBe(`{\n"malzeit":${FORMAT_VERSION}\n,"objects":[\n]\n}\n`);
  });

  it("have one line for whatever else stands at the top", () => {
    const text = fileText({ malzeit: FORMAT_VERSION, tags: ["b", "a"], objects: [] });
    expect(text).toBe(`{\n"malzeit":${FORMAT_VERSION}\n,"tags":["b","a"]\n,"objects":[\n]\n}\n`);
  });

  it("keep a line break in a text inside its line", () => {
    expect(serializeBoard([text]).split("\n")).toHaveLength(7);
  });

  it("change by one line when an object changes or is added on top", () => {
    const before = serializeBoard([stroke, rect, note]);
    const moved = changed(before, serializeBoard([stroke, { ...rect, x: 40 } as BoardObject, note]));
    expect([moved.gone.length, moved.come.length]).toEqual([1, 1]);
    const added = changed(before, serializeBoard([stroke, rect, note, line]));
    expect([added.gone.length, added.come.length]).toEqual([0, 1]);
  });

  it("have the properties in the same order after some were removed and set again", () => {
    const faded = { ...rect, angle: 30, fill: "#ffffff", groups: ["g", "a"], groupOpacity: { g: 0.5, a: 0.2 } } as BoardObject;
    const objects: BoardEntry[] = [faded, arrow];
    const before = serializeBoard([...objects, note]);
    const { inverse } = applyPatches(objects, [
      { set: "r", props: { angle: null, fill: null, groupOpacity: null } },
      { set: "a", props: { start: null } },
    ]);
    applyPatches(objects, inverse);
    applyPatches(objects, [
      { set: "r", props: { groupOpacity: { a: 0.2, g: 0.5 } } },
      { set: "a", props: { start: { fy: 0.5, fx: 1, id: "r" } } },
    ]);
    expect(Object.keys(objects[0]!)).not.toEqual(Object.keys(faded));
    expect(serializeBoard([...objects, note])).toBe(before);
    // The order of a list is part of what it says.
    expect(before).toContain('"groups":["g","a"]');
  });

  it("leave out what changes that met in a room left behind, as opening does", () => {
    const loose = { ...arrow, frame: "gone" } as BoardObject;
    const left = { ...rect, groups: ["g"], groupOpacity: { g: 0.5, gone: 0.2 } } as BoardObject;
    const alone = { ...ellipse, groupOpacity: { gone: 0.2 } } as BoardObject;
    const text = serializeBoard([left, alone, loose]);
    expect(text).not.toContain("gone");
    expect(text).not.toContain('"end":');
    const opened = parseBoard(text);
    if ("error" in opened) throw new Error(opened.error);
    expect(serializeBoard(opened.objects)).toBe(text);
  });
});
