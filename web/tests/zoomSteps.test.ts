import { describe, expect, it } from "vitest";
import { nextZoom } from "../src/ui/zoomSteps";

describe("nextZoom (canvas-navigation spec, 'Show and reset the zoom')", () => {
  it("steps from 100% to 150% and 200%, and back", () => {
    expect(nextZoom(1, 1)).toBe(1.5);
    expect(nextZoom(1.5, 1)).toBe(2);
    expect(nextZoom(2, -1)).toBe(1.5);
  });

  it("goes to the next step from between two steps", () => {
    expect(nextZoom(1.3, -1)).toBe(1);
    expect(nextZoom(1.3, 1)).toBe(1.5);
  });

  it("stays at the limits", () => {
    expect(nextZoom(8, 1)).toBe(8);
    expect(nextZoom(0.1, -1)).toBe(0.1);
  });

  it("treats a zoom a rounding error off a step as that step", () => {
    expect(nextZoom(1.0000001, 1)).toBe(1.5);
    expect(nextZoom(0.9999999, -1)).toBe(0.75);
  });
});
