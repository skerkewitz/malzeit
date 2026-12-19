import { describe, expect, it } from "vitest";
import { FIRST_VERSION, FORMAT_VERSION, MAX_SOURCE, parseBoard, serializeBoard } from "../src/engine/format";
import { pictureFrom, toBase64, type Picture } from "../src/engine/picture";
import type { BoardObject, ImageObject, LineObject } from "../src/engine/types";
import { jpegHeader, pngHeader } from "./pictureBytes";

const c = { color: "#1e1e1e", width: 3 };
const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 10, 10], ...c };
const line: BoardObject = { id: "l", type: "line", x1: 0, y1: 0, x2: 50, y2: 0, color: "#e03131", width: 6 };
const rect: BoardObject = { id: "r", type: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
const ellipse: BoardObject = { id: "e", type: "ellipse", x: 200, y: 0, w: 100, h: 50, ...c };
const text: BoardObject = { id: "t", type: "text", x: 0, y: 100, text: "hello\nworld", size: 24, color: "#1971c2" };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 200, w: 200, h: 200, text: "API", color: "#fcc2d7" };
const arrow: LineObject = { id: "a", type: "arrow", x1: 100, y1: 25, x2: 100, y2: 300, ...c, start: { id: "r", fx: 1, fy: 0.5 }, end: { id: "n", fx: 0.5, fy: 0.5 } };
const diagram: BoardObject = { id: "m", type: "mermaid", x: 300, y: 0, w: 240, h: 120, source: "flowchart LR\n  A --> B" };
const png = pictureFrom(pngHeader(800, 450, 100))!;
const jpeg = pictureFrom(jpegHeader(640, 480))!;
const shot: ImageObject = { id: "i", type: "image", x: 0, y: 500, w: 800, h: 450, picture: png.name, name: "Login page" };
const copy: ImageObject = { id: "i2", type: "image", x: 900, y: 500, w: 400, h: 225, picture: png.name };
const photo: ImageObject = { id: "p", type: "image", x: 0, y: 1000, w: 640, h: 480, picture: jpeg.name, description: "The whiteboard" };
const pictures = new Map<string, Picture>([png, jpeg].map((p) => [p.name, p]));
const pictureOf = (name: string) => pictures.get(name);

/** A version 2 text with `objects` and the given `images` table. */
function withImages(objects: unknown[], images: unknown): string {
  return JSON.stringify({ malzeit: FORMAT_VERSION, objects, images });
}

describe("serializeBoard and parseBoard", () => {
  it("round-trip every object type in order, bindings included", () => {
    const all = [stroke, line, rect, ellipse, text, note, arrow, diagram];
    const text_ = serializeBoard(all);
    expect(parseBoard(text_)).toEqual({ objects: all, pictures: [] });
  });

  it("write a board without images as version 1, which malzeit 0.1.0 reads", () => {
    const data = JSON.parse(serializeBoard([rect, note, arrow], pictureOf));
    expect(data).toEqual({ malzeit: FIRST_VERSION, objects: [rect, note, arrow] });
  });

  it("write a board with images as version 2, with each picture once", () => {
    const data = JSON.parse(serializeBoard([shot, rect, copy, photo], pictureOf));
    expect(data.malzeit).toBe(2);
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
    expect(FORMAT_VERSION).toBe(2);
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
    const a = result.objects[1] as LineObject;
    expect(a.start).toEqual({ id: "r", fx: 1, fy: 0.5 });
    expect(a.end).toBeUndefined();
  });
});
