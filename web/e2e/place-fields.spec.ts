// The position and size of the selection in the inspector, and the lock for its proportions (inspector spec,
// "Position and size" and the requirements after it; issue #406).
import { type Board, expect, test } from "./fixtures";
import { openFile } from "./files";
import { ZOOM_SPEED } from "../src/engine/camera";

const LOOK = { color: "#1e1e1e", width: 2 };
const rect = (id: string, x: number, y: number, w: number, h: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y, w, h, ...LOOK, ...more });
const line = (id: string, x1: number, y1: number, x2: number, y2: number, more: object = {}) => ({ id, type: "connector", x1, y1, x2, y2, ...LOOK, ...more });
const FRAME = { id: "f", type: "frame", x: 100, y: 200, w: 300, h: 300, name: "Frame 1" };
const TEXT = { id: "t", type: "text", x: 200, y: 300, text: "several words that wrap", size: 24, color: "#1e1e1e" };

type Fields = Record<string, number>;
const get = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as unknown as Fields;

/** Opens a board with `objects`, with Select. */
async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 19, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
}

/** Where (x, y) of the board is on the page. */
async function onPage(board: Board, x: number, y: number): Promise<[number, number]> {
  const v = await board.view();
  return [(x - v.x) * v.zoom, (y - v.y) * v.zoom];
}

/** Selects what is at each of `points` of the board. */
async function pick(board: Board, ...points: [number, number][]): Promise<void> {
  await board.deselect();
  await board.page.keyboard.down("Shift");
  for (const [x, y] of points) await board.click(...(await onPage(board, x, y)));
  await board.page.keyboard.up("Shift");
}

/** The row shows them, also during a drag. */
async function shows(board: Board, x: string, y: string, w: string, h: string): Promise<void> {
  await expect(board.inspectorRow("Position and size")).toHaveAttribute("aria-label", `Position and size: X ${x}, Y ${y}, W ${w}, H ${h}`);
}

async function type(board: Board, field: "X" | "Y" | "Width" | "Height", value: number): Promise<void> {
  await (await board.placeField(field)).fill(String(value));
  await (await board.placeField(field)).press("Enter");
}

test("Read the position and size: the corner and the size of a rectangle", async ({ board }) => {
  await open(board, rect("a", 650, 200, 200, 100));
  await pick(board, [700, 200]);
  await shows(board, "650", "200", "200", "100");
  for (const [name, value] of [["X", "650"], ["Y", "200"], ["Width", "200"], ["Height", "100"]] as const) await expect(await board.placeField(name)).toHaveValue(value);
  // Reading is no change.
  expect(await get(board, "a")).toMatchObject({ x: 650, y: 200, w: 200, h: 100 });
  await expect(board.history("Undo")).toBeDisabled();
});

test("The fields follow a drag: before the release", async ({ board, page }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  const [x, y] = await onPage(board, 350, 200);
  await page.mouse.move(x, y);
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.mouse.move(x + 50, y, { steps: 3 });
  await shows(board, "350", "200", "200", "100");
  await page.mouse.up();
  await page.keyboard.up("Control");
  await shows(board, "350", "200", "200", "100");
});

test("Type an exact size: only the width changes, and one Ctrl+Z takes it back", async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  await type(board, "Width", 320);
  expect(await get(board, "a")).toMatchObject({ x: 300, y: 200, w: 320, h: 100 });
  await shows(board, "300", "200", "320", "100");
  await board.press("Control+z");
  expect(await get(board, "a")).toMatchObject({ x: 300, y: 200, w: 200, h: 100 });
  await shows(board, "300", "200", "200", "100");
  await expect(board.history("Undo")).toBeDisabled();
});

test("Type a position: it does not snap to an edge close by", async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100), rect("b", 403, 400, 200, 100));
  await pick(board, [350, 200]);
  await type(board, "X", 400);
  await type(board, "Y", -40.5);
  expect(await get(board, "a")).toMatchObject({ x: 400, y: -40.5, w: 200, h: 100 });
  await expect(await board.placeField("Y")).toHaveValue("-40.5");
});

test("The shown value again: it changes nothing and is no step in the history", async ({ board }) => {
  await open(board, rect("a", 300, 200, 100.04, 100));
  await pick(board, [350, 200]);
  await expect(await board.placeField("Width")).toHaveValue("100");
  await type(board, "Width", 100);
  expect(await get(board, "a")).toMatchObject({ w: 100.04 });
  await expect(board.history("Undo")).toBeDisabled();
});

