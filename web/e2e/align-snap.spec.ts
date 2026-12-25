// layout: align, distribute, snapping and the grid, and what quick-bar, inspector,
// undo-history and board-export say of them. (layout.spec.ts tests page-layout.)
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";
import { test as roomTest } from "./room";

type Boxed = BoardObject & { x: number; y: number; w: number; h: number };

/** A rectangle drawn from (x1, y1) to (x2, y2), exactly there; its id. */
async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<string> {
  await board.press("r");
  await freely(board, [[x1, y1], [x2, y2]]);
  return (await board.ids()).at(-1)!;
}

/** Drags with Ctrl held, so that nothing snaps. */
async function freely(board: Board, points: [number, number][]): Promise<void> {
  await board.page.keyboard.down("Control");
  await board.drag(points);
  await board.page.keyboard.up("Control");
}

async function boxes(board: Board): Promise<Boxed[]> {
  return (await board.objects()) as Boxed[];
}

async function boxOf(board: Board, id: string): Promise<[number, number, number, number]> {
  const o = (await boxes(board)).find((x) => x.id === id)!;
  return [o.x, o.y, o.w, o.h];
}

/** A closed pen stroke through the middles of the sides of the square at (x, y); its id. */
async function scribble(board: Board, x: number, y: number, size: number): Promise<string> {
  const half = size / 2;
  await board.press("p");
  await board.drag([[x, y + half], [x + half, y], [x + size, y + half], [x + half, y + size], [x, y + half]]);
  return (await board.ids()).at(-1)!;
}

async function strokeBox(board: Board, id: string): Promise<{ x: number; y: number }> {
  const points = (await board.objects()).find((o) => o.id === id)!.points as number[];
  return { x: Math.min(...points.filter((_, i) => i % 2 === 0)), y: Math.min(...points.filter((_, i) => i % 2 === 1)) };
}

/** How many of the pixels between (x, y1) and (x, y2), two to each side, have the colour of
 * the guide lines or of the selection. */
async function pixelsAt(board: Board, x: number, y1: number, y2: number, colour: "guide" | "selection"): Promise<number> {
  return board.page.evaluate(
    ([x, y1, y2, colour]) => {
      const c = [...document.querySelectorAll("canvas")].at(-1)!;
      const dpr = c.width / c.clientWidth;
      const w = Math.round(4 * dpr);
      const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - w / 2, y1 * dpr, w, (y2 - y1) * dpr).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && (colour === "guide" ? d[i] > 200 && d[i + 1] < 110 : d[i] < 100 && d[i + 2] > 150)) n++;
      return n;
    },
    [x, y1, y2, colour] as const,
  );
}

/** How many of the pixels between (x, y1) and (x, y2) have the colour of the guide lines. */
const guideAt = (board: Board, x: number, y1: number, y2: number) => pixelsAt(board, x, y1, y2, "guide");

const button = (board: Board, name: string) => board.page.getByRole("button", { name, exact: true });

/** Whether the grid shows at (400, 450), on a crossing of it with nothing else there. */
async function gridShows(board: Board): Promise<boolean> {
  return (await board.ink(400, 450)) > 0 || (await board.ink(400, 460)) > 0;
}

// --- align and distribute --------------------------------------------------------------------

test("Align left; Undo an alignment: the left edges meet at the leftmost, and Ctrl+Z puts them back", async ({ board }) => {
  await rect(board, 200, 200, 300, 250);
  await rect(board, 240, 300, 300, 350);
  await rect(board, 420, 400, 500, 450);
  const before = await boxes(board);
  await board.press("Control+a");
  await board.press("Alt+a");
  const after = await boxes(board);
  expect(after.map((o) => o.x)).toEqual([200, 200, 200]);
  expect(after.map((o) => o.y)).toEqual(before.map((o) => o.y));
  await board.press("Control+z");
  expect(await boxes(board)).toEqual(before);
});

