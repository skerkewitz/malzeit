import { describe, expect, it } from "vitest";
import { barPlace, dockPlace, DOTS_GAP, FIND_SIZE, findPlace, GAP, keepInside, linkLine, lostPlace, MARGIN, middleOf, NAME_LEAST, NOTICE_LOW, NOTICE_USUAL, noticePlace, popoverPlace, tipPlace, topPlace } from "../src/ui/placement";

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

  it("leaves room for the connect dots around a shape, above and below", () => {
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

describe("topPlace (page-layout spec, 'The controls at the top keep clear of each other')", () => {
  it("centres the toolbar while there is room", () => {
    expect(topPlace(1360, 526, 222, 0, false)).toMatchObject({ x: 417, second: false });
  });

  it("moves it aside just as far as needed, from the name and from the collapsed inspector", () => {
    expect(topPlace(860, 526, 222, 0, false)).toMatchObject({ x: 12 + 222 + 8, second: false });
    expect(topPlace(1000, 526, 155, 250, false)).toMatchObject({ x: 1000 - 12 - 250 - 8 - 526, second: false });
  });

  it("shortens the name when there is no room to move", () => {
    const at = topPlace(784, 526, 340, 0, false);
    expect(at).toEqual({ x: 784 - 12 - 526, name: 784 - 24 - 526 - 8, second: false });
  });

  it("takes a second line when the name would be shorter than its least width", () => {
    const least = 24 + 526 + 8 + NAME_LEAST;
    expect(topPlace(least, 526, 340, 0, false)).toMatchObject({ name: NAME_LEAST, second: false });
    expect(topPlace(least - 1, 526, 340, 0, false)).toMatchObject({ x: 93, second: true });
    // Narrower than the toolbar: its left end shows.
    expect(topPlace(400, 526, 340, 0, false).x).toBe(12);
  });

  it("ends the field at the toolbar while the name is written", () => {
    expect(topPlace(860, 526, 155, 0, true)).toEqual({ x: 175, name: 155, second: false });
    expect(topPlace(1360, 526, 155, 0, true).name).toBe(417 - 20);
  });
});

describe("noticePlace (page-layout spec, 'Where a notice shows')", () => {
  const size = { w: 400, h: 40 };
  const usual = { x: 380, y: 690, w: 200, h: 36 };

  it("takes the usual place when it is free", () => {
    expect(noticePlace(size, area, 60, [], null)).toBe(NOTICE_USUAL);
    expect(noticePlace(size, area, 60, [{ ...usual, x: 20 }], null)).toBe(NOTICE_USUAL);
  });

  it("goes below a bar that leaves the room for it", () => {
    expect(noticePlace(size, area, 60, [{ ...usual, y: 640 }], null)).toBe(NOTICE_LOW);
  });

  it("goes above what is there, and above the next one", () => {
    const above = noticePlace(size, area, 60, [usual], null);
    expect(area.h - above).toBe(690 - 8);
    expect(area.h - noticePlace(size, area, 60, [usual, { ...usual, y: 640 }], null)).toBe(640 - 8);
  });

  it("stays while its place is free, and takes the lowest free one otherwise", () => {
    expect(noticePlace(size, area, 60, [], 300)).toBe(300);
    expect(noticePlace(size, area, 60, [{ ...usual, y: 480 }], 300)).toBe(NOTICE_USUAL);
  });

  it("goes far enough up that the bar fits below, unless there is no room for that", () => {
    const space = noticePlace(size, area, 60, [usual], NOTICE_USUAL);
    expect(area.h - space).toBe(690 - 8 - 36 - 40 - 16);
    // The bar moves on up until it reaches the notice: the usual place is free by then.
    expect(noticePlace(size, area, 60, [{ ...usual, y: area.h - space }], space)).toBe(NOTICE_USUAL);
    expect(area.h - noticePlace(size, area, 600, [usual], NOTICE_USUAL)).toBe(690 - 8);
  });

  it("stays below the toolbar", () => {
    expect(noticePlace(size, { w: 960, h: 300 }, 60, [{ ...usual, y: 100, h: 150 }], null)).toBe(NOTICE_USUAL);
  });
});

describe("lostPlace (page-layout spec, 'What the message about a lost connection gives way to')", () => {
  const area = { w: 960, h: 800 };
  const size = { w: 400, h: 30 };
  const bar = { x: 300, y: 70, w: 300, h: 40 };

  it("is right below the controls at the top while that is free", () => {
    expect(lostPlace(size, area, 60, [], null)).toBe(60);
    expect(lostPlace(size, area, 60, [{ ...bar, x: 0, w: 200 }], null)).toBe(60);
    // Back there when what pushed it is gone, and with the row when that comes or goes.
    expect(lostPlace(size, area, 60, [], 200)).toBe(60);
    expect(lostPlace(size, area, 190, [], 60)).toBe(190);
  });

  it("goes below a quick bar that is there", () => {
    expect(lostPlace(size, area, 60, [bar], null)).toBe(110 + 8);
  });

  it("goes so far down that a bar on its way down fits above it, and stays until the bar passed or reaches it", () => {
    const y = lostPlace(size, area, 60, [bar], 60);
    expect(y).toBe(110 + 8 + 40 + 30 + 16);
    expect(lostPlace(size, area, 60, [{ ...bar, y: 90 }], y)).toBe(y);
    expect(lostPlace(size, area, 60, [{ ...bar, y: 98 }], y)).toBe(60);
  });

  it("does not stay above a row that opened", () => {
    expect(lostPlace(size, area, 190, [{ ...bar, y: 190 }], 118)).toBeGreaterThanOrEqual(238);
  });

  it("stays at the top where nothing is free", () => {
    expect(lostPlace(size, { w: 960, h: 200 }, 60, [{ ...bar, h: 100 }], null)).toBe(60);
  });
});

describe("findPlace (page-layout spec, 'Where the search panel is')", () => {
  const none = { w: 0, h: 0 };

  it("is below the menu, on the toolbar's second line below both", () => {
    expect(findPlace(area, 0, 480, none)).toEqual({ x: 12, y: 56, ...FIND_SIZE });
    expect(findPlace(area, 44, 480, none).y).toBe(100);
  });

  it("goes below the tool option bar only where that reaches it", () => {
    expect(findPlace(area, 0, 600, { w: 500, h: 40 }).y).toBe(56);
    expect(findPlace(area, 0, 480, { w: 500, h: 40 }).y).toBeGreaterThan(52 + 40);
    // The bar is wider than its place and pushed to the left edge.
    expect(findPlace({ w: 520, h: 800 }, 0, 400, { w: 490, h: 80 }).y).toBeGreaterThan(52 + 80);
  });

  it("is no wider than the board", () => {
    expect(findPlace({ w: 200, h: 800 }, 0, 100, none).w).toBe(176);
  });
});

describe("What keeps clear of the search panel (page-layout spec)", () => {
  const panel = { x: 12, y: 56, w: 300, h: 36 };

  it("a quick bar whose place is below it, and not one beside it", () => {
    const box = { x: 40, y: 140, w: 100, h: 80 };
    expect(barPlace(box, bar, area, bands, GAP, null, panel).y).toBeGreaterThanOrEqual(90 + MARGIN);
    const beside = { x: 600, y: 130, w: 100, h: 80 };
    expect(barPlace(beside, bar, area, bands, GAP, null, panel)).toEqual(barPlace(beside, bar, area, bands));
  });

  it("a popover", () => {
    const box = { x: 320, y: 60, w: 300, h: 80 };
    const at = popoverPlace(box, pop, area, bands, 0, null, panel);
    expect(at.x < 312 && at.x + pop.w > 12 && at.y < 90).toBe(false);
  });
});

describe("the docked hierarchy panel (page-layout spec, 'What keeps clear of the docked hierarchy panel')", () => {
  const area = { w: 1000, h: 800 };
  const dock = dockPlace(area, 56, null);
  const right = dock.x + dock.w + MARGIN;
  const bands = { top: 60, bottom: 56 };

  it("ends above the controls at the bottom left, or above the overview map where they would touch", () => {
    expect(dock.y + dock.h).toBeLessThan(800 - 46);
    expect(dockPlace({ w: 500, h: 800 }, 56, { x: 256, y: 588, w: 232, h: 158 })).toMatchObject({ y: 56, h: 588 - MARGIN - 56 });
  });

  it("keeps the quick bar and a popover beside it", () => {
    const box = { x: 290, y: 300, w: 40, h: 40 };
    expect(barPlace(box, { w: 300, h: 36 }, area, bands, GAP, null, null, dock).x).toBe(right);
    const wide = { x: 290, y: 300, w: 600, h: 40 };
    expect(popoverPlace(wide, { w: 200, h: 100 }, area, bands, 340, null, null, dock).x).toBeGreaterThanOrEqual(right);
    // Without room beside it they go where they always do.
    expect(barPlace(box, { w: 900, h: 36 }, area, bands, GAP, null, null, dock)).toEqual(barPlace(box, { w: 900, h: 36 }, area, bands));
  });

  it("moves what is centred only where the two would touch", () => {
    expect(middleOf(200, area, dock)).toBe(500);
    expect(middleOf(600, area, dock) - 300).toBeGreaterThanOrEqual(right);
    expect(middleOf(600, area, dock) + 300).toBeLessThanOrEqual(1000 - MARGIN);
    expect(middleOf(900, area, dock)).toBe(500);
    expect(middleOf(600, area, null)).toBe(500);
  });
});