test("Too small a size: it becomes 1, and the field shows that", async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  for (const value of [0.2, 0]) {
    await type(board, "Width", value);
    await shows(board, "300", "200", "1", "100");
    expect((await get(board, "a")).w).toBeCloseTo(1, 9);
    await board.press("Control+z");
    await shows(board, "300", "200", "200", "100");
  }
});

/** Zooms to `zoom` about the point (300, 200) of the board. */
async function zoomTo(board: Board, zoom: number): Promise<void> {
  await board.page.mouse.move(...(await onPage(board, 300, 200)));
  await board.page.keyboard.down("Control");
  // Playwright's wheel counts device pixels: with two of them to a pixel of the page, half of each turn arrives.
  const ratio = await board.page.evaluate(() => devicePixelRatio);
  // The app takes no more than 200 pixels of one event, and the browser can make one event of several turns.
  for (let at = (await board.view()).zoom; Math.abs(at - zoom) > 1e-6; ) {
    const pixels = -Math.log(zoom / at) / ZOOM_SPEED;
    await board.page.mouse.wheel(0, ratio * Math.max(-150, Math.min(150, pixels)));
    const before = at;
    await expect.poll(async () => (at = (await board.view()).zoom)).not.toBe(before);
  }
  await board.page.keyboard.up("Control");
}

for (const [what, ids, points, w, h] of [
  ["a shape", ["a"], [[350, 200]], "200", "100"],
  ["a mixed selection", ["a", "l", "n"], [[350, 200], [650, 250], [500, 425]], "400", "250"],
] as [string, string[], [number, number][], string, string][]) {
  test(`The same size at every zoom: 3 is 3 at 25, 100 and 400 percent, for ${what}`, async ({ board }) => {
    const note = { id: "n", type: "note", x: 600, y: 200, w: 100, h: 100, text: "", color: "#ffec99" };
    await open(board, rect("a", 300, 200, 200, 100), note, line("l", 300, 400, 700, 450));
    await pick(board, ...points);
    expect((await board.selection()).sort()).toEqual(ids);
    for (const zoom of [0.25, 1, 4]) {
      await zoomTo(board, zoom);
      for (const value of [3, 1]) {
        await type(board, "Width", value);
        await shows(board, "300", "200", String(value), h);
        await type(board, "Height", value);
        await shows(board, "300", "200", String(value), String(value));
        await board.press("Control+z");
        await board.press("Control+z");
        await shows(board, "300", "200", w, h);
      }
    }
  });
}

test("A height the text does not fit in: the shape stays as tall as its text, and the field says so", async ({ board }) => {
  await open(board, rect("a", 300, 200, 120, 400, { text: "one two three four five six seven", fit: "grow" }));
  await pick(board, [350, 200]);
  await type(board, "Height", 20);
  const { h } = await get(board, "a");
  expect(h).toBeGreaterThan(60);
  expect(h).toBeLessThan(400);
  await expect(await board.placeField("Height")).toHaveValue(String(Math.round(h * 10) / 10));
  // The height is what the text needs already: the field goes back to it, and nothing changes.
  const changes = await board.boardChanges();
  await type(board, "Height", 30);
  await expect(await board.placeField("Height")).toHaveValue(String(Math.round(h * 10) / 10));
  expect((await get(board, "a")).h).toBe(h);
  await board.press("Control+z");
  expect((await get(board, "a")).h).toBe(400);
  expect(await board.boardChanges()).toBeGreaterThan(changes);
});

test("An object in a frame: X and Y count from the frame, which a tint shows and the tooltip names", async ({ board }) => {
  await open(board, FRAME, rect("a", 140, 260, 120, 80, { frame: "f" }), rect("b", 600, 260, 120, 80));
  await pick(board, [600, 300]);
  const plain = await (await board.placeField("X")).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await board.tip(await board.placeField("X"))).toBe("X From the board's origin");
  await pick(board, [160, 260]);
  await shows(board, "40", "60", "120", "80");
  for (const name of ["X", "Y"] as const) {
    await expect(await board.placeField(name)).not.toHaveCSS("background-color", plain);
    expect(await board.tip(await board.placeField(name))).toBe(`${name} From the top left corner of Frame 1`);
  }
  await expect(await board.placeField("Width")).toHaveCSS("background-color", plain);
  await type(board, "X", 50);
  expect(await get(board, "a")).toMatchObject({ x: 150, y: 260, frame: "f" });
});

