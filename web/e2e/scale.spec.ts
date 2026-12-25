// Scaling as a picture: Alt at a corner handle, and Scale… in the More menu (move-and-resize and quick-bar specs; ADR-6J4X1K7F).
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";

const LOOK = { color: "#1e1e1e", width: 2 };
const rect = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y, w, h, ...LOOK, ...more });
const FRAME = {
  id: "f", type: "frame", x: 500, y: 300, w: 200, h: 200, name: "Frame 1",
  grids: [{ kind: "columns", count: 3, gutter: 10, margin: 5, size: 40, offset: 0, align: "start", color: "#e03131", opacity: 0.1 }],
};

const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as BoardObject & Record<"x" | "y" | "w" | "h", number>;

async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 20, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
}

async function onPage(board: Board, x: number, y: number): Promise<[number, number]> {
  const v = await board.view();
  return [(x - v.x) * v.zoom, (y - v.y) * v.zoom];
}

/** Presses on the corner handle beside (x, y) of the board. */
async function grab(board: Board, x: number, y: number): Promise<void> {
  const [px, py] = await onPage(board, x, y);
  await board.page.mouse.move(px + 4, py + 4);
  await board.page.mouse.down();
}

/** Moves the pointer by (dx, dy) of the board from where `grab` pressed at (x, y). */
async function pull(board: Board, x: number, y: number, dx: number, dy: number): Promise<void> {
  const [px, py] = await onPage(board, x + dx, y + dy);
  await board.page.mouse.move(px + 4, py + 4, { steps: 3 });
  await board.frame();
}

const popover = (board: Board): Locator => board.page.getByRole("dialog", { name: "Scale", exact: true });

/** Scale… of the quick bar's More menu. */
async function openScale(board: Board): Promise<Locator> {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await board.page.getByRole("menuitem", { name: "Scale…", exact: true }).click();
  await expect(popover(board).getByLabel("Percent")).toBeFocused();
  return popover(board);
}

async function scaleTo(board: Board, percent: number): Promise<void> {
  await openScale(board);
  await board.page.keyboard.type(String(percent));
  await board.page.keyboard.press("Enter");
  await expect(popover(board)).toHaveCount(0);
}

test("Scale with Alt: a rectangle with its line, its corners and its text", async ({ board, page }) => {
  await open(board, rect("a", 400, 300, 100, 100, { width: 4, radius: 16, text: "Hi", textSize: 24 }));
  await board.press("Control+a");
  await page.keyboard.down("Alt");
  await grab(board, 500, 400);
  // Ctrl leaves the grid out.
  await page.keyboard.down("Control");
  await pull(board, 500, 400, 100, 100);
  await page.mouse.up();
  await page.keyboard.up("Control");
  await page.keyboard.up("Alt");
  const a = await get(board, "a");
  const by = a.w / 100;
  expect(by).toBeCloseTo(2, 1);
  expect(a).toMatchObject({ x: 400, y: 300 });
  expect(a.h).toBeCloseTo(a.w, 6);
  expect(a.width).toBeCloseTo(4 * by, 6);
  expect(a.radius).toBeCloseTo(16 * by, 6);
  expect(a.textSize).toBeCloseTo(24 * by, 6);
});

test("The settings follow a scaling: line, corners and text of a shape, and the grid of a frame, before the release", async ({ board, page }) => {
  await open(board, rect("a", 200, 300, 100, 100, { width: 4, radius: 16, text: "Hi", textSize: 24 }), FRAME);
  /** The number in the row `name`, or in the panel's own field. */
  const shown = async (name: string) => {
    const row = board.inspectorRow(name);
    return (await row.count()) ? Number(/[\d.]+/.exec((await row.getAttribute("aria-label"))!)![0]) : Number(await board.inspector().getByRole("spinbutton", { name, exact: true }).inputValue());
  };
  /** Scales what is selected by pulling its corner at (x, y) out, and asks for `values` before the release. */
  const during = async (x: number, y: number, by: number, values: Record<string, number>) => {
    await page.keyboard.down("Alt");
    await grab(board, x, y);
    await page.keyboard.down("Control");
    await pull(board, x, y, by, by);
    for (const [name, value] of Object.entries(values)) await expect.poll(() => shown(name), name).toBeCloseTo(value, 0);
    await page.mouse.up();
    await page.keyboard.up("Control");
    await page.keyboard.up("Alt");
  };
  await board.click(...(await onPage(board, 250, 300)));
  await during(300, 400, 100, { Stroke: 8, Corners: 32, Font: 48 });
  await board.click(...(await onPage(board, 600, 300)));
  expect(await board.selection()).toEqual(["f"]);
  await during(700, 500, 100, { Gutter: 15, Count: 3 });
});