test("the Alt keys align and distribute in every way", { tag: "@regression" }, async ({ board }) => {
  await rect(board, 200, 200, 300, 260);
  await rect(board, 350, 300, 370, 400);
  await rect(board, 500, 420, 580, 440);
  await board.press("Control+a");
  const start = await boxes(board);
  const edges: Record<string, (o: Boxed) => number> = {
    "Alt+a": (o) => o.x,
    "Alt+h": (o) => o.x + o.w / 2,
    "Alt+d": (o) => o.x + o.w,
    "Alt+w": (o) => o.y,
    "Alt+v": (o) => o.y + o.h / 2,
    "Alt+s": (o) => o.y + o.h,
  };
  for (const [key, edge] of Object.entries(edges)) {
    await board.press(key);
    const at = (await boxes(board)).map(edge);
    for (const v of at) expect(v, key).toBeCloseTo(at[0], 6);
    await board.press("Control+z");
    expect(await boxes(board)).toEqual(start);
  }
  await board.press("Alt+Shift+v");
  const [a, b, c] = await boxes(board);
  expect(b.y - a.y - a.h).toBeCloseTo(c.y - b.y - b.h, 6);
});

test("Align a group with a note: the group moves as one", async ({ board }) => {
  const a = await rect(board, 200, 300, 260, 340);
  const b = await rect(board, 280, 360, 340, 400);
  await board.press("Control+a");
  await board.press("Control+g");
  await board.press("n");
  await board.click(600, 260);
  await board.press("Escape");
  await board.press("Control+a");
  await board.inspector().getByRole("button", { name: "Align top" }).click();
  const [x, y, note] = await boxes(board);
  expect([x.id, y.id]).toEqual([a, b]);
  expect([x.y, y.y, note.y]).toEqual([160, 220, 160]);
  expect([x.x, y.x]).toEqual([200, 280]);
});

test("Arrows follow: two joined rectangles get level, the arrow sticks", async ({ board }) => {
  await rect(board, 200, 200, 300, 260);
  await rect(board, 500, 350, 600, 450);
  await board.press("a");
  await board.drag([[250, 230], [550, 400]]);
  await board.press("Control+a");
  await board.press("Alt+v");
  const [a, b, arrow] = (await board.objects()) as (Boxed & Record<string, number>)[];
  expect(a.y + a.h / 2).toBe(b.y + b.h / 2);
  expect(arrow.start).toBeTruthy();
  expect(arrow.end).toBeTruthy();
  expect(arrow.y1).toBeCloseTo(a.y + a.h / 2, 6);
  expect(arrow.y2).toBeCloseTo(b.y + b.h / 2, 6);
});

test("Equal gaps: the middle one moves, the outer two stay", async ({ board }) => {
  await rect(board, 200, 200, 260, 260);
  await rect(board, 280, 210, 400, 260);
  await rect(board, 560, 220, 600, 260);
  await board.press("Control+a");
  await board.press("Alt+Shift+h");
  // 400 across, 220 of it taken: two gaps of 90.
  expect((await boxes(board)).map((o) => o.x)).toEqual([200, 350, 560]);
});

test("Align from the quick bar: Align top in its menu, without Distribute for two", async ({ board, page }) => {
  for (const [x, y] of [[300, 300], [600, 400]]) {
    await board.press("n");
    await board.click(x, y);
    await board.press("Escape");
  }
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "Align" }).click();
  const menu = page.getByRole("menu", { name: "Align" });
  expect(await menu.getByRole("menuitem").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")))).toEqual([
    "Align left",
    "Align centre",
    "Align right",
    "Align top",
    "Align middle",
    "Align bottom",
  ]);
  await menu.getByRole("menuitem", { name: "Align top" }).click();
  expect((await boxes(board)).map((o) => o.y)).toEqual([200, 200]);
});

test("the Align menu of a bar at the left edge stays on the page", { tag: "@regression" }, async ({ board, page }) => {
  for (const y of [260, 500]) {
    await board.press("n");
    await board.click(20, y);
    await board.press("Escape");
  }
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "Align" }).click();
  expect((await page.getByRole("menu", { name: "Align" }).boundingBox())!.x).toBeGreaterThanOrEqual(0);
});

test("Align in the inspector: Align left works, Distribute is disabled for two", async ({ board }) => {
  await rect(board, 200, 200, 300, 260);
  await rect(board, 500, 350, 600, 450);
  await board.press("Control+a");
  await expect(board.inspector().getByRole("button", { name: "Distribute horizontally" })).toBeDisabled();
  await board.inspector().getByRole("button", { name: "Align left" }).click();
  expect((await boxes(board)).map((o) => o.x)).toEqual([200, 200]);
});

test("Align hand-drawn circles: the left edges of their boxes meet", async ({ board }) => {
  const a = await scribble(board, 300, 200, 80);
  const b = await scribble(board, 450, 400, 60);
  await board.press("Control+a");
  await board.press("Alt+a");
  expect((await strokeBox(board, a)).x).toBeCloseTo(300, 1);
  expect((await strokeBox(board, b)).x).toBeCloseTo(300, 1);
});