test("The frame moves: what it holds goes along and has the same X and Y", async ({ board }) => {
  await open(board, FRAME, rect("a", 140, 260, 120, 80, { frame: "f" }));
  await pick(board, [100, 300]);
  await shows(board, "100", "200", "300", "300");
  await type(board, "X", 130);
  expect(await get(board, "f")).toMatchObject({ x: 130, y: 200 });
  expect(await get(board, "a")).toMatchObject({ x: 170, y: 260 });
  await pick(board, [200, 260]);
  await shows(board, "40", "60", "120", "80");
});

test("Out of the frame: X and Y count from the origin again", async ({ board }) => {
  await open(board, FRAME, rect("a", 140, 260, 120, 80, { frame: "f" }), rect("far", 700, 600, 50, 50));
  await pick(board, [160, 260]);
  const tint = await (await board.placeField("X")).evaluate((el) => getComputedStyle(el).backgroundColor);
  const [x, y] = await onPage(board, 160, 260);
  await board.page.keyboard.down("Control");
  await board.drag([[x, y], [x + 400, y]]);
  await board.page.keyboard.up("Control");
  expect(await get(board, "a")).not.toHaveProperty("frame");
  await shows(board, "540", "260", "120", "80");
  await expect(await board.placeField("X")).not.toHaveCSS("background-color", tint);
});

test("One in the frame and one outside: X and Y count from the origin", async ({ board }) => {
  await open(board, FRAME, rect("a", 140, 260, 120, 80, { frame: "f" }), rect("b", 600, 300, 120, 80));
  await pick(board, [160, 260], [620, 300]);
  await shows(board, "140", "260", "580", "120");
  expect(await board.tip(await board.placeField("X"))).toBe("X From the board's origin");
});

test("Scale two rectangles: each and the gap between them", async ({ board }) => {
  await open(board, rect("a", 200, 200, 100, 100), rect("b", 500, 200, 100, 100));
  await pick(board, [250, 200], [550, 200]);
  await shows(board, "200", "200", "400", "100");
  await type(board, "Width", 200);
  expect(await get(board, "a")).toMatchObject({ x: 200, w: 50, h: 100 });
  expect(await get(board, "b")).toMatchObject({ x: 350, w: 50, h: 100 });
});

test("Move what an arrow sticks to: its end goes along, as one change", async ({ board }) => {
  await open(board, rect("a", 200, 200, 100, 100), line("l", 300, 250, 600, 250, { start: { id: "a", fx: 1, fy: 0.5 } }));
  await pick(board, [250, 200]);
  await type(board, "Y", 300);
  expect(await get(board, "l")).toMatchObject({ x1: 300, y1: 350, x2: 600, y2: 250, start: { id: "a" } });
  await board.press("Control+z");
  expect(await get(board, "l")).toMatchObject({ y1: 250 });
  expect(await get(board, "a")).toMatchObject({ y: 200 });
});

test("The width of a text by its field: its lines wrap, and its size stays", async ({ board }) => {
  await open(board, TEXT);
  await pick(board, [210, 315]);
  const [w, h] = [Number(await (await board.placeField("Width")).inputValue()), Number(await (await board.placeField("Height")).inputValue())];
  await type(board, "Width", Math.round(w / 2));
  expect(await get(board, "t")).toMatchObject({ x: 200, w: Math.round(w / 2), size: 24 });
  await expect.poll(async () => Number(await (await board.placeField("Height")).inputValue())).toBeGreaterThan(h);
});

test("The height of a text: it scales the text", async ({ board }) => {
  await open(board, TEXT);
  await pick(board, [210, 315]);
  await type(board, "Height", 2 * Number(await (await board.placeField("Height")).inputValue()));
  const text = await get(board, "t");
  expect(text.size).toBeCloseTo(48, 6);
  expect(text).not.toHaveProperty("w");
});

test("A stuck arrow: the fields show its box and take nothing", async ({ board }) => {
  await open(board, rect("a", 200, 200, 100, 100), line("l", 300, 250, 600, 350, { start: { id: "a", fx: 1, fy: 0.5 } }));
  await pick(board, [450, 300]);
  expect(await board.selection()).toEqual(["l"]);
  await expect(await board.placeField("Width")).toHaveValue("300");
  for (const name of ["X", "Y", "Width", "Height"] as const) await expect(await board.placeField(name)).not.toBeEditable();
  expect(await board.tip(await board.placeField("Height"))).toBe("Height Not to be typed, as an end sticks to an object");
  await expect(await board.keepProportions()).toHaveCount(0);
});

