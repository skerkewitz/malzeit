// Rotating images, by the handle, by 90° and by a typed angle, and what a rotated image is to everything else
// (move-and-resize spec, "What can be rotated" and the requirements after it; ADR-6J3VPXSA; issue #162).
// The screenshot takes the box from (200, 200) to (600, 500), with a blue bar 20 high along its top and a grey one 80 wide
// down its left; its middle is (400, 350).
import { readFile } from "node:fs/promises";
import { type Board, expect, test } from "./fixtures";
import { openFile } from "./files";
import { encodePoints } from "../src/engine/strokes";
import { images, pastePicture, type ImageObject } from "./pictures";

type Point = [number, number];
interface Rotated extends ImageObject {
  angle?: number;
  crop?: { x: number; y: number; w: number; h: number };
}

const BLUE = "#1971c2";
const GREY = "#e9ecef";
/** The rotate handle of the upright screenshot, above its frame. */
const HANDLE: Point = [400, 176];
const LOOK = { color: "#1e1e1e", width: 2 };

async function screenshot(board: Board): Promise<void> {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await expect.poll(() => board.colorAt(210, 205)).toBe(BLUE);
}

const image = async (board: Board, at = 0): Promise<Rotated> => (await images(board))[at] as Rotated;
const angle = async (board: Board, at = 0) => (await image(board, at)).angle ?? 0;

/** Where what lies at `p` on the upright screenshot is after a turn by `degrees`. */
function turned([x, y]: Point, degrees: number, [cx, cy]: Point = [400, 350]): Point {
  const a = (degrees * Math.PI) / 180;
  return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
}

/** Presses at `from` and moves to `to` without a release. */
async function hold(board: Board, from: Point, to: Point): Promise<void> {
  await board.page.mouse.move(...from);
  await board.page.mouse.down();
  await board.page.mouse.move(...to, { steps: 6 });
  await board.frame();
}

async function type(board: Board, field: "Angle" | "Width", value: number): Promise<void> {
  await (await board.placeField(field)).fill(String(value));
  await (await board.placeField(field)).press("Enter");
}

/** Puts `objects` beside the screenshot on the board. */
async function add(board: Board, ...objects: object[]): Promise<void> {
  const [download] = await Promise.all([board.page.waitForEvent("download"), board.press("Control+s")]);
  const saved = JSON.parse(await readFile((await download.path())!, "utf8"));
  const [{ id }] = saved.objects;
  const linked = JSON.parse(JSON.stringify(objects).replaceAll("THE IMAGE", id));
  await openFile(board, "b.malzeit", JSON.stringify({ ...saved, objects: [...saved.objects, ...linked] }));
  await expect.poll(async () => (await board.objects()).length).toBe(1 + objects.length);
  await board.press("v");
}

/** The place on the page of (x, y) of the board, which opening a file can move. */
async function onPage(board: Board, x: number, y: number): Promise<Point> {
  const v = await board.view();
  return [(x - v.x) * v.zoom, (y - v.y) * v.zoom];
}

/** The place on the page of `p` as it lies on the screenshot in its first place. */
async function onImage(board: Board, p: Point): Promise<Point> {
  const o = await image(board);
  return onPage(board, o.x + p[0] - 200, o.y + p[1] - 200);
}

const more = async (board: Board, name: string) => {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  return board.page.getByRole("menuitem", { name });
};