/** Two rectangles, the second picked first; their ids. */
async function secondPickedFirst(board: Board): Promise<[string, string]> {
  const a = await rect(board, 200, 200, 300, 250);
  const b = await rect(board, 400, 400, 440, 460);
  await board.press("v");
  await board.press("Escape");
  await board.click(400, 430);
  await board.page.keyboard.down("Shift");
  await board.click(200, 225);
  await board.page.keyboard.up("Shift");
  return [a, b];
}

const keepFirst = (board: Board) => board.inspector().getByRole("checkbox", { name: "Keep first in place" });

test("Keep the first; The first shows: the others come to the one picked first, which has a thick frame", async ({ board, page }) => {
  const [a, b] = await secondPickedFirst(board);
  const thin = await pixelsAt(board, 396, 410, 450, "selection");
  const other = await pixelsAt(board, 196, 210, 240, "selection");
  await board.quickBar().getByRole("button", { name: "Align" }).click();
  const option = page.getByRole("menuitemcheckbox", { name: "Keep first in place" });
  await expect(option).toHaveAttribute("aria-checked", "false");
  await option.click();
  await expect(option).toHaveAttribute("aria-checked", "true");
  await expect(keepFirst(board)).toBeChecked();
  await board.frame();
  expect(await pixelsAt(board, 396, 410, 450, "selection")).toBeGreaterThan(2 * thin);
  expect(await pixelsAt(board, 196, 210, 240, "selection")).toBe(other);
  await page.getByRole("menuitem", { name: "Align centre" }).click();
  expect(await boxOf(board, b)).toEqual([400, 400, 40, 60]);
  expect(await boxOf(board, a)).toEqual([370, 200, 100, 50]);
  // The key does the same.
  await board.press("Alt+v");
  expect(await boxOf(board, a)).toEqual([370, 405, 100, 50]);
  expect(await boxOf(board, b)).toEqual([400, 400, 40, 60]);
});

test("Selected at once: with the switch on, objects selected with Ctrl+A meet in the middle", async ({ board }) => {
  const [a, b] = await secondPickedFirst(board);
  await keepFirst(board).check();
  await board.press("Control+a");
  await board.press("Alt+h");
  expect((await boxOf(board, a))[0]).toBe(270);
  expect((await boxOf(board, b))[0]).toBe(300);
});

test("The switch stays: it is on after a reload", async ({ board, page }) => {
  await secondPickedFirst(board);
  await keepFirst(board).check();
  await board.writesDone();
  await page.reload();
  await board.frame();
  await board.press("Control+a");
  await expect(keepFirst(board)).toBeChecked();
});

// --- snapping to objects ---------------------------------------------------------------------

test("Move beside another: the left edges meet, with a line while the button is down", async ({ board, page }) => {
  await rect(board, 200, 200, 320, 260);
  const id = await rect(board, 400, 450, 480, 500);
  await board.press("v");
  await page.mouse.move(400, 470);
  await page.mouse.down();
  await page.mouse.move(300, 480, { steps: 4 });
  await page.mouse.move(204, 482, { steps: 4 });
  await board.frame();
  expect(await boxOf(board, id)).toEqual([200, 462, 80, 50]);
  expect(await guideAt(board, 200, 300, 440)).toBeGreaterThan(100);
  await page.mouse.up();
  await board.frame();
  expect(await boxOf(board, id)).toEqual([200, 462, 80, 50]);
  expect(await guideAt(board, 200, 300, 440)).toBe(0);
});

test("Middles: a small rectangle lines up with the middle of a wide one", async ({ board }) => {
  await rect(board, 200, 400, 500, 460);
  const id = await rect(board, 600, 200, 640, 240);
  await board.press("v");
  // Its middle is at 620 and goes to 353; the wide one's is at 350.
  await board.drag([[600, 220], [333, 220]]);
  expect(await boxOf(board, id)).toEqual([330, 200, 40, 40]);
});

test("Draw to the same height: the lower edges are level", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("r");
  await board.drag([[400, 230], [480, 304]]);
  expect((await boxes(board))[1]).toMatchObject({ x: 400, y: 230, w: 80, h: 70 });
});

