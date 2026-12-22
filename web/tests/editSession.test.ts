import { describe, expect, it } from "vitest";
import { EditSession } from "../src/engine/editSession";
import type { BoardObject, ImageObject } from "../src/engine/types";
import { box, measure } from "./fakeToolContext";

const image: ImageObject = { id: "i", type: "image", x: 0, y: 0, w: 100, h: 100, picture: "p" };
const arrow: BoardObject = { id: "l", type: "connector", x1: 300, y1: 50, x2: 100, y2: 50, color: "#000", width: 2, end: { id: "i", fx: 1, fy: 0.5 } };

describe("EditSession", () => {
  it("gives the whole edit as one change from the first state to the last", () => {
    const objects = [image, box("a", 0, 0)];
    const edit = new EditSession(objects, measure);
    edit.begin("i");
    edit.change({ ...edit.object("image")!, name: "L" });
    edit.change({ ...edit.object("image")!, name: "Lo" });
    expect(objects[0]).toMatchObject({ name: "Lo" });
    expect(edit.end()).toEqual({ kind: "update", items: [{ before: image, after: { ...image, name: "Lo" } }] });
    expect(edit.id).toBeNull();
    expect(edit.end()).toBeNull();
  });

  it("takes the ends stuck to the object along, in the same change", () => {
    const objects: BoardObject[] = [image, arrow];
    const edit = new EditSession(objects, measure);
    edit.begin("i");
    edit.change({ ...image, w: 200 });
    expect(objects[1]).toMatchObject({ x2: 200, y2: 50 });
    const op = edit.end();
    expect(op?.kind === "update" && op.items.map((c) => c.before)).toEqual([image, arrow]);
  });

  it("puts everything back, the stuck ends too, and then ends with nothing", () => {
    const objects: BoardObject[] = [image, arrow];
    const edit = new EditSession(objects, measure);
    edit.begin("i");
    edit.change({ ...image, w: 200 });
    edit.change({ ...image, w: 300 });
    edit.revert();
    expect(objects).toEqual([image, arrow]);
    expect(edit.id).toBe("i");
    expect(edit.end()).toBeNull();
  });

  it("changes nothing without an edit, for another object, or once the object is gone", () => {
    const objects: BoardObject[] = [image, box("a", 0, 0)];
    const edit = new EditSession(objects, measure);
    expect(edit.change({ ...image, name: "x" })).toBe(false);
    edit.begin("i");
    expect(edit.change(box("a", 5, 5))).toBe(false);
    expect(edit.object("mermaid")).toBeNull();
    objects.shift();
    expect(edit.object("image")).toBeNull();
    expect(edit.change({ ...image, name: "x" })).toBe(false);
    expect(edit.end()).toBeNull();
  });
});