test("A horizontal line: its height is 0 and cannot be typed", async ({ board }) => {
  await open(board, line("l", 200, 300, 500, 300));
  await pick(board, [350, 300]);
  await shows(board, "200", "300", "300", "0");
  await expect(await board.placeField("Height")).not.toBeEditable();
  for (const name of ["X", "Y", "Width"] as const) await expect(await board.placeField(name)).toBeEditable();
  await type(board, "Width", 100);
  expect(await get(board, "l")).toMatchObject({ x1: 200, x2: 300, y1: 300, y2: 300 });
});

test("Position and size of a locked object: to read only, without a lock for the proportions", async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100, { locked: true }));
  await pick(board);
  await board.click(...(await onPage(board, 350, 200)));
  expect(await board.selection()).toEqual(["a"]);
  await shows(board, "300", "200", "200", "100");
  for (const name of ["X", "Y", "Width", "Height"] as const) await expect(await board.placeField(name)).not.toBeEditable();
  await expect(await board.keepProportions()).toHaveCount(0);
});

test("Type a width with the lock on: the height follows, and the other way round", async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  await (await board.keepProportions()).click();
  await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "true");
  await type(board, "Width", 300);
  await shows(board, "300", "200", "300", "150");
  await type(board, "Height", 50);
  await shows(board, "300", "200", "100", "50");
});

test("The other side at the smallest size: it holds the typed one, and the ratio stays", async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100, { keepRatio: true }));
  await pick(board, [350, 200]);
  await type(board, "Width", 1);
  await shows(board, "300", "200", "2", "1");
  await type(board, "Width", 200);
  await shows(board, "300", "200", "200", "100");
});

test("Move something tiny; Make something tiny larger: by its middle and by its handle", async ({ board, page }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  await type(board, "Width", 1);
  await type(board, "Height", 1);
  await shows(board, "300", "200", "1", "1");
  // It can be picked again, too.
  await pick(board);
  expect(await board.selection()).toEqual([]);
  await board.click(...(await onPage(board, 300.5, 200.5)));
  expect(await board.selection()).toEqual(["a"]);
  await page.keyboard.down("Control");
  await board.drag([await onPage(board, 300.5, 200.5), await onPage(board, 400.5, 250.5)]);
  await shows(board, "400", "250", "1", "1");
  // The handle is 4 pixels outside the corner at (401, 251).
  await board.drag([await onPage(board, 405, 255), await onPage(board, 408, 315)]);
  await page.keyboard.up("Control");
  await shows(board, "400", "250", "4", "61");
});

test("The lock of a text: on, and not to be switched", async ({ board }) => {
  await open(board, TEXT);
  await pick(board, [210, 315]);
  await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "true");
  await expect(await board.keepProportions()).toBeDisabled();
});

test("a value typed before a press on another object goes to the first, and Escape drops one", { tag: "@regression" }, async ({ board }) => {
  await open(board, rect("a", 200, 200, 100, 100), rect("b", 500, 200, 100, 100));
  await pick(board, [250, 200]);
  await (await board.placeField("X")).fill("150");
  await board.click(...(await onPage(board, 550, 200)));
  expect(await board.selection()).toEqual(["b"]);
  expect((await get(board, "a")).x).toBe(150);
  await expect(await board.placeField("X")).toHaveValue("500");
  await (await board.placeField("X")).fill("0");
  await (await board.placeField("X")).press("Escape");
  await expect(await board.placeField("X")).toHaveValue("500");
  expect((await get(board, "b")).x).toBe(500);
});

test("a size typed while an image is cropped ends the cropping", { tag: "@regression" }, async ({ board }) => {
  await open(board, rect("a", 200, 200, 100, 100));
  const { pastePicture, images } = await import("./pictures");
  await pastePicture(board, "screenshot", 800, 600, 600, 450);
  await images(board);
  await board.press("Enter");
  await expect(board.quickBar().getByRole("button", { name: "Reset" })).toBeVisible();
  await type(board, "Width", 200);
  await expect(board.quickBar().getByRole("button", { name: "Reset" })).toHaveCount(0);
  expect((await images(board))[0]).toMatchObject({ w: 200, h: 150 });
});