test("Resize to an edge: the right edges are in line", async ({ board }) => {
  await rect(board, 200, 400, 400, 460);
  const id = await rect(board, 200, 200, 300, 260);
  await board.press("v");
  await board.click(200, 230);
  // The handle is 4 pixels outside the corner.
  await board.drag([[304, 264], [399, 290]]);
  expect(await boxOf(board, id)).toEqual([200, 200, 200, 86]);
});

test("Move a hand-drawn circle: its left edge meets the rectangle's", async ({ board }) => {
  await rect(board, 200, 200, 300, 260);
  const id = await scribble(board, 500, 400, 80);
  await board.press("v");
  await board.drag([[500, 440], [203, 440]], { steps: 8 });
  expect((await strokeBox(board, id)).x).toBeCloseTo(200, 1);
});

test("Line up with a hand-drawn circle; Handwriting does not pull: a large stroke attracts a rectangle, a small one does not", async ({ board }) => {
  await scribble(board, 300, 200, 80);
  await scribble(board, 500, 200, 20);
  const id = await rect(board, 600, 400, 640, 430);
  await board.press("v");
  await board.drag([[600, 415], [504, 415]], { steps: 8 });
  expect((await boxOf(board, id))[0]).toBe(504);
  await board.drag([[504, 415], [304, 415]], { steps: 8 });
  expect((await boxOf(board, id))[0]).toBeCloseTo(300, 1);
});

test("Hold Ctrl: the rectangle stays 4 pixels off, and no line shows", async ({ board, page }) => {
  await rect(board, 200, 200, 320, 260);
  const id = await rect(board, 400, 450, 480, 500);
  await board.press("v");
  await page.mouse.move(400, 470);
  await page.mouse.down();
  await page.keyboard.down("Control");
  await page.mouse.move(204, 482, { steps: 4 });
  await board.frame();
  expect(await guideAt(board, 200, 300, 440)).toBe(0);
  await page.mouse.up();
  await page.keyboard.up("Control");
  expect(await boxOf(board, id)).toEqual([204, 462, 80, 50]);
});

// --- equal gaps -------------------------------------------------------------------------------

/** Two rectangles 30 apart in a row, at 200 and 330, and one away from them; the third's id. */
async function rowAndOne(board: Board, w = 90, h = 170): Promise<string> {
  await rect(board, 200, 200, 300, 260);
  await rect(board, 330, 200, 430, 260);
  const id = await rect(board, 700, 480, 700 + w, 480 + h);
  await board.press("v");
  return id;
}

/** Drags the object `id` by its left edge to have its top left corner at (x, y), and does `held` before the release. */
async function dragTo(board: Board, id: string, x: number, y: number, held?: () => Promise<void>): Promise<void> {
  const { mouse } = board.page;
  const [left, top] = await boxOf(board, id);
  await mouse.move(left, top + 25);
  await mouse.down();
  await mouse.move(x + 30, y + 55, { steps: 3 });
  await mouse.move(x, y + 25, { steps: 3 });
  await board.frame();
  await held?.();
  await mouse.up();
  await board.frame();
}

/** Whether the line of a gap crosses x at `y`. */
const gapAt = async (board: Board, x: number, y: number) => (await guideAt(board, x, y - 1, y + 1)) > 0;

test("After the last in a row: 30 from the last as the others, with a line in both gaps while the button is down", async ({ board }) => {
  const id = await rowAndOne(board);
  await dragTo(board, id, 464, 187, async () => {
    expect((await boxOf(board, id))[0]).toBe(460);
    expect(await gapAt(board, 315, 230)).toBe(true);
    expect(await gapAt(board, 445, 230)).toBe(true);
    // The number is below the line.
    expect(await guideAt(board, 315, 238, 250)).toBeGreaterThan(20);
    expect(await guideAt(board, 445, 238, 250)).toBeGreaterThan(20);
  });
  expect(await boxOf(board, id)).toEqual([460, 187, 90, 170]);
  expect(await gapAt(board, 315, 230)).toBe(false);
});

test("Before the first in a row: 30 before it", async ({ board }) => {
  const id = await rowAndOne(board);
  await dragTo(board, id, 83, 187);
  expect(await boxOf(board, id)).toEqual([80, 187, 90, 170]);
});

test("In the middle between two: the gaps to both are equal", async ({ board }) => {
  await rect(board, 200, 200, 300, 260);
  await rect(board, 501, 200, 601, 260);
  const id = await rect(board, 700, 480, 790, 650);
  await board.press("v");
  await dragTo(board, id, 359, 187);
  expect(await boxOf(board, id)).toEqual([355.5, 187, 90, 170]);
});

