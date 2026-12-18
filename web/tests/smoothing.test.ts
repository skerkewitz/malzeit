import { describe, expect, it } from "vitest";
import { curveSegments, isDot, type Segment } from "../src/engine/curve";
import { DEFAULT_PEN, StrokeBuilder, type PenSettings } from "../src/engine/smoothing";

const settings: PenSettings = { smoothing: 0.5, minDistance: 2, width: 3 };

function direction(ax: number, ay: number, bx: number, by: number): [number, number] {
  const length = Math.hypot(bx - ax, by - ay);
  return [(bx - ax) / length, (by - ay) / length];
}

describe("curve", () => {
  const points = [0, 0, 10, 5, 20, -3, 31, 8, 40, 0];
  const segments = curveSegments(points);

  it("starts at the first point and ends at the last", () => {
    expect(segments[0]).toEqual({ kind: "move", x: 0, y: 0 });
    expect(segments.at(-1)).toEqual({ kind: "line", x: 40, y: 0 });
  });

  it("joins segments at midpoints with the same tangent direction", () => {
    // For each pair of neighbouring segments, the end tangent of one equals the start
    // tangent of the next: no corners.
    let prevEnd: [number, number] = [0, 0];
    let prevEndTangent: [number, number] | null = null;
    for (const s of segments as Segment[]) {
      if (s.kind === "move") {
        prevEnd = [s.x, s.y];
        continue;
      }
      const control: [number, number] = s.kind === "quad" ? [s.cx, s.cy] : prevEnd;
      const startTangent = s.kind === "quad" ? direction(...prevEnd, ...control) : direction(...prevEnd, s.x, s.y);
      const endTangent = s.kind === "quad" ? direction(...control, s.x, s.y) : startTangent;
      if (prevEndTangent) {
        expect(startTangent[0]).toBeCloseTo(prevEndTangent[0]);
        expect(startTangent[1]).toBeCloseTo(prevEndTangent[1]);
      }
      prevEnd = [s.x, s.y];
      prevEndTangent = endTangent;
    }
  });

  it("draws two points as a line and one point as a dot", () => {
    expect(curveSegments([0, 0, 5, 5]).map((s) => s.kind)).toEqual(["move", "line"]);
    expect(isDot([3, 4])).toBe(true);
    expect(isDot([3, 4, 3, 4])).toBe(true);
    expect(isDot([3, 4, 3, 5])).toBe(false);
  });
});

describe("pen defaults", () => {
  it("are the settings settled by drawing with a mouse", () => {
    expect(DEFAULT_PEN).toEqual({ smoothing: 0.5, minDistance: 1.5, width: 3 });
  });
});

describe("stroke builder", () => {
  it("drops points closer than the minimum distance", () => {
    const b = new StrokeBuilder(0, 0, { ...settings, smoothing: 0 }, 1);
    expect(b.add(1, 0)).toBe(false);
    expect(b.add(3, 0)).toBe(true);
    expect(b.points).toEqual([0, 0, 3, 0]);
  });

  it("measures the minimum distance in screen pixels", () => {
    // At 400% zoom, 2 screen pixels are 0.5 canvas units.
    const b = new StrokeBuilder(0, 0, { ...settings, smoothing: 0 }, 4);
    expect(b.add(0.6, 0)).toBe(true);
  });

  it("lets the pen tip lag behind the pointer", () => {
    const b = new StrokeBuilder(0, 0, { ...settings, smoothing: 0.5, minDistance: 0 }, 1);
    b.add(10, 0);
    expect(b.points.slice(-2)).toEqual([5, 0]);
  });

  it("smooths a jittery line", () => {
    const b = new StrokeBuilder(0, 0, { ...settings, smoothing: 0.6, minDistance: 0 }, 1);
    for (let i = 1; i <= 40; i++) b.add(i * 5, i % 2 ? 3 : -3);
    const ys = b.points.filter((_, i) => i % 2 === 1).slice(5);
    expect(Math.max(...ys.map(Math.abs))).toBeLessThan(3);
  });

  it("ends the stroke at the pointer's last position", () => {
    const b = new StrokeBuilder(0, 0, { ...settings, smoothing: 0.8 }, 1);
    b.add(50, 20);
    expect(b.finish().slice(-2)).toEqual([50, 20]);
    expect(b.preview().slice(-2)).toEqual([50, 20]);
  });

  it("gives a single point for a click without movement", () => {
    const b = new StrokeBuilder(7, 9, settings, 1);
    expect(b.finish()).toEqual([7, 9]);
  });
});
