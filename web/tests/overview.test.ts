import { describe, expect, it } from "vitest";
import { cutTo, labelIn, scaleFor, shownArea, viewOn } from "../src/engine/overview";
import { barPlace, hintSpace, mapPlace, MAP_SIZE, MARGIN, popoverPlace } from "../src/ui/placement";

const map = { w: 220, h: 150 };
const window = { w: 1000, h: 800 };

describe("What the overview map shows (overview-map spec)", () => {
  it("shows all of a large board, and at least a window around a small one", () => {
    expect(shownArea({ x: -500, y: 0, w: 9000, h: 4000 }, window)).toEqual({ x: -500, y: 0, w: 9000, h: 4000 });
    expect(shownArea({ x: 100, y: 100, w: 200, h: 200 }, window)).toEqual({ x: -300, y: -200, w: 1000, h: 800 });
    expect(shownArea({ x: 0, y: 0, w: 3000, h: 200 }, window)).toEqual({ x: 0, y: -300, w: 3000, h: 800 });
    expect(shownArea(null, window)).toEqual({ x: 0, y: 0, w: 1000, h: 800 });
  });

  it("puts the area into the middle of the map, all of it", () => {
    const area = { x: -500, y: 200, w: 9000, h: 4000 };
    const scale = scaleFor(area, map);
    const at = viewOn(scale, { x: area.x, y: area.y, zoom: 1 }, area);
    expect(at.x).toBeCloseTo(6);
    expect(at.x + at.w).toBeCloseTo(214);
    expect(at.y + at.h / 2).toBeCloseTo(75);
  });

  it("cuts the rectangle off at the edge, and keeps it large enough to be seen", () => {
    expect(cutTo({ x: 10, y: 20, w: 50, h: 40 }, map)).toEqual({ x: 10, y: 20, w: 50, h: 40 });
    expect(cutTo({ x: -30, y: 100, w: 50, h: 90 }, map)).toEqual({ x: 0, y: 100, w: 20, h: 50 });
    expect(cutTo({ x: -900, y: -900, w: 5000, h: 5000 }, map)).toEqual({ x: 0, y: 0, ...map });
    expect(cutTo({ x: 700, y: 20, w: 50, h: 40 }, map)).toEqual({ x: 212, y: 20, w: 8, h: 40 });
    expect(cutTo({ x: 10, y: -300, w: 50, h: 1 }, map)).toEqual({ x: 10, y: 0, w: 50, h: 8 });
  });

  it("cuts a long name, and leaves it out where only a few letters fit", () => {
    const measure = (text: string) => text.length * 5;
    expect(labelIn("Payment", 40, measure)).toBe("Payment");
    expect(labelIn("Refunds of last year", 45, measure)).toBe("Refunds…");
    expect(labelIn("Refunds of last year", 24, measure)).toBeNull();
  });
});

describe("Where the overview map is (page-layout spec)", () => {
  const area = { w: 960, h: 800 };
  const bands = { top: 60, bottom: 56 };
  const at = mapPlace(area, 420, 60)!;

  it("is beside the controls at the bottom left, else above them, else nowhere", () => {
    expect(at).toEqual({ x: 960 - 12 - MAP_SIZE.w, y: 800 - 12 - MAP_SIZE.h, ...MAP_SIZE });
    const above = mapPlace({ w: 560, h: 800 }, 420, 60)!;
    expect(above.x).toBe(560 - 12 - MAP_SIZE.w);
    expect(above.y + above.h).toBeLessThan(800 - 46);
    expect(mapPlace({ w: 960, h: 200 }, 420, 60)).toBeNull();
    expect(mapPlace({ w: 240, h: 800 }, 240, 60)).toBeNull();
  });

  it("has the quick bar to the left of it, else above it", () => {
    const bar = { w: 300, h: 36 };
    const low = { x: 800, y: 700, w: 60, h: 40 };
    expect(barPlace(low, bar, area, bands, undefined, at)).toEqual({ x: at.x - MARGIN - 300, y: 652, below: false });
    expect(barPlace(low, { w: 750, h: 36 }, area, bands, undefined, at).y).toBe(at.y - MARGIN - 36);
    const high = { x: 800, y: 300, w: 60, h: 40 };
    expect(barPlace(high, bar, area, bands, undefined, at)).toEqual(barPlace(high, bar, area, bands));
  });

  it("has a popover above it, which leaves the selection alone", () => {
    const place = popoverPlace({ x: 500, y: 600, w: 100, h: 60 }, { w: 260, h: 150 }, area, bands, 660, at);
    expect(place).toEqual({ x: 612, y: at.y - MARGIN - 150 });
  });

  it("has the hint bar beside it, or above it when the two would touch", () => {
    expect(hintSpace(400, area, at)).toBe(60);
    expect(hintSpace(600, area, at)).toBe(800 - at.y + MARGIN);
    expect(hintSpace(600, area, null)).toBe(60);
  });
});