test("Down a column: 30 below the last, with a line in both gaps", async ({ board }) => {
  await rect(board, 300, 200, 360, 280);
  await rect(board, 300, 310, 360, 390);
  const id = await rect(board, 600, 560, 770, 650);
  await board.press("v");
  await dragTo(board, id, 287, 423, async () => {
    expect(await guideAt(board, 330, 285, 305)).toBeGreaterThan(20);
    expect(await guideAt(board, 330, 395, 415)).toBeGreaterThan(20);
  });
  expect(await boxOf(board, id)).toEqual([287, 420, 170, 90]);
});

test("An edge as close as an equal gap; An equal gap nearer than an edge: the edge wins only where it is as close", async ({ board }) => {
  const id = await rowAndOne(board);
  // Its left edge is 6 before the place of the equal gap.
  await rect(board, 454, 500, 654, 540);
  await board.press("v");
  await dragTo(board, id, 457, 187);
  expect((await boxOf(board, id))[0]).toBe(454);
  await rect(board, 453, 580, 660, 620);
  await board.press("v");
  await dragTo(board, id, 458, 187);
  expect((await boxOf(board, id))[0]).toBe(460);
});

test("Something in the gap: with an ellipse between the two it goes as far as the pointer", async ({ board }) => {
  const id = await rowAndOne(board);
  await board.press("r");
  await freely(board, [[308, 215], [322, 245]]);
  await board.press("v");
  await dragTo(board, id, 464, 187);
  expect((await boxOf(board, id))[0]).toBe(464);
});

test("A copy continues the row: a duplicate dragged behind the last keeps the gap", async ({ board, page }) => {
  await rowAndOne(board);
  await board.click(330, 230);
  await page.keyboard.press("Control+d");
  const copy = (await board.ids()).at(-1)!;
  await dragTo(board, copy, 463, 213);
  expect(await boxOf(board, copy)).toEqual([460, 213, 100, 60]);
});

test("Gaps with snapping off: with Ctrl or the switch it goes where the pointer is, without a line", async ({ board, page }) => {
  const id = await rowAndOne(board);
  const free = async () => {
    expect((await boxOf(board, id))[0]).toBe(464);
    expect(await gapAt(board, 315, 230)).toBe(false);
  };
  await page.keyboard.down("Control");
  await dragTo(board, id, 464, 187, free);
  await page.keyboard.up("Control");
  await dragTo(board, id, 700, 480);
  await button(board, "Snap to objects").click();
  await dragTo(board, id, 464, 187, free);
});

test("Several at once into a row: the left one is 30 from the last, and the other keeps its place beside it", async ({ board, page }) => {
  const id = await rowAndOne(board, 40, 170);
  const other = await rect(board, 760, 505, 793, 630);
  await board.press("v");
  await board.press("Escape");
  await board.click(700, 520);
  await page.keyboard.down("Shift");
  await board.click(760, 530);
  await page.keyboard.up("Shift");
  await dragTo(board, id, 464, 187);
  expect(await boxOf(board, id)).toEqual([460, 187, 40, 170]);
  expect(await boxOf(board, other)).toEqual([520, 212, 33, 125]);
});

test("The same frame: a gap in the frame counts for what is in it, and not for what is outside", async ({ board }) => {
  const id = await rowAndOne(board, 60, 170);
  await rect(board, 820, 200, 880, 260);
  await board.press("f");
  await freely(board, [[150, 150], [600, 440]]);
  await board.press("Escape");
  await board.press("v");
  await dragTo(board, id, 464, 187);
  expect((await boxOf(board, id))[0]).toBe(460);
  // Outside, 30 before the first in the frame.
  await dragTo(board, id, 107, 187);
  expect((await boxOf(board, id))[0]).toBe(107);
});

// --- the grid --------------------------------------------------------------------------------

// The tests in this file start on a kept board without a grid; those in "a new board" in a
// fresh browser, whose board is new.
test("Switch the grid on: G shows it and hides it", async ({ board }) => {
  await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "false");
  expect(await gridShows(board)).toBe(false);
  await board.press("g");
  await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "true");
  expect(await gridShows(board)).toBe(true);
  await board.press("g");
  expect(await gridShows(board)).toBe(false);
});

