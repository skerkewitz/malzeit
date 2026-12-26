// The laser pointer (laser-pointer spec, ADR-6J41JTXY), for one person. In a room: laser-room.spec.ts.
import { readFile } from "node:fs/promises";
import { expect, test, toolbar, type Board } from "./fixtures";
import { describe, save } from "./files";
import { cursorOf, hold, inkAt, stopClock, trailAt } from "./laser";
import { leaveZen, zen } from "./zen";

const RED = "#f0142f";

const AROUND: [number, number][] = [[250, 250], [550, 250], [550, 450], [250, 450], [250, 260]];

/** A locked rectangle from (300, 300) to (500, 400). */
async function lockedRectangle(board: Board): Promise<void> {
  await board.press("r");
  await board.drag([[300, 300], [500, 400]]);
  await board.press("v");
  await board.click(300, 350);
  await board.press("Control+Shift+l");
}

test("Circle something; Laser pointer by key: a red trail around the rectangle, and the tool stays", async ({ board }) => {
  await stopClock(board);
  await board.press("r");
  await board.drag([[300, 300], [500, 400]]);
  await board.press("k");
  expect(await board.tool()).toBe("Laser pointer");
  await hold(board, AROUND);
  for (const [x, y] of [[400, 250], [550, 350], [400, 450], [250, 350]] as const) expect(await board.colorAt(x, y, 1)).toBe(RED);
  await board.page.mouse.up();
  expect(await board.tool()).toBe("Laser pointer");
  expect(await board.objects()).toHaveLength(1);
  expect(await cursorOf(board)).toContain("svg");
});

test("As wide at every zoom: a trail at 100% and at 400%", async ({ board, page }) => {
  await stopClock(board);
  await board.press("k");
  await hold(board, [[300, 300], [600, 300]]);
  const { width } = await trailAt(board, 450, 300);
  expect(width).toBeGreaterThan(3);
  await page.mouse.up();
  await page.mouse.move(600, 500);
  while ((await board.view()).zoom < 3.9) {
    await page.mouse.wheel(0, -200);
    await board.frame();
  }
  await hold(board, [[300, 600], [600, 600]]);
  expect(Math.abs((await trailAt(board, 450, 600)).width - width)).toBeLessThanOrEqual(0.5);
});

test("Nothing to set: no tool option bar, and nothing in the inspector", async ({ board, page }) => {
  await board.press("p");
  await expect(board.toolRow("Pen choices")).toBeVisible();
  await expect(board.inspector().getByText("New objects")).toBeVisible();
  await board.press("k");
  await expect(page.getByRole("toolbar", { name: /choices|Shapes/ })).toHaveCount(0);
  await expect(board.inspector().getByText("New objects")).toHaveCount(0);
});

test("Gone by itself: a second after it was drawn it fades, the start before the end, and then nothing is left", async ({ board, page }) => {
  const clock = await stopClock(board);
  await board.press("k");
  await page.mouse.move(300, 300);
  await page.mouse.down();
  for (let x = 320; x <= 800; x += 20) {
    await clock.pass(20);
    await page.mouse.move(x, 300);
  }
  await page.mouse.up();
  await board.frame();
  expect(await inkAt(board, 310, 300)).toBeGreaterThan(250);
  await clock.pass(1000);
  const [start, end] = [await inkAt(board, 310, 300), await inkAt(board, 795, 300)];
  expect(end).toBeGreaterThan(250);
  expect(start).toBeLessThan(end);
  await clock.pass(850);
  expect(await inkAt(board, 310, 300)).toBe(0);
  expect(await inkAt(board, 795, 300)).toBeGreaterThan(0);
  await clock.pass(150);
  expect(await inkAt(board, 795, 300)).toBe(0);
});

test("A circle while the button is held: all of it shows after two seconds", async ({ board, page }) => {
  const clock = await stopClock(board);
  await board.press("k");
  await page.mouse.move(600, 300);
  await page.mouse.down();
  for (let i = 1; i <= 40; i++) {
    await clock.pass(50);
    await page.mouse.move(500 + 100 * Math.cos((i / 40) * 2 * Math.PI), 300 + 100 * Math.sin((i / 40) * 2 * Math.PI));
  }
  await board.frame();
  for (const [x, y] of [[596, 326], [500, 400], [400, 300], [500, 200]] as const) expect(await inkAt(board, x, y)).toBeGreaterThan(250);
});

test("Another tool while it fades: the trail still shows, and then goes", async ({ board, page }) => {
  const clock = await stopClock(board);
  await board.press("k");
  await hold(board, [[300, 300], [600, 300]]);
  await page.mouse.up();
  await board.press("p");
  expect(await inkAt(board, 550, 300)).toBeGreaterThan(200);
  await clock.go();
  await expect.poll(() => inkAt(board, 550, 300)).toBe(0);
});