test.describe("The rotate handle", () => {
  test("Rotate freely: the image follows the pointer about its middle, as one change", async ({ board }) => {
    await screenshot(board);
    const before = await image(board);
    await hold(board, HANDLE, turned(HANDLE, 100));
    await expect(board.inspectorRow("Position and size")).toHaveAttribute("aria-label", new RegExp(`, ${await angle(board)}°$`));
    await board.page.mouse.up();
    expect(await angle(board)).toBeCloseTo(100, 0);
    expect(await image(board)).toMatchObject({ x: before.x, y: before.y, w: 400, h: 300 });
    await expect.poll(async () => board.colorAt(...turned([300, 208], await angle(board)))).toBe(BLUE);
    await board.press("Control+z");
    expect(await image(board)).toEqual(before);
  });

  test("Steps of 15 degrees; Rotate an image: Shift goes to multiples of 15°, and the hint bar names it", async ({ board, page }) => {
    await screenshot(board);
    await type(board, "Angle", 7);
    await page.keyboard.down("Shift");
    await hold(board, turned(HANDLE, 7), turned(HANDLE, 40));
    expect(await angle(board)).toBe(45);
    const hints = page.getByText("steps of 15°");
    await expect(hints).toBeVisible();
    await page.mouse.move(...turned(HANDLE, 62));
    await expect.poll(() => angle(board)).toBe(60);
    await page.mouse.up();
    await page.keyboard.up("Shift");
    await expect(hints).toBeHidden();
  });

  test("Rotate two images: they turn as a whole", async ({ board, page }) => {
    await pastePicture(board, "screenshot", 200, 200, 350, 350);
    await images(board);
    await pastePicture(board, "photo", 200, 200, 550, 350);
    await images(board, 2);
    await board.press("Control+a");
    const [a, b] = (await images(board, 2)) as Rotated[];
    const middle: Point = [(a.x + b.x + b.w) / 2, a.y + a.h / 2];
    const handle: Point = [middle[0], Math.min(a.y, b.y) - 24];
    await page.keyboard.down("Shift");
    await hold(board, handle, turned(handle, 90, middle));
    await page.mouse.up();
    await page.keyboard.up("Shift");
    const [c, d] = (await images(board, 2)) as Rotated[];
    expect([c.angle, d.angle]).toEqual([90, 90]);
    expect(c.x + c.w / 2).toBeCloseTo(d.x + d.w / 2, 3);
    expect(d.y - c.y).toBeCloseTo(b.x - a.x, 3);
  });

  test("Escape during a rotation: the image lies as before and there is nothing to undo", async ({ board }) => {
    await screenshot(board);
    const [before, changes, selection] = [await image(board), await board.boardChanges(), await board.selection()];
    await hold(board, HANDLE, [600, 350]);
    expect(await angle(board)).toBeGreaterThan(80);
    await board.press("Escape");
    expect(await image(board)).toEqual(before);
    await board.page.mouse.up();
    expect(await image(board)).toEqual(before);
    expect(await board.boardChanges()).toBe(changes);
    expect(await board.selection()).toEqual(selection);
  });

  test("A note stays upright: with a note selected too nothing can be rotated", async ({ board }) => {
    await screenshot(board);
    await add(board, { id: "n", type: "note", x: 700, y: 200, w: 100, h: 100, text: "", color: "#ffec99" });
    await board.press("Control+a");
    await board.press("Shift+R");
    expect(await angle(board)).toBe(0);
    await expect(await more(board, "Rotate")).toHaveCount(0);
  });

  test("A stroke on a photo: it turns with it", async ({ board }) => {
    await screenshot(board);
    await add(board, { id: "s", type: "stroke", points: encodePoints([300, 250, 320, 250]), color: "#e03131", width: 6 });
    const o = await image(board);
    await board.press("Control+a");
    await board.press("Shift+R");
    const stroke = (await board.objects()).find((s) => s.id === "s") as unknown as { points: number[] };
    const [x, y] = turned([300, 250], 90, [o.x + 200, o.y + 150]);
    expect(stroke.points[0]).toBeCloseTo(x, 0);
    expect(stroke.points[1]).toBeCloseTo(y, 0);
  });
});

test.describe("Rotate right and Rotate left", () => {
  test("Rotate right; Four turns: the keys turn by 90° about the middle", async ({ board }) => {
    await screenshot(board);
    const before = await image(board);
    await board.press("Shift+R");
    expect(await image(board)).toEqual({ ...before, angle: 90 });
    // The blue bar is at the right of the place from (250, 150) to (550, 550).
    await expect.poll(() => board.colorAt(542, 300)).toBe(BLUE);
    expect(await board.colorAt(400, 170)).toBe(GREY);
    for (let i = 0; i < 3; i++) await board.press("Shift+R");
    expect(await image(board)).toEqual(before);
    await board.press("Shift+R");
    await board.press("Shift+L");
    expect(await image(board)).toEqual(before);
  });

  test("Rotate from the menu: right, and left again", async ({ board }) => {
    await screenshot(board);
    await (await more(board, "Rotate right")).click();
    expect(await angle(board)).toBe(90);
    await (await more(board, "Rotate left")).click();
    expect(await angle(board)).toBe(0);
  });

  test("Clear of the rotate handle: the quick bar is above it", async ({ board }) => {
    await screenshot(board);
    const bar = (await board.quickBar().boundingBox())!;
    expect(bar.y + bar.height).toBeLessThan(HANDLE[1] - 5);
  });
});

