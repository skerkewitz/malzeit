// The compact text of a stroke's points (ADR-6HRH9JCS).
import { describe, expect, it } from "vitest";
import { decodePoints, encodePoints, onTenth, pointsOnTenth } from "../src/engine/strokes";

describe("the compact text of a stroke's points", () => {
  it("writes the first point whole and the others as steps, small steps in one character each", () => {
    expect(encodePoints([0, 0, 0.1, -0.1, 0.1, -0.1])).toBe("AACBAA");
    // 10000 and 20000 tenths take three and four characters, the steps of 5 and 3 one each.
    expect(encodePoints([1000, 2000, 1000.5, 2000.3]).length).toBe(3 + 4 + 1 + 1);
  });

  it("gives back the points on the tenth", () => {
    const points = [1234.5678, -98.76, 1235.01, -97.04, 1300, -50, -40000.33, 72000.06];
    expect(decodePoints(encodePoints(points))).toEqual(pointsOnTenth(points));
  });

  it("gives back points already on the tenth exactly, for any of them", () => {
    let s = 3;
    const random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32 - 0.5) * 2e6;
    const points = pointsOnTenth(Array.from({ length: 2000 }, random));
    expect(decodePoints(encodePoints(points))).toEqual(points);
    expect(encodePoints(decodePoints(encodePoints(points))!)).toBe(encodePoints(points));
  });

  it("rounds to a tenth without -0", () => {
    expect(onTenth(12.34)).toBe(12.3);
    expect(onTenth(-0.04)).toBe(0);
    expect(Object.is(onTenth(-0.04), 0)).toBe(true);
    expect(onTenth(0.25)).toBe(0.3);
  });

  it("refuses text that is not points", () => {
    expect(decodePoints("A")).toBeNull(); // one number, no y
    expect(decodePoints("g")).toBeNull(); // cut off: more should follow
    expect(decodePoints("A=")).toBeNull(); // not one of the 64 characters
    expect(decodePoints("A" + "g".repeat(11) + "A")).toBeNull(); // a number too long
    expect(decodePoints("")).toEqual([]);
  });
});