test("Alt during the drag: the resting drag follows the key both ways", async ({ board, page }) => {
  await open(board, rect("a", 400, 300, 100, 100));
  await board.press("Control+a");
  await grab(board, 500, 400);
  await pull(board, 500, 400, 100, 0);
  // Its lower side after a plain resize, and after a scaling.
  const [plain, scaled] = [await onPage(board, 440, 400), await onPage(board, 440, 500)];
  expect(await board.ink(...plain)).toBeGreaterThan(0);
  expect(await board.ink(...scaled)).toBe(0);
  await page.keyboard.down("Alt");
  await expect.poll(() => board.ink(...scaled)).toBeGreaterThan(0);
  expect(await board.ink(...plain)).toBe(0);
  await page.keyboard.up("Alt");
  await expect.poll(() => board.ink(...plain)).toBeGreaterThan(0);
  await page.mouse.up();
  expect(await get(board, "a")).toMatchObject({ x: 400, y: 300, w: 200, h: 100, width: 2 });
});

test("Scale to twice the size; Open Scale…: seen before Enter, about the middle, with 100 selected", async ({ board, page }) => {
  await open(board, rect("a", 500, 400, 100, 100));
  await board.press("Control+a");
  const panel = await openScale(board);
  await expect(panel.getByLabel("Percent")).toHaveValue("100");
  const [at, size] = [(await panel.boundingBox())!, await onPage(board, 600, 500)];
  const [left, top] = await onPage(board, 500, 400);
  expect(at.x >= size[0] || at.x + at.width <= left || at.y >= size[1] || at.y + at.height <= top).toBe(true);
  await page.keyboard.type("200");
  await expect(panel.getByLabel("Percent")).toHaveValue("200");
  const edge = await onPage(board, 450, 420);
  await expect.poll(() => board.ink(...edge)).toBeGreaterThan(0);
  // Only shown so far.
  expect(await get(board, "a")).toMatchObject({ x: 500, w: 100, width: 2 });
  await page.keyboard.press("Enter");
  await expect(panel).toHaveCount(0);
  expect(await get(board, "a")).toMatchObject({ x: 450, y: 350, w: 200, h: 200, width: 4 });
  // The keys are the board's again.
  await page.keyboard.press("Control+z");
  expect(await get(board, "a")).toMatchObject({ x: 500, y: 400, w: 100, h: 100, width: 2 });
});

test("Close without scaling: Escape, and a press elsewhere", async ({ board, page }) => {
  await open(board, rect("a", 500, 400, 100, 100));
  await board.press("Control+a");
  const edge = await onPage(board, 400, 420);
  for (const close of [() => page.keyboard.press("Escape"), () => page.mouse.click(300, 700)]) {
    await openScale(board);
    await page.keyboard.type("300");
    await expect.poll(() => board.ink(...edge)).toBeGreaterThan(0);
    await close();
    await expect(popover(board)).toHaveCount(0);
    await expect.poll(() => board.ink(...edge)).toBe(0);
    expect(await get(board, "a")).toMatchObject({ x: 500, w: 100 });
    await expect(board.history("Undo")).toBeDisabled();
    if (close.toString().includes("Escape")) expect(await board.selection()).toEqual(["a"]);
  }
});

test("A knob of several objects: a group at 50%", async ({ board }) => {
  const knob = [
    rect("ring", 500, 300, 200, 200, { shape: "ellipse", width: 8 }),
    rect("arc", 520, 320, 160, 160, { shape: "arc", arcStart: 200, arcEnd: 100, hole: 0.8, width: 4 }),
    { id: "mark", type: "connector", x1: 600, y1: 400, x2: 600, y2: 330, ...LOOK, width: 6 },
    { id: "name", type: "text", x: 580, y: 510, text: "Gain", size: 32, color: "#1e1e1e" },
  ].map((o) => ({ ...o, groups: ["g"] }));
  await open(board, ...knob);
  await board.press("Control+a");
  await scaleTo(board, 50);
  const [ring, arc, mark, name] = [await get(board, "ring"), await get(board, "arc"), await get(board, "mark"), await get(board, "name")];
  expect(ring).toMatchObject({ w: 100, h: 100, width: 4 });
  expect(arc).toMatchObject({ w: 80, h: 80, width: 2, arcStart: 200, arcEnd: 100, hole: 0.8 });
  expect(arc.x - ring.x).toBeCloseTo(10, 6);
  expect(mark.width).toBe(3);
  expect((mark.y1 as number) - (mark.y2 as number)).toBeCloseTo(35, 6);
  expect(name.size).toBe(16);
  expect(name.y - ring.y).toBeCloseTo(105, 6);
});