test.describe("The angle in the inspector", () => {
  test("Type an angle; More than a whole turn: the image turns about its middle, whole turns do not count", async ({ board }) => {
    await screenshot(board);
    const before = await image(board);
    await type(board, "Angle", 30);
    expect(await image(board)).toEqual({ ...before, angle: 30 });
    await expect.poll(() => board.colorAt(...turned([300, 208], 30))).toBe(BLUE);
    await type(board, "Angle", 450);
    await expect(await board.placeField("Angle")).toHaveValue("90");
    await type(board, "Angle", -90);
    await expect(await board.placeField("Angle")).toHaveValue("270");
    for (let i = 0; i < 3; i++) await board.history("Undo").click();
    expect(await image(board)).toEqual(before);
  });

  test("No angle for a note", async ({ board }) => {
    await board.press("n");
    await board.click(400, 350);
    await expect(board.noteField()).toBeFocused();
    await board.press("a");
    await board.press("Escape");
    await board.press("v");
    await board.click(400, 350);
    await expect(await board.placeField("Width")).toBeVisible();
    await expect(await board.placeField("Angle")).toHaveCount(0);
  });

  test("Type the width of a rotated image; The size of an image on its side: its own sides, and those on the board", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    await type(board, "Angle", 30);
    const corner = turned([200, 200], 30);
    await type(board, "Width", 500);
    const o = await image(board);
    expect(o).toMatchObject({ w: 500, h: 300, angle: 30 });
    const now = turned([o.x, o.y], 30, [o.x + 250, o.y + 150]);
    expect(now[0]).toBeCloseTo(corner[0], 3);
    expect(now[1]).toBeCloseTo(corner[1], 3);
    await board.press("Control+z");
    await type(board, "Angle", 90);
    await expect(await board.placeField("Width")).toHaveValue("300");
    await expect(await board.placeField("Height")).toHaveValue("400");
  });
});