test("Draw on the grid: the corners are on crossings", async ({ board }) => {
  await button(board, "Grid").click();
  await board.frame();
  await board.press("r");
  await board.drag([[103, 198], [215, 264]]);
  expect((await boxes(board))[0]).toMatchObject({ x: 100, y: 200, w: 120, h: 60 });
});

test("Move and place on the grid: both corners are on crossings", async ({ board }) => {
  await rect(board, 203, 207, 290, 290);
  await board.press("g");
  await board.press("v");
  await board.drag([[203, 250], [333, 271]]);
  await board.press("n");
  await board.click(655, 487);
  await board.press("Escape");
  const [a, b] = await boxes(board);
  expect([a.x, a.y]).toEqual([340, 220]);
  expect([a.w, a.h]).toEqual([87, 83]);
  expect([b.x, b.y]).toEqual([560, 380]);
});

test("A hand-drawn circle on the grid: drawn freely, moved onto a crossing", async ({ board }) => {
  await board.press("g");
  const id = await scribble(board, 307, 203, 80);
  // Smoothing rounds off its top, so only the left end is where the pen was.
  expect((await strokeBox(board, id)).x).toBeCloseTo(307, 1);
  await board.press("v");
  await board.drag([[307, 243], [431, 296]], { steps: 8 });
  expect(await strokeBox(board, id)).toMatchObject({ x: expect.closeTo(440, 1), y: expect.closeTo(260, 1) });
});

test("A line on the grid: both ends are on crossings", async ({ board }) => {
  await board.press("g");
  await board.press("l");
  await board.drag([[204, 211], [395, 332]]);
  expect((await board.objects())[0]).toMatchObject({ x1: 200, y1: 220, x2: 400, y2: 340 });
});

test("A line with Shift: it starts on a crossing and is horizontal, and its end is off the grid", async ({ board, page }) => {
  await board.press("g");
  await board.press("l");
  await page.keyboard.down("Shift");
  await board.drag([[103, 98], [217, 105]]);
  await page.keyboard.up("Shift");
  const [line] = (await board.objects()) as unknown as { x1: number; y1: number; x2: number; y2: number }[];
  expect(line).toMatchObject({ x1: 100, y1: 100, y2: 100 });
  expect(Math.abs(line.x2 - 217)).toBeLessThan(1);
});

test("Export with the grid on: the image holds the rectangle alone", async ({ board, page }) => {
  await rect(board, 200, 200, 300, 260);
  await board.press("g");
  await board.press("Escape");
  await board.menu("Export");
  const dialog = page.getByRole("dialog");
  const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile(await file.path(), "utf8");
  expect(svg).toContain("#1e1e1e");
  expect(svg).not.toContain("#dcdcdc");
});

/** The board's grid. */
const grid = (board: Board) => board.page.evaluate(() => (window as unknown as { malzeit: { grid(): { on: boolean; step: number } } }).malzeit.grid());

async function chooseSize(board: Board, name: string): Promise<void> {
  await button(board, "Grid size").click();
  await board.page.getByRole("menuitemradio", { name, exact: true }).click();
  await board.frame();
}

test("Large squares: choosing them switches the grid on, and a rectangle's corners are on them", async ({ board }) => {
  await chooseSize(board, "Large");
  await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "true");
  await board.press("r");
  await board.drag([[105, 195], [215, 264]]);
  expect((await boxes(board))[0]).toMatchObject({ x: 120, y: 200, w: 80, h: 80 });
});

test("the grid's menu stays on the page", { tag: "@regression" }, async ({ board, page }) => {
  await button(board, "Grid size").click();
  const menu = (await page.getByRole("menu", { name: "Grid size" }).boundingBox())!;
  expect(menu.y).toBeGreaterThan(0);
  expect(menu.y + menu.height).toBeLessThan(page.viewportSize()!.height);
});

/** A board saved by malzeit 0.3.1, before there was a grid; its first object's id. */
const WITHOUT_GRID = readFileSync(new URL("../tests/fixtures/0.3.1.malzeit", import.meta.url), "utf8");
const FIRST_ID = (JSON.parse(WITHOUT_GRID) as { objects: { id: string }[] }).objects[0].id;