test("Escape gives up a move and a resize, and the fields show the values from before", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, FRAME, rect("a", 140, 260, 120, 80, { frame: "f" }), rect("far", 700, 600, 50, 50));
  await pick(board, [160, 260]);
  await shows(board, "40", "60", "120", "80");
  await page.keyboard.down("Control");
  // Out of the frame, where X and Y count from the origin.
  await page.mouse.move(...(await onPage(board, 160, 260)));
  await page.mouse.down();
  await page.mouse.move(...(await onPage(board, 560, 260)), { steps: 3 });
  await shows(board, "540", "260", "120", "80");
  await page.keyboard.press("Escape");
  await shows(board, "40", "60", "120", "80");
  await page.mouse.up();
  await shows(board, "40", "60", "120", "80");
  expect(await board.tip(await board.placeField("X"))).toBe("X From the top left corner of Frame 1");
  // The handle is 4 pixels outside the corner.
  await page.mouse.move(...(await onPage(board, 264, 344)));
  await page.mouse.down();
  await page.mouse.move(...(await onPage(board, 324, 364)), { steps: 3 });
  await shows(board, "40", "60", "180", "100");
  await page.keyboard.press("Escape");
  await shows(board, "40", "60", "120", "80");
  await page.mouse.up();
  await page.keyboard.up("Control");
  expect(await board.selection()).toEqual(["a"]);
  expect(await get(board, "a")).toMatchObject({ x: 140, y: 260, w: 120, h: 80, frame: "f" });
  await expect(board.history("Undo")).toBeDisabled();
});

test("Escape in a field drops the number and gives up nothing on the board", { tag: "@regression" }, async ({ board }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  const [x, y] = await onPage(board, 350, 200);
  await board.page.keyboard.down("Control");
  await board.drag([[x, y], [x + 50, y]]);
  await board.page.keyboard.up("Control");
  await shows(board, "350", "200", "200", "100");
  await (await board.placeField("X")).fill("7");
  await (await board.placeField("X")).press("Escape");
  await shows(board, "350", "200", "200", "100");
  expect(await board.selection()).toEqual(["a"]);
  expect(await get(board, "a")).toMatchObject({ x: 350 });
  // The drag before is still the one step to undo.
  await board.press("Control+z");
  await shows(board, "300", "200", "200", "100");
  await expect(board.history("Undo")).toBeDisabled();
});

test("the fields follow a run of arrow keys, and a value typed after it is a step of its own", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  await page.keyboard.down("ArrowRight");
  await shows(board, "301", "200", "200", "100");
  // The run goes on while the key is down: nothing is recorded yet.
  await expect(board.history("Undo")).toBeDisabled();
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await shows(board, "301", "210", "200", "100");
  await (await board.placeField("X")).click();
  await type(board, "X", 50);
  await shows(board, "50", "210", "200", "100");
  // The keys are the board's again.
  await page.keyboard.press("ArrowLeft");
  await shows(board, "49", "210", "200", "100");
  await board.press("Control+z");
  await shows(board, "50", "210", "200", "100");
  await board.press("Control+z");
  await shows(board, "301", "210", "200", "100");
  await board.press("Control+z");
  await shows(board, "300", "200", "200", "100");
  await expect(board.history("Undo")).toBeDisabled();
});

test("a value set in the middle of a run counts from the frame the run led into", { tag: "@regression" }, async ({ board, page }) => {
  // Its middle is 5 short of the frame's left edge.
  await open(board, FRAME, rect("a", 35, 260, 120, 80));
  await pick(board, [50, 260]);
  await shows(board, "35", "260", "120", "80");
  await page.keyboard.down("Shift");
  await page.keyboard.down("ArrowRight");
  await shows(board, "-55", "60", "120", "80");
  // As a screen reader or a tool for speech sets a value: without a key or a press, which would end the run.
  await (await board.placeField("X")).evaluate((el) => {
    (el as HTMLInputElement).value = "20";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await shows(board, "20", "60", "120", "80");
  expect(await get(board, "a")).toMatchObject({ x: 120, y: 260, frame: "f" });
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Shift");
  await board.press("Control+z");
  expect(await get(board, "a")).toMatchObject({ x: 45, frame: "f" });
  await board.press("Control+z");
  expect(await get(board, "a")).toMatchObject({ x: 35 });
  expect(await get(board, "a")).not.toHaveProperty("frame");
});

test("an arrow key in a field is the field's", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, rect("a", 300, 200, 200, 100));
  await pick(board, [350, 200]);
  await (await board.placeField("X")).click();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await shows(board, "301", "200", "200", "100");
  expect(await get(board, "a")).toMatchObject({ x: 301, y: 200 });
  await (await board.placeField("X")).press("Escape");
  await board.press("Control+z");
  await shows(board, "300", "200", "200", "100");
  await expect(board.history("Undo")).toBeDisabled();
});