test.describe("A rotated image and everything else", () => {
  test("A corner beside a rotated image: a click there selects nothing, one on the image does; and it moves", async ({ board }) => {
    await screenshot(board);
    await type(board, "Angle", 45);
    await board.press("Escape");
    // Inside the box around it, from (153, 103) to (647, 597), but beside it.
    await board.click(180, 130);
    expect(await board.selection()).toEqual([]);
    await board.click(400, 350);
    expect(await board.selection()).toHaveLength(1);
    const before = await image(board);
    await board.page.keyboard.down("Control");
    await board.drag([[400, 350], [450, 380]]);
    await board.page.keyboard.up("Control");
    expect(await image(board)).toEqual({ ...before, x: before.x + 50, y: before.y + 30 });
  });

  test("Lasso around a rotated image: around the box it is selected, through its corner not", async ({ board }) => {
    await screenshot(board);
    await type(board, "Angle", 45);
    await board.press("Escape");
    await board.button("Lasso").click();
    const loop = (r: number): Point[] => [[400 - r, 350 - r], [400 + r, 350 - r], [400 + r, 350 + r], [400 - r, 350 + r], [400 - r, 350 - r]];
    await board.drag(loop(235));
    expect(await board.selection()).toEqual([]);
    await board.button("Lasso").click();
    await board.drag(loop(255));
    expect(await board.selection()).toHaveLength(1);
  });

  test("Erase a rotated image: only on the image itself", async ({ board }) => {
    await screenshot(board);
    await type(board, "Angle", 45);
    await board.press("e");
    await board.click(180, 130);
    expect(await board.objects()).toHaveLength(1);
    await board.press("e");
    await board.click(400, 350);
    expect(await board.objects()).toHaveLength(0);
  });

  test("Along its own sides: a corner is dragged along the lower side", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    await type(board, "Angle", 30);
    const [from, to] = [turned([604, 504], 30), turned([664, 504], 30)];
    await board.drag([from, to]);
    const o = await image(board);
    expect(o.w).toBeCloseTo(460, 0);
    expect(o.h).toBeCloseTo(300, 0);
    expect(o.angle).toBe(30);
    const [x, y] = turned([o.x, o.y], 30, [o.x + o.w / 2, o.y + o.h / 2]);
    expect(x).toBeCloseTo(turned([200, 200], 30)[0], 3);
    expect(y).toBeCloseTo(turned([200, 200], 30)[1], 3);
  });

  test("Resize an image on its side: down makes it higher on the board", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    await board.press("Shift+R");
    await board.page.keyboard.down("Control");
    await board.drag([[554, 554], [554, 604]]);
    await board.page.keyboard.up("Control");
    await expect(await board.placeField("Width")).toHaveValue("300");
    await expect(await board.placeField("Height")).toHaveValue("450");
  });

  test("One at an angle among others: the selection keeps its proportions", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    await type(board, "Angle", 30);
    await add(board, { id: "c", type: "connector", x1: 700, y1: 300, x2: 750, y2: 400, ...LOOK });
    await board.press("Control+a");
    const [w, h] = [Number(await (await board.placeField("Width")).inputValue()), Number(await (await board.placeField("Height")).inputValue())];
    await type(board, "Width", 2 * w);
    expect(Number(await (await board.placeField("Height")).inputValue())).toBeCloseTo(2 * h, 0);
    expect(await image(board)).toMatchObject({ angle: 30 });
  });

  test("Rotate a connected image; An elbow from a rotated image: ends keep their place on it", async ({ board }) => {
    await screenshot(board);
    await add(
      board,
      { id: "c", type: "connector", x1: 800, y1: 350, x2: 600, y2: 350, ...LOOK, endHead: "arrow", end: { id: "THE IMAGE", fx: 1, fy: 0.5 } },
      { id: "e", type: "connector", x1: 600, y1: 350, x2: 900, y2: 700, ...LOOK, route: "elbow", start: { id: "THE IMAGE", fx: 1, fy: 0.5 } },
    );
    await board.click(...(await onImage(board, [400, 350])));
    await board.press("Shift+R");
    const o = await image(board);
    const [cx, cy] = [o.x + 200, o.y + 150];
    const get = async (id: string) => (await board.objects()).find((x) => x.id === id);
    await expect.poll(() => get("c")).toMatchObject({ x2: cx, y2: cy + 200 });
    await type(board, "Angle", 60);
    const [x, y] = turned([cx + 200, cy], 60, [cx, cy]);
    const elbow = (await get("e")) as unknown as { x1: number; y1: number };
    expect(elbow.x1).toBeCloseTo(x, 3);
    // Straight down from there, and nothing to the right of it.
    await board.press("Escape");
    const [px, py] = await onPage(board, x, y);
    await expect.poll(() => board.ink(px, py + 12, 2)).toBeGreaterThan(0);
    expect(await board.ink(px + 20, py + 4, 3)).toBe(0);
  });

  test("Crop a rotated image: the picture follows the pointer on the board", async ({ board }) => {
    await screenshot(board);
    await board.press("Shift+R");
    await board.quickBar().getByRole("button", { name: "Crop", exact: true }).click();
    const before = await image(board);
    await board.drag([[400, 350], [400, 380]]);
    await board.press("Enter");
    const o = await image(board);
    // Down on the board is to the right in the image.
    expect(o).toMatchObject({ x: before.x, y: before.y, w: 400, h: 300, angle: 90 });
    expect(o.crop!.x).toBeCloseTo(30, 3);
    expect(o.crop!.y).toBeCloseTo(0, 3);
    await expect.poll(() => board.colorAt(400, 200)).toBe(GREY);
    expect(await board.colorAt(400, 165)).not.toBe(GREY);
  });

  test("The mode of a rotated image: Fit shows the whole picture on its side", async ({ board }) => {
    await screenshot(board);
    await (await board.keepProportions()).click();
    await type(board, "Width", 600);
    await board.press("Shift+R");
    await board.inspector().getByRole("group", { name: "Mode" }).getByRole("button", { name: "Fit", exact: true }).click();
    // The box is 300 wide and 600 high about (500, 350); the picture 400 high in the middle, its bar at the right.
    await board.press("Escape");
    await expect.poll(() => board.colorAt(642, 300)).toBe(BLUE);
    expect(await board.colorAt(642, 100)).not.toBe(BLUE);
  });

  test("Export a rotated image: the SVG has it on its side", async ({ board, page }) => {
    await screenshot(board);
    await board.press("Shift+R");
    await page.keyboard.press("Control+Shift+E");
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
    const svg = await readFile((await file.path())!, "utf8");
    const [w, h] = ["width", "height"].map((side) => Number(new RegExp(`<svg[^>]* ${side}="([0-9.]+)"`).exec(svg)![1]));
    expect(h - w).toBeCloseTo(100, 0);
    expect(svg).toContain('transform="rotate(90 ');
  });

  test("A rotated image comes back: from a file, in the same place", async ({ board }) => {
    await screenshot(board);
    await type(board, "Angle", 30);
    const before = await image(board);
    await add(board, { id: "s", type: "stroke", points: encodePoints([0, 0, 5, 5]), ...LOOK });
    expect(await image(board)).toEqual(before);
  });

  test("goes into a frame by its middle, also when it was turned there @regression", async ({ board }) => {
    await screenshot(board);
    await type(board, "Angle", 45);
    await add(board, { id: "f", type: "frame", x: 800, y: 150, w: 500, h: 400, name: "Frame 1" });
    await board.click(...(await onImage(board, [400, 350])));
    await type(board, "Angle", 60);
    expect(await image(board)).not.toHaveProperty("frame");
    await (await board.placeField("X")).fill("810");
    await (await board.placeField("X")).press("Enter");
    expect(await image(board)).toMatchObject({ frame: "f", angle: 60 });
  });
});
