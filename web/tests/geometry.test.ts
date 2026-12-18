import { describe, expect, it } from "vitest";
import { arrowHead, arrowHeadLength, constrainBox, constrainLine, normaliseBox } from "../src/engine/geometry";

describe("constrainLine", () => {
  it("snaps a nearly horizontal drag to horizontal", () => {
    const [dx, dy] = constrainLine(200, 15);
    expect(dy).toBe(0);
    expect(dx).toBeCloseTo(Math.hypot(200, 15));
  });

  it("snaps to the diagonal, keeping the length", () => {
    const [dx, dy] = constrainLine(100, -90);
    expect(dx).toBeCloseTo(-dy);
    expect(Math.hypot(dx, dy)).toBeCloseTo(Math.hypot(100, -90));
  });

  it("snaps to vertical", () => {
    expect(constrainLine(-10, -120)[0]).toBe(0);
  });

  it("leaves an empty drag empty", () => {
    expect(constrainLine(0, 0)).toEqual([0, 0]);
  });
});

describe("constrainBox", () => {
  it("makes a square from the larger side", () => {
    expect(constrainBox(120, 40)).toEqual([120, 120]);
  });

  it("keeps the direction of the drag", () => {
    expect(constrainBox(-30, 80)).toEqual([-80, 80]);
    expect(constrainBox(-50, -20)).toEqual([-50, -50]);
  });
});

describe("normaliseBox", () => {
  it("puts the corner at the top left and the size positive", () => {
    expect(normaliseBox(100, 50, -40, -20)).toEqual({ x: 60, y: 30, w: 40, h: 20 });
  });
});

describe("arrowHead", () => {
  it("has two lines at 30 degrees to the shaft with length 8 + 3 * width", () => {
    for (const width of [1.5, 3, 6]) {
      const [a, b] = arrowHead(0, 0, 100, 0, width);
      const length = arrowHeadLength(width);
      expect(length).toBe(8 + 3 * width);
      for (const [x, y] of [a, b]) {
        expect(Math.hypot(x - 100, y)).toBeCloseTo(length);
        // Pointing back along the shaft, 30 degrees to each side.
        expect(Math.abs(Math.atan2(y, 100 - x))).toBeCloseTo(Math.PI / 6);
      }
      expect(Math.sign(a[1])).toBe(-Math.sign(b[1]));
    }
  });
});
