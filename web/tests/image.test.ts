import { describe, expect, it } from "vitest";
import { croppedTo, image, pictureBox, windowed } from "../src/engine/objects/image";
import type { ImageObject } from "../src/engine/types";

const picture = `sha256-${"a".repeat(64)}`;
const box: ImageObject = { id: "i", type: "image", x: 100, y: 50, w: 200, h: 100, picture };

describe("pictureBox", () => {
  it("covers the box in Fill, centred, with the picture's proportions", () => {
    expect(pictureBox(box, 400, 400)).toEqual({ x: 100, y: 0, w: 200, h: 200 });
  });

  it("lies inside the box in Fit", () => {
    expect(pictureBox({ ...box, fit: "fit" }, 400, 400)).toEqual({ x: 150, y: 50, w: 100, h: 100 });
  });

  it("is where it was put in Crop, whatever its size", () => {
    expect(pictureBox({ ...box, fit: "crop", crop: { x: -10, y: -20, w: 300, h: 150 } }, 400, 400)).toEqual({ x: 90, y: 30, w: 300, h: 150 });
  });

  it("is the box while the picture's size is not known", () => {
    expect(pictureBox(box, 0, 0)).toEqual({ x: 100, y: 50, w: 200, h: 100 });
  });
});

describe("croppedTo and windowed", () => {
  it("keep the picture where it is on the board", () => {
    const cropped = croppedTo(box, { x: 90, y: 30, w: 300, h: 150 });
    expect(cropped).toMatchObject({ fit: "crop", crop: { x: -10, y: -20, w: 300, h: 150 } });
    const moved = windowed(cropped, { x: 150, y: 60, w: 50, h: 40 });
    expect(moved).toMatchObject({ x: 150, y: 60, w: 50, h: 40 });
    expect(pictureBox(moved, 400, 400)).toEqual({ x: 90, y: 30, w: 300, h: 150 });
  });

  it("only resize an image that is not cropped", () => {
    expect(windowed(box, { x: 0, y: 0, w: 10, h: 10 })).toEqual({ ...box, x: 0, y: 0, w: 10, h: 10 });
  });
});

describe("an image's check", () => {
  const check = (raw: Record<string, unknown>) => image.check({ ...box, ...raw });

  it("takes Fit and Crop, and leaves Fill out of the file", () => {
    expect(check({ fit: "fit" })).toMatchObject({ fit: "fit" });
    expect(check({ fit: "crop", crop: { x: 0, y: 0, w: 1, h: 1 } })).toMatchObject({ fit: "crop", crop: { x: 0, y: 0, w: 1, h: 1 } });
    expect(check({ fit: "fill" })).toBeNull();
    expect(check({})).not.toHaveProperty("fit");
  });

  it("refuses Crop without a picture box of some size", () => {
    expect(check({ fit: "crop" })).toBeNull();
    expect(check({ fit: "crop", crop: { x: 0, y: 0, w: 0, h: 1 } })).toBeNull();
  });

  it("drops a crop that Fit or Fill does not use", () => {
    expect(check({ fit: "fit", crop: { x: 0, y: 0, w: 1, h: 1 } })).not.toHaveProperty("crop");
  });
});

describe("an image's transform", () => {
  it("scales the box freely and the cropped picture with its proportions", () => {
    const cropped: ImageObject = { ...box, fit: "crop", crop: { x: 0, y: 0, w: 200, h: 100 } };
    const out = image.transform(cropped, { sx: 2, sy: 0.5, tx: -100, ty: 25 });
    expect(out).toMatchObject({ x: 100, y: 50, w: 400, h: 50 });
    expect(out.crop).toEqual({ x: 100, y: -25, w: 200, h: 100 });
  });
});