test("Scale something at an angle: with Alt at a corner of a rectangle at 30°", async ({ board, page }) => {
  await open(board, rect("a", 500, 300, 160, 100, { angle: 30 }));
  await board.press("Control+a");
  const turned = (o: { x: number; y: number; w: number; h: number }, fx: number, fy: number) => {
    const [cos, sin] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
    const [dx, dy] = [(fx - 0.5) * o.w, (fy - 0.5) * o.h];
    return { x: o.x + o.w / 2 + dx * cos - dy * sin, y: o.y + o.h / 2 + dx * sin + dy * cos };
  };
  const before = await get(board, "a");
  const corner = turned(before, 1, 1);
  await page.mouse.move(...(await onPage(board, corner.x, corner.y)));
  await page.mouse.down();
  await page.keyboard.down("Alt");
  const far = turned({ ...before, x: before.x - 80, y: before.y - 50, w: 320, h: 200 }, 1, 1);
  await page.mouse.move(...(await onPage(board, far.x, far.y)), { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up("Alt");
  const after = await get(board, "a");
  const by = after.w / 160;
  expect(by).toBeGreaterThan(1.3);
  expect(after.h / 100).toBeCloseTo(by, 6);
  expect(after.width).toBeCloseTo(2 * by, 6);
  expect(after.angle).toBe(30);
  expect(turned(after, 0, 0).x).toBeCloseTo(turned(before, 0, 0).x, 4);
  expect(turned(after, 0, 0).y).toBeCloseTo(turned(before, 0, 0).y, 4);
});

test("A locked object is not scaled; Scale a frame with what it holds: its grid too", async ({ board }) => {
  await open(board, FRAME, rect("in", 540, 340, 40, 40, { frame: "f" }), rect("locked", 620, 420, 40, 40, { frame: "f", locked: true }));
  await board.click(...(await onPage(board, 500, 450)));
  expect(await board.selection()).toEqual(["f"]);
  await scaleTo(board, 200);
  expect(await get(board, "f")).toMatchObject({ x: 400, y: 200, w: 400, h: 400, grids: [{ count: 3, size: 80, gutter: 20, margin: 10, opacity: 0.1 }] });
  expect(await get(board, "in")).toMatchObject({ x: 480, y: 280, w: 80, h: 80, width: 4, frame: "f" });
  expect(await get(board, "locked")).toMatchObject({ x: 620, y: 420, w: 40, h: 40, width: 2 });
});

test("A thin line stays at its limit: at a quarter, and back in the same drag", async ({ board, page }) => {
  await open(board, rect("a", 400, 300, 200, 200, { width: 1 }));
  await board.press("Control+a");
  await page.keyboard.down("Alt");
  await grab(board, 600, 500);
  await pull(board, 600, 500, -150, -150);
  const small = await onPage(board, 420, 350);
  await expect.poll(() => board.ink(...small)).toBeGreaterThan(0);
  await pull(board, 600, 500, 0, 0);
  await page.mouse.up();
  expect(await get(board, "a")).toMatchObject({ w: 200, h: 200, width: 1 });
  await grab(board, 600, 500);
  await pull(board, 600, 500, -150, -150);
  await page.mouse.up();
  await page.keyboard.up("Alt");
  const a = await get(board, "a");
  expect(a.w).toBeCloseTo(50, 0);
  expect(a.width).toBe(0.5);
});

test("Scale an arrow with one of its objects: it still sticks to both", async ({ board, page }) => {
  await open(
    board,
    rect("a", 400, 300, 100, 100, { fill: "#a5d8ff" }),
    rect("b", 800, 300, 100, 100, { fill: "#a5d8ff" }),
    { id: "c", type: "connector", x1: 500, y1: 350, x2: 800, y2: 350, ...LOOK, start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 }, endHead: "arrow" },
  );
  await board.click(...(await onPage(board, 450, 330)));
  await page.keyboard.down("Shift");
  await board.click(...(await onPage(board, 600, 350)));
  await page.keyboard.up("Shift");
  expect((await board.selection()).sort()).toEqual(["a", "c"]);
  await scaleTo(board, 200);
  expect(await get(board, "b")).toMatchObject({ x: 800, y: 300, w: 100, h: 100, width: 2 });
  expect(await get(board, "a")).toMatchObject({ w: 200, h: 200, width: 4 });
  expect(await get(board, "c")).toMatchObject({ start: { id: "a" }, end: { id: "b" }, width: 4, x2: 800, y2: 350 });
});

test("Half of a low box; Resized to the same size: a word in a box 44 high is half as large at 50%, and as large in one resized to that", async ({ board }) => {
  const low = { text: "Gain", font: "sans" };
  await open(board, rect("scaled", 400, 300, 100, 44, low), rect("resized", 600, 300, 100, 44, low));
  const shown = async (id: string) => (await board.textSize(id))!.size;
  const before = await shown("scaled");
  await board.click(...(await onPage(board, 420, 300)));
  expect(await board.selection()).toEqual(["scaled"]);
  await scaleTo(board, 50);
  expect(await get(board, "scaled")).toMatchObject({ w: 50, h: 22, textSize: 12 });
  expect((await shown("scaled")) / before).toBeCloseTo(0.5, 2);
  await board.press("Escape");
  await board.click(...(await onPage(board, 620, 300)));
  expect(await board.selection()).toEqual(["resized"]);
  // Without Alt, so its text size stays.
  await grab(board, 700, 344);
  await board.page.keyboard.down("Control");
  await pull(board, 700, 344, -50, -22);
  await board.page.mouse.up();
  await board.page.keyboard.up("Control");
  const resized = await get(board, "resized");
  expect(resized).not.toHaveProperty("textSize");
  expect(resized.w).toBeCloseTo(50, 0);
  expect(resized.h).toBeCloseTo(22, 0);
  expect(await shown("resized")).toBeCloseTo(await shown("scaled"), 1);
});

test("Undo a scaling: one Ctrl+Z for two rectangles", async ({ board }) => {
  const both = [rect("a", 400, 300, 100, 100), rect("b", 600, 300, 100, 100, { width: 6 })];
  await open(board, ...both);
  await board.press("Control+a");
  await scaleTo(board, 200);
  expect(await get(board, "b")).toMatchObject({ w: 200, width: 12 });
  await board.press("Control+z");
  expect(await get(board, "a")).toMatchObject({ x: 400, y: 300, w: 100, h: 100, width: 2 });
  expect(await get(board, "b")).toMatchObject({ x: 600, y: 300, w: 100, h: 100, width: 6 });
  await expect(board.history("Undo")).toBeDisabled();
});

test("Scale with the arrow keys: a step of 1, with Shift 10, shown at once @regression", async ({ board, page }) => {
  await open(board, rect("a", 500, 400, 100, 100));
  await board.press("Control+a");
  const percent = (await openScale(board)).getByLabel("Percent");
  await page.keyboard.press("ArrowUp");
  await expect(percent).toHaveValue("101");
  for (let i = 0; i < 10; i++) await page.keyboard.press("Shift+ArrowUp");
  await expect(percent).toHaveValue("201");
  const edge = await onPage(board, 449.5, 420);
  await expect.poll(() => board.ink(...edge)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  expect(await get(board, "a")).toMatchObject({ w: 100 });
});

test("Scale something faded: the opacity stays, in the preview too @regression", async ({ board, page }) => {
  await open(board, rect("a", 500, 400, 100, 100, { fill: "#e03131", opacity: 0.5 }));
  await board.press("Control+a");
  const [inside, beside] = [await onPage(board, 530, 430), await onPage(board, 470, 420)];
  const faded = await board.colorAt(...inside);
  await openScale(board);
  await page.keyboard.type("200");
  await expect.poll(() => board.colorAt(...beside)).toBe(faded);
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await get(board, "a")).w).toBe(200);
  expect(await get(board, "a")).toMatchObject({ width: 4, opacity: 0.5 });
  await expect.poll(() => board.colorAt(...beside)).toBe(faded);
});
