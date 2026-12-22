import { describe, expect, it } from "vitest";
import { barPlace, DOTS_GAP, GAP, keepInside, linkLine, MARGIN, popoverPlace, tipPlace } from "../src/ui/placement";

const area = { w: 960, h: 800 };
const bands = { top: 60, bottom: 60 };
const bar = { w: 200, h: 36 };
const pop = { w: 260, h: 300 };

describe("barPlace (quick-bar spec, 'The quick bar at the selection')", () => {
  it("centres the bar above the selection", () => {
    expect(barPlace({ x: 400, y: 300, w: 100, h: 80 }, bar, area, bands)).toEqual({ x: 350, y: 300 - GAP - 36, below: false });
  });

  it("puts it below when there is no room above", () => {
    const at = barPlace({ x: 400, y: 70, w: 100, h: 80 }, bar, area, bands);
    expect(at).toEqual({ x: 350, y: 70 + 80 + GAP, below: true });
  });

  it("leaves room for the dots around a shape, above and below", () => {
    expect(barPlace({ x: 400, y: 300, w: 100, h: 80 }, bar, area, bands, DOTS_GAP).y).toBe(300 - DOTS_GAP - 36);
    expect(barPlace({ x: 400, y: 70, w: 100, h: 80 }, bar, area, bands, DOTS_GAP).y).toBe(150 + DOTS_GAP);
  });

  it("keeps it inside the board at the sides and at the bottom", () => {
    expect(barPlace({ x: 0, y: 300, w: 40, h: 40 }, bar, area, bands).x).toBe(MARGIN);
    expect(barPlace({ x: 940, y: 300, w: 40, h: 40 }, bar, area, bands).x).toBe(960 - 200 - MARGIN);
    // A selection taller than the board: the bar stays within the bands.
    const at = barPlace({ x: 400, y: 20, w: 100, h: 900 }, bar, area, bands);
    expect(at.y).toBe(800 - 60 - 36);
  });
});

describe("popoverPlace (quick-bar spec, 'The Details popover')", () => {
  it("opens to the right of the selection", () => {
    expect(popoverPlace({ x: 300, y: 200, w: 100, h: 100 }, pop, area, bands, 300)).toEqual({ x: 300 + 100 + GAP, y: 200 });
  });

  it("opens to the left when there is no room on the right", () => {
    expect(popoverPlace({ x: 700, y: 200, w: 100, h: 100 }, pop, area, bands, 300)).toEqual({ x: 700 - GAP - 260, y: 200 });
  });

  it("opens below when there is room on neither side", () => {
    const at = popoverPlace({ x: 200, y: 100, w: 560, h: 200 }, pop, area, bands, 300);
    expect(at).toEqual({ x: 200 + 280 - 130, y: 300 + GAP });
  });

  it("never covers the selection when it opens beside it", () => {
    const box = { x: 300, y: 200, w: 100, h: 100 };
    const at = popoverPlace(box, pop, area, bands, 300);
    expect(at.x >= box.x + box.w || at.x + pop.w <= box.x).toBe(true);
  });

  it("keeps its top inside the board", () => {
    expect(popoverPlace({ x: 300, y: 650, w: 100, h: 100 }, pop, area, bands, 750).y).toBe(800 - 300 - MARGIN);
    expect(popoverPlace({ x: 300, y: 10, w: 100, h: 100 }, pop, area, bands, 110).y).toBe(60);
  });
});

describe("keepInside and linkLine", () => {
  it("moves a box back inside the area", () => {
    expect(keepInside({ x: -50, y: 900 }, bar, area)).toEqual({ x: MARGIN, y: 800 - 36 - MARGIN });
  });

  it("draws a line between two boxes apart, and none between boxes that touch", () => {
    expect(linkLine({ x: 0, y: 0, w: 100, h: 40 }, { x: 300, y: 0, w: 100, h: 40 })).toEqual([
      { x: 100, y: 20 },
      { x: 300, y: 20 },
    ]);
    expect(linkLine({ x: 0, y: 0, w: 100, h: 40 }, { x: 105, y: 0, w: 100, h: 40 })).toBeNull();
  });
});

describe("tipPlace (page-layout spec, 'Where a tooltip goes')", () => {
  const tip = { w: 100, h: 24 };

  it("centres the tooltip above the control, with the arrow in its middle", () => {
    expect(tipPlace({ x: 400, y: 300, w: 28, h: 28 }, tip, area)).toEqual({ x: 364, y: 268, below: false, arrow: 50 });
  });

  it("goes below a control at the top", () => {
    expect(tipPlace({ x: 400, y: 14, w: 28, h: 28 }, tip, area)).toMatchObject({ y: 50, below: true });
  });

  it("stays inside at the sides, with the arrow still at the control", () => {
    expect(tipPlace({ x: 6, y: 300, w: 28, h: 28 }, tip, area)).toMatchObject({ x: 4, arrow: 16 });
    expect(tipPlace({ x: 926, y: 300, w: 28, h: 28 }, tip, area)).toMatchObject({ x: 856, arrow: 84 });
  });
});
