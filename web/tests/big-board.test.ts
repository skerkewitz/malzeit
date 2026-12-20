// The board malzeit is built for, nine 4K screens full of handwriting (ADR-6HPH4XF4), fits the
// browser's storage and a room (board-files spec, "Strokes take little room"; board-storage
// spec, "A large board is kept"; rooms spec, "A large board can be shared").
// e2e/benchmark.spec.ts opens it in the browser.
import { describe, expect, it } from "vitest";
import { FORMAT_VERSION, parseBoard, serializeBoard, storedForm, storedObject } from "../src/engine/format";
import { board } from "../e2e/boards";

/** The server's limit on a request, MAX_REQUEST in server/malzeit_server/rooms.py. */
const MAX_REQUEST = 4 * 1024 * 1024;
/** What Chromium's localStorage held in the measurement of ADR-6HPH4XF4, in characters. */
const KEPT = 5_000_000;

describe("nine 4K screens full of handwriting", () => {
  const objects = board(9, "dense");
  const points = objects.reduce((sum, o) => sum + (o.type === "stroke" ? o.points.length / 2 : 0), 0);

  it("is the board of the record: about 4,000 objects and 700,000 pen points", () => {
    expect(objects.length).toBe(4050);
    expect(points).toBeGreaterThan(650_000);
  });

  it("is a file smaller than 4 MB that opens with every stroke", () => {
    const text = serializeBoard(objects);
    expect(text.length).toBeLessThan(4_000_000);
    const opened = parseBoard(text);
    if ("error" in opened) throw new Error(opened.error);
    expect(opened.objects.length).toBe(objects.length);
  });

  it("is kept by the browser, with room left for the copies of rooms", () => {
    const kept = JSON.stringify({ ...storedForm(objects), name: "big", unsaved: true, view: { x: 0, y: 0, zoom: 1 } });
    // About 2.5 million characters in the benchmark of #33, half of what the browser keeps.
    expect(kept.length).toBeLessThan(0.6 * KEPT);
  });

  it("can be shared as a room: the request to make it is within the server's limit", () => {
    const body = JSON.stringify({ objects: objects.map(storedObject), version: FORMAT_VERSION });
    expect(new TextEncoder().encode(body).length).toBeLessThan(MAX_REQUEST);
  });
});
