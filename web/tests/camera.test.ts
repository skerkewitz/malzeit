import { describe, expect, it } from "vitest";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  panBy,
  toCanvas,
  toScreen,
  viewUnderFingers,
  wheelPixels,
  wheelZoomFactor,
  zoomAt,
  zoomTo,
} from "../src/engine/camera";
import type { View } from "../src/engine/types";

const view: View = { x: 120, y: -40, zoom: 1.5 };

describe("camera", () => {
  it("converts between canvas and screen and back", () => {
    const [sx, sy] = toScreen(view, 300, 200);
    const [x, y] = toCanvas(view, sx, sy);
    expect(x).toBeCloseTo(300);
    expect(y).toBeCloseTo(200);
  });

  it("keeps the canvas point under the pointer when zooming", () => {
    const pointer: [number, number] = [412, 233];
    const before = toCanvas(view, ...pointer);
    for (const factor of [1.3, 0.7, 4, 0.05]) {
      const after = toCanvas(zoomAt(view, ...pointer, factor), ...pointer);
      expect(after[0]).toBeCloseTo(before[0]);
      expect(after[1]).toBeCloseTo(before[1]);
    }
  });

  it("stays between 10% and 800%", () => {
    expect(zoomAt(view, 0, 0, 1000).zoom).toBe(MAX_ZOOM);
    expect(zoomAt(view, 0, 0, 0.0001).zoom).toBe(MIN_ZOOM);
    expect(MIN_ZOOM).toBe(0.1);
    expect(MAX_ZOOM).toBe(8);
  });

  it("sets the zoom back to 100% around a point", () => {
    const reset = zoomTo({ x: 0, y: 0, zoom: 2.5 }, 500, 300, 1);
    expect(reset.zoom).toBe(1);
    expect(toCanvas(reset, 500, 300)).toEqual([200, 120]);
  });

  it("pans so the canvas follows the pointer", () => {
    const moved = panBy(view, 30, -15);
    const [sx, sy] = toScreen(moved, 300, 200);
    const [sx0, sy0] = toScreen(view, 300, 200);
    expect(sx - sx0).toBeCloseTo(30);
    expect(sy - sy0).toBeCloseTo(-15);
  });

  it("turns line and page wheel deltas into pixels", () => {
    expect(wheelPixels(3, 1, 800)).toBe(48);
    expect(wheelPixels(0.1, 2, 800)).toBe(80);
    expect(wheelPixels(-100, 0, 800)).toBe(-100);
    expect(wheelPixels(5000, 0, 800)).toBe(200);
  });

  it("zooms in when the wheel turns away from the user", () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100)).toBeLessThan(1);
    expect(wheelZoomFactor(-100) * wheelZoomFactor(100)).toBeCloseTo(1);
  });
});

describe("the view under fingers", () => {
  it("follows one finger", () => {
    expect(viewUnderFingers(view, [[100, 100]], [[130, 70]])).toEqual(panBy(view, 30, -30));
  });

  it("keeps the places under two fingers that move apart and along", () => {
    const next = viewUnderFingers(view, [[100, 200], [200, 200]], [[80, 260], [280, 260]]);
    expect(next.zoom).toBeCloseTo(3);
    for (const [before, now] of [[[100, 200], [80, 260]], [[200, 200], [280, 260]]]) {
      const [x, y] = toScreen(next, ...toCanvas(view, before[0], before[1]));
      expect(x).toBeCloseTo(now[0]);
      expect(y).toBeCloseTo(now[1]);
    }
  });

  it("stays within the limits of the zoom, around the middle of the fingers", () => {
    const wide = viewUnderFingers(view, [[100, 200], [110, 200]], [[0, 200], [1000, 200]]);
    expect(wide.zoom).toBe(MAX_ZOOM);
    expect(toCanvas(wide, 500, 200)[0]).toBeCloseTo(toCanvas(view, 105, 200)[0]);
    expect(viewUnderFingers(view, [[0, 0], [1000, 0]], [[500, 0], [501, 0]]).zoom).toBe(MIN_ZOOM);
  });

  it("only moves the view when both fingers were at one place", () => {
    expect(viewUnderFingers(view, [[50, 50], [50, 50]], [[40, 50], [80, 50]])).toEqual(panBy(view, 10, 0));
  });
});