test.describe("a new board", () => {
  test.use({ freshBrowser: true });

  test("A new board shows the grid: in a fresh browser it is on at 20, and G hides it", async ({ board }) => {
    expect(await grid(board)).toEqual({ on: true, step: 20 });
    await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "true");
    expect(await gridShows(board)).toBe(true);
    await board.press("g");
    expect(await gridShows(board)).toBe(false);
  });

  test("A new board with its grid is empty: Ctrl+Z keeps the grid, and a file replaces the board without a question", async ({ board, page }) => {
    await rect(board, 200, 200, 300, 260);
    await board.menu("New board");
    await page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
    await expect.poll(() => grid(board)).toEqual({ on: true, step: 20 });
    await expect(board.history("Undo")).toBeDisabled();
    await board.press("Control+z");
    expect(await grid(board)).toEqual({ on: true, step: 20 });
    await openFile(board, "old.malzeit", WITHOUT_GRID);
    await expect.poll(async () => (await board.objects())[0]?.id).toBe(FIRST_ID);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("A board saved without a grid: it opens with the grid off", async ({ board }) => {
    await openFile(board, "old.malzeit", WITHOUT_GRID);
    await expect.poll(() => grid(board)).toEqual({ on: false, step: 20 });
    await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "false");
    await board.frame();
    expect(await gridShows(board)).toBe(false);
  });

  test("Undo the grid: G on a new board, then Ctrl+Z shows it again, Ctrl+Y hides it", async ({ board }) => {
    await board.press("g");
    expect(await gridShows(board)).toBe(false);
    await board.press("Control+z");
    expect(await gridShows(board)).toBe(true);
    await board.press("Control+y");
    expect(await gridShows(board)).toBe(false);
  });

  test("The grid is in the file: the new board has it, the opened one has none", async ({ board, page }) => {
    await rect(board, 200, 200, 300, 260);
    await board.press("g");
    const [file] = await Promise.all([page.waitForEvent("download"), board.press("Control+s")]);
    const text = await readFile(await file.path(), "utf8");
    await board.menu("New board");
    await page.getByRole("dialog").getByRole("button", { name: "New board" }).click();
    await expect.poll(() => grid(board)).toEqual({ on: true, step: 20 });
    await openFile(board, "grid.malzeit", text);
    await expect.poll(() => grid(board)).toEqual({ on: false, step: 20 });
    await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "false");
  });

  test("After a reload: the grid is off and snapping to objects off", async ({ board, page }) => {
    await board.press("g");
    await button(board, "Snap to objects").click();
    await board.writesDone();
    await page.reload();
    await expect(button(board, "Grid")).toHaveAttribute("aria-pressed", "false");
    await expect(button(board, "Snap to objects")).toHaveAttribute("aria-pressed", "false");
    await board.frame();
    expect(await gridShows(board)).toBe(false);
  });
});

roomTest.describe("a new board in a room", () => {
  roomTest.use({ freshBrowser: true });

  roomTest("Everybody's grid; Join a board with a grid: Stefan finds Anna's grid, and the last change reaches both", async ({ people }) => {
    const anna = await people.open("Anna");
    const stefan = await people.join("Stefan", await anna.share());
    await expect.poll(() => grid(stefan)).toEqual({ on: true, step: 20 });
    await stefan.frame();
    expect(await gridShows(stefan)).toBe(true);
    await anna.press("g");
    await expect.poll(() => grid(stefan)).toEqual({ on: false, step: 20 });
    await chooseSize(stefan, "Large");
    await expect.poll(() => grid(anna)).toEqual({ on: true, step: 40 });
  });

  roomTest("A new room has the grid: after Anna switched it off, her new room shows it, for Stefan too", async ({ people }) => {
    const anna = await people.open("Anna");
    const stefan = await people.join("Stefan", await anna.share());
    await anna.press("g");
    await expect.poll(() => grid(stefan)).toEqual({ on: false, step: 20 });
    await anna.inspector().getByRole("button", { name: "New room" }).click();
    await anna.page.getByRole("dialog", { name: "Start a new room?" }).getByRole("button", { name: "New room" }).click();
    const field = anna.page.getByRole("dialog", { name: "Invite colleagues" }).getByRole("textbox", { name: "Room link" });
    await expect(field).toBeVisible();
    const link = await field.inputValue();
    await anna.page.getByRole("button", { name: "Done" }).click();
    await anna.joined();
    expect(await grid(anna)).toEqual({ on: true, step: 20 });
    const again = await people.join("Stefan", link);
    await expect.poll(() => grid(again)).toEqual({ on: true, step: 20 });
  });
});