test("Nothing is left behind: not on the board, in the history, the clipboard, the file, the picture or the overview map", async ({ board, page }) => {
  await describe(board);
  await stopClock(board);
  await lockedRectangle(board);
  const before = await board.objects();
  const changes = await board.boardChanges();
  const map = async () => [await board.overview(), await board.overviewMap().locator("canvas").evaluate((c) => (c as HTMLCanvasElement).toDataURL())];
  await board.press("w");
  await expect(board.overviewMap()).toBeVisible();
  await board.frame();
  const mapped = await map();
  await board.press("k");
  await hold(board, [[250, 350], [550, 350]]);
  expect(await inkAt(board, 400, 350)).toBeGreaterThan(200);
  await page.mouse.up();
  expect(await board.objects()).toEqual(before);
  expect(await board.boardChanges()).toBe(changes);
  expect(await map()).toEqual(mapped);
  await board.press("Control+Shift+e");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  expect(svg).toContain("<svg");
  expect(svg).not.toContain(RED);
  expect((await save(board)).data.objects).toHaveLength(1);
  // The last step is the lock.
  await board.press("Control+z");
  expect((await board.objects())[0]).not.toHaveProperty("locked", true);
  await board.press("Control+a");
  await board.press("Control+c");
  await board.press("Control+v");
  await expect.poll(async () => (await board.objects()).map((o) => o.type)).toEqual(["shape", "shape"]);
});

test("Point in Zen Mode: a dot and a trail at once, and neither the view nor the board changes", async ({ board }) => {
  await stopClock(board);
  await board.press("p");
  await board.page.mouse.move(300, 300);
  await zen(board);
  expect(await cursorOf(board)).toContain("svg");
  const view = await board.view();
  await hold(board, [[300, 300], [600, 300]]);
  expect(await board.colorAt(450, 300, 1)).toBe(RED);
  await board.page.mouse.up();
  expect(await board.view()).toEqual(view);
  expect(await board.objects()).toEqual([]);
});

test("Move the view while pointing: the wheel, the middle button and Space", async ({ board, page }) => {
  await zen(board);
  await page.mouse.move(500, 400);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await board.view()).zoom).toBeGreaterThan(1);
  const zoomed = await board.view();
  await board.drag([[500, 400], [400, 400]], { button: "middle" });
  const panned = await board.view();
  expect(panned.x).toBeGreaterThan(zoomed.x);
  await page.keyboard.down("Space");
  await board.drag([[500, 400], [400, 400]]);
  await page.keyboard.up("Space");
  expect((await board.view()).x).toBeGreaterThan(panned.x);
  expect(await cursorOf(board)).toContain("svg");
});

test("Back to panning; The laser pointer is on again the next time: after K one Escape leaves Zen Mode, and K is forgotten", async ({ board, page }) => {
  await stopClock(board);
  await board.press("p");
  await zen(board);
  await board.press("k");
  expect(await cursorOf(board)).toBe("grab");
  const { x } = await board.view();
  await board.drag([[600, 400], [500, 400]]);
  expect((await board.view()).x).toBe(x + 100);
  // K goes both ways.
  await board.press("k");
  expect(await cursorOf(board)).toContain("svg");
  await board.press("k");
  await board.press("Escape");
  await expect(leaveZen(page)).toHaveCount(0);
  expect(await board.tool()).toBe("Pen");
  await zen(board);
  await hold(board, [[300, 300], [600, 300]]);
  expect(await inkAt(board, 450, 300)).toBeGreaterThan(200);
  await page.mouse.up();
  expect((await board.view()).x).toBe(x + 100);
  // With the laser pointer on too, one Escape leaves.
  await board.press("Escape");
  await expect(leaveZen(page)).toHaveCount(0);
  await board.drag([[300, 500], [400, 500]]);
  expect(await board.objects()).toHaveLength(1);
});

test("Give up a trail in Zen Mode: it is gone at once, and the next Escape leaves", async ({ board, page }) => {
  await stopClock(board);
  await board.press("p");
  await zen(board);
  await hold(board, [[300, 300], [600, 300]]);
  expect(await inkAt(board, 450, 300)).toBeGreaterThan(200);
  await board.press("Escape");
  expect(await inkAt(board, 450, 300)).toBe(0);
  await page.mouse.up();
  await expect(leaveZen(page)).toBeVisible();
  expect(await cursorOf(board)).toContain("svg");
  await board.press("Escape");
  await expect(leaveZen(page)).toHaveCount(0);
  expect(await board.tool()).toBe("Pen");
});

test("Zen Mode with the laser pointer active: it stays on, and is active again after leaving", async ({ board, page }) => {
  await stopClock(board);
  await board.press("k");
  await zen(board);
  const view = await board.view();
  await hold(board, [[300, 300], [600, 300]]);
  expect(await inkAt(board, 450, 300)).toBeGreaterThan(200);
  await page.mouse.up();
  expect(await board.view()).toEqual(view);
  // Switched off in Zen Mode, a drag moves the view.
  await board.press("k");
  await board.drag([[600, 400], [500, 400]]);
  expect((await board.view()).x).toBe(view.x + 100);
  await board.press("Escape");
  expect(await board.tool()).toBe("Laser pointer");
});

test("No laser pointer on a phone: with it active or in Zen Mode before, the viewing page pans", async ({ board, page }) => {
  await stopClock(board);
  const cdp = await page.context().newCDPSession(page);
  for (const begin of [() => board.press("k"), () => zen(board)]) {
    await begin();
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await expect(page.getByText("View only")).toBeVisible();
    await board.press("k");
    const { x } = await board.view();
    await hold(board, [[600, 400], [500, 400]]);
    expect((await board.view()).x).toBe(x + 100);
    expect(await inkAt(board, 550, 400)).toBe(0);
    await page.mouse.up();
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
    await expect(toolbar(page)).toBeVisible();
  }
});
