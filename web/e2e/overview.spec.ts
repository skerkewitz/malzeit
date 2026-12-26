// The overview map, and showing the whole board or the selection (overview-map, canvas-navigation, giving-up and
// page-layout specs; issue #87). In a room: overview-room.spec.ts.
import type { Locator, Page } from "@playwright/test";
import { serializeBoard } from "../src/engine/format";
import type { BoardObject } from "../src/engine/types";
import { openFile } from "./files";
import { type Board, expect, test, toolbar } from "./fixtures";
import { pastePicture } from "./pictures";
import { leaveZen, zen } from "./zen";

const note = (id: string, x: number, y: number): BoardObject => ({ id, type: "note", x, y, w: 200, h: 200, text: id, color: "#ffec99" });
const frame = (id: string, name: string, x: number, y: number, w: number, h: number): BoardObject => ({ id, type: "frame", x, y, w, h, name });

/** Two notes far apart. */
const FAR = [note("near", 0, 0), note("far", 4800, 1800)];

async function open(board: Board, objects: BoardObject[]): Promise<void> {
  await openFile(board, "map.malzeit", serializeBoard(objects));
  await expect.poll(() => board.ids()).toEqual(objects.map((o) => o.id));
  await board.press("v");
}

async function showMap(board: Board): Promise<void> {
  await board.press("w");
  await expect(board.overviewMap()).toBeVisible();
}

/** Where the canvas point (x, y) is on the page: on the overview map. */
async function onMap(board: Board, x: number, y: number): Promise<[number, number]> {
  const { scale } = (await board.overview())!;
  const at = (await board.overviewMap().locator(".map").boundingBox())!;
  return [at.x + (x - scale.x) * scale.zoom, at.y + (y - scale.y) * scale.zoom];
}

/** The canvas point in the middle of the window. */
async function middle(board: Board): Promise<{ x: number; y: number; zoom: number }> {
  const { x, y, zoom } = await board.view();
  const size = await board.page.locator(".board").evaluate((e) => [e.clientWidth, e.clientHeight]);
  return { x: x + size[0] / 2 / zoom, y: y + size[1] / 2 / zoom, zoom };
}

/** Where the object `id` is on the page. */
async function onPage(board: Board, id: string): Promise<{ x: number; y: number; r: number; b: number }> {
  const view = await board.view();
  const o = (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number; w: number; h: number };
  return { x: (o.x - view.x) * view.zoom, y: (o.y - view.y) * view.zoom, r: (o.x + o.w - view.x) * view.zoom, b: (o.y + o.h - view.y) * view.zoom };
}

/** The colour of the overview map at the canvas point (x, y). */
async function mapColour(board: Board, x: number, y: number): Promise<number[]> {
  const at = await onMap(board, x, y);
  return board.page.evaluate(([px, py]) => {
    const c = document.querySelector<HTMLCanvasElement>(".overview canvas")!;
    const box = c.getBoundingClientRect();
    const k = c.width / box.width;
    return [...c.getContext("2d")!.getImageData(Math.round((px - box.left) * k), Math.round((py - box.top) * k), 1, 1).data];
  }, at);
}

/** Pastes the screenshot at (200, 200) to (600, 500), with a blue bar along its top, and turns it by `degrees`. */
async function turnedPicture(board: Board, degrees: number): Promise<void> {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await expect.poll(() => board.colorAt(210, 205)).toBe("#1971c2");
  await (await board.placeField("Angle")).fill(String(degrees));
  await (await board.placeField("Angle")).press("Enter");
  await expect.poll(async () => (await board.objects())[0]).toMatchObject({ angle: degrees });
}

async function inWindow(board: Board, id: string): Promise<boolean> {
  const { x, y, r, b } = await onPage(board, id);
  const [w, h] = await board.page.locator(".board").evaluate((e) => [e.clientWidth, e.clientHeight]);
  return x >= 0 && y >= 0 && r <= w && b <= h;
}

const bottomButton = (page: Page, name: string) => page.getByRole("group", { name: "Zoom" }).getByRole("button", { name, exact: true });

async function apart(...controls: Locator[]): Promise<void> {
  const boxes = await Promise.all(controls.map(async (c) => (await c.boundingBox())!));
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => expect(a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height, JSON.stringify([a, b])).toBe(false)),
  );
}

test.describe("The commands", () => {
  test("Show the whole board: both notes are in the window, around their middle", async ({ board }) => {
    await open(board, FAR);
    await board.zoomDisplay().click();
    expect(await inWindow(board, "far")).toBe(false);
    await board.press("1");
    expect([await inWindow(board, "near"), await inWindow(board, "far")]).toEqual([true, true]);
    const at = await middle(board);
    expect(at.x).toBeCloseTo(2500, 0);
    expect(at.y).toBeCloseTo(1000, 0);
  });

  test("A small board stays at 100%: with the button, from 300%", async ({ board, page }) => {
    await open(board, [note("only", 3000, 3000)]);
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(board.zoomDisplay()).toHaveText("400%");
    await bottomButton(page, "Show the whole board").click();
    expect(await middle(board)).toEqual({ x: 3100, y: 3100, zoom: 1 });
    expect(await board.tip(bottomButton(page, "Show the whole board"))).toBe("Show the whole board [1]");
  });

  test("Show an empty board: back to the start", async ({ board, page }) => {
    await board.drag([[600, 600], [300, 200]], { button: "middle" });
    await page.mouse.wheel(0, -200);
    await board.frame();
    expect(await board.view()).not.toEqual({ x: 0, y: 0, zoom: 1 });
    await board.press("1");
    expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  test("Show the selection: at 200% in the middle, clear of its quick bar", async ({ board, page }) => {
    await open(board, FAR);
    const far = await onPage(board, "far");
    await board.click((far.x + far.r) / 2, (far.y + far.b) / 2);
    expect(await board.selection()).toEqual(["far"]);
    await board.press("2");
    expect(await middle(board)).toEqual({ x: 4900, y: 1900, zoom: 2 });
    expect(await board.selection()).toEqual(["far"]);
    const bar = (await board.quickBar().boundingBox())!;
    const now = await onPage(board, "far");
    expect(bar.y + bar.height <= now.y || bar.y >= now.b).toBe(true);
    expect(bar.y).toBeGreaterThan(50);
    // The button does the same.
    await board.press("1");
    await bottomButton(page, "Show the selection").click();
    expect((await board.view()).zoom).toBe(2);
  });

  test("Show a large selection: all of it is in the window", async ({ board }) => {
    await open(board, FAR);
    await board.press("Control+a");
    await board.zoomDisplay().click();
    await board.press("2");
    expect([await inWindow(board, "near"), await inWindow(board, "far")]).toEqual([true, true]);
  });

  test("a rotated selection is shown with its corners, clear of the toolbar", { tag: "@regression" }, async ({ board, page }) => {
    await turnedPicture(board, 45);
    await board.press("Escape");
    await board.press("Control+a");
    await board.press("2");
    const { x, y, zoom } = await board.view();
    expect(zoom).toBeGreaterThan(1);
    const bar = (await toolbar(page).boundingBox())!;
    const [w, h] = await page.locator(".board").evaluate((e) => [e.clientWidth, e.clientHeight]);
    for (const [dx, dy] of [[-200, -150], [200, -150], [200, 150], [-200, 150]]) {
      const [cx, cy] = [(400 + (dx - dy) * Math.SQRT1_2 - x) * zoom, (350 + (dx + dy) * Math.SQRT1_2 - y) * zoom];
      expect(cx).toBeGreaterThan(0);
      expect(cx).toBeLessThan(w);
      expect(cy).toBeGreaterThan(bar.y + bar.height);
      expect(cy).toBeLessThan(h);
    }
  });

  test("Nothing to show: the key does nothing, and the button says why", async ({ board, page }) => {
    await open(board, FAR);
    const view = await board.view();
    await board.press("2");
    expect(await board.view()).toEqual(view);
    await expect(bottomButton(page, "Show the selection")).toBeDisabled();
    expect(await board.tip(bottomButton(page, "Show the selection"))).toBe("Show the selection [2] Nothing is selected");
  });

  test("the digits and W go into a text that is being written", { tag: "@regression" }, async ({ board, page }) => {
    await board.press("n");
    await board.click(400, 400);
    await page.keyboard.type("12w");
    await board.press("Escape");
    expect((await board.objects())[0].text).toBe("12w");
    await expect(board.overviewMap()).toHaveCount(0);
  });

  test("The whole board in Zen Mode: 1 works, 2 and W do nothing", async ({ board, page }) => {
    await open(board, FAR);
    await zen(board);
    await board.drag([[600, 400], [100, 100]], { button: "middle" });
    await board.drag([[600, 400], [100, 100]], { button: "middle" });
    expect(await inWindow(board, "near")).toBe(false);
    await board.press("1");
    expect([await inWindow(board, "near"), await inWindow(board, "far")]).toEqual([true, true]);
    const view = await board.view();
    await board.press("2");
    await board.press("w");
    expect(await board.view()).toEqual(view);
    await expect(leaveZen(page)).toBeVisible();
    await board.press("z");
    await expect(toolbar(page)).toBeVisible();
    await expect(board.overviewMap()).toHaveCount(0);
  });
});

test.describe("The overview map", () => {
  test("Switch the overview map on; Escape leaves the overview map open: the browser remembers it", async ({ board, page }) => {
    await expect(board.overviewMap()).toHaveCount(0);
    await showMap(board);
    await page.reload();
    await expect(board.overviewMap()).toBeVisible();
    await board.press("Escape");
    await expect(board.overviewMap()).toBeVisible();
    expect(await board.tip(bottomButton(page, "Overview map"))).toBe("Overview map [W] On");
    await bottomButton(page, "Overview map").click();
    await expect(board.overviewMap()).toHaveCount(0);
    expect(await board.overview()).toBeNull();
  });

  test("Objects and frames on the map: at their places, with the name that can be read", async ({ board }) => {
    await open(board, [frame("big", "Payment", 0, 0, 3000, 2000), frame("small", "Refunds of last year", 4500, 1800, 200, 200), { ...note("yellow", 3500, 200), text: "" } as BoardObject]);
    await showMap(board);
    expect(await board.overview()).toMatchObject({ labels: ["Payment"], objects: 3 });
    const at = (x: number, y: number) => mapColour(board, x, y);
    expect(await at(1500, 1500)).toEqual([255, 255, 255, 255]);
    expect(await at(4600, 1900)).toEqual([255, 255, 255, 255]);
    expect(await at(3600, 300)).toEqual([255, 236, 153, 255]);
    expect((await at(4000, 1000))[3]).toBe(0);
  });

  test("a rotated image is turned on the map too", { tag: "@regression" }, async ({ board }) => {
    await turnedPicture(board, 90);
    await showMap(board);
    // The bar along the top is at the right now, and what the turn left is empty.
    await expect.poll(async () => (await mapColour(board, 540, 350)).slice(0, 3)).toEqual([25, 113, 194]);
    expect((await mapColour(board, 585, 350))[3]).toBe(0);
    expect((await mapColour(board, 400, 170))[3]).toBe(255);
  });

  test("The rectangle follows the view; The view is far away: it ends at the edge, on the side of the view", async ({ board, page }) => {
    await open(board, FAR);
    await board.zoomDisplay().click();
    await showMap(board);
    const before = (await board.overview())!;
    await board.drag([[600, 400], [500, 350]], { button: "middle" });
    const panned = (await board.overview())!;
    expect(panned.view.x - before.view.x).toBeCloseTo(100 * before.scale.zoom, 3);
    expect(panned.view.y - before.view.y).toBeCloseTo(50 * before.scale.zoom, 3);
    // On the page it is where the state says.
    const [view, map] = [(await page.locator(".overview .view").boundingBox())!, (await page.locator(".overview .map").boundingBox())!];
    expect(view.x - map.x).toBeCloseTo(panned.view.x, 0);
    expect(view.width).toBeCloseTo(panned.view.w, 0);
    await page.getByRole("button", { name: "Zoom in" }).click();
    await board.frame();
    expect((await board.overview())!.view.w).toBeCloseTo(panned.view.w / 1.5, 3);
    await board.zoomDisplay().click();
    for (let i = 0; i < 12; i++) await board.drag([[100, 400], [900, 400]], { button: "middle", steps: 1 });
    const far = (await board.overview())!.view;
    expect([far.x, far.w]).toEqual([0, 8]);
    await expect(page.locator(".overview .view")).toBeVisible();
  });

  test("Click on the overview map: the object there is in the middle, at the same zoom", async ({ board, page }) => {
    await open(board, FAR);
    await board.zoomDisplay().click();
    await showMap(board);
    await page.mouse.click(...(await onMap(board, 4900, 1900)));
    await board.frame();
    let at = await middle(board);
    // A pixel of the map is many of the board.
    const pixel = 1 / (await board.overview())!.scale.zoom;
    expect(Math.abs(at.x - 4900)).toBeLessThan(pixel);
    expect(Math.abs(at.y - 1900)).toBeLessThan(pixel);
    expect(at.zoom).toBe(1);
    // Also a click on the rectangle, beside its middle.
    await page.mouse.click(...(await onMap(board, 4600, 1700)));
    await board.frame();
    at = await middle(board);
    expect(Math.abs(at.x - 4600)).toBeLessThan(pixel);
    expect(Math.abs(at.y - 1700)).toBeLessThan(pixel);
  });

  test("Drag the rectangle; Give up a drag on the overview map: no jump at the press, and nothing on the board changes", async ({ board, page }) => {
    await open(board, FAR);
    await board.zoomDisplay().click();
    await showMap(board);
    await page.mouse.click(...(await onMap(board, 100, 100)));
    await board.frame();
    await board.click(470, 330);
    expect(await board.selection()).toEqual(["near"]);
    const [objects, changes, undo] = [await board.objects(), await board.boardChanges(), await board.history("Undo").isDisabled()];
    const start = await board.view();
    const pixel = 1 / (await board.overview())!.scale.zoom;
    const [x, y] = await onMap(board, start.x + 700, start.y + 600);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await board.frame();
    expect(await board.view()).toEqual(start);
    await page.mouse.move(x + 50, y + 20, { steps: 5 });
    await board.frame();
    let now = await board.view();
    expect(now.x - start.x).toBeCloseTo(50 * pixel, 0);
    expect(now.y - start.y).toBeCloseTo(20 * pixel, 0);
    await expect(page.getByRole("note", { name: "Keys", exact: true })).toContainText("Esc");
    await board.press("Escape");
    expect(await board.view()).toEqual(start);
    await page.mouse.move(x + 90, y + 30);
    await page.mouse.up();
    await board.frame();
    expect(await board.view()).toEqual(start);
    await expect(board.overviewMap()).toBeVisible();
    // A press beside the rectangle goes there at once, and Escape goes back from there too.
    await page.mouse.move(...(await onMap(board, 4900, 1900)));
    await page.mouse.down();
    await board.frame();
    expect(await inWindow(board, "far")).toBe(true);
    await board.press("Escape");
    expect(await board.view()).toEqual(start);
    await page.mouse.up();
    // And one that is not given up stays.
    await board.drag([[x, y], [x + 50, y + 20]]);
    now = await board.view();
    expect(now.x - start.x).toBeCloseTo(50 * pixel, 0);
    expect(await board.selection()).toEqual(["near"]);
    expect([await board.objects(), await board.boardChanges(), await board.history("Undo").isDisabled()]).toEqual([objects, changes, undo]);
  });

  test("Drag with the overview map open: the picture waits for the end of the drag", async ({ board, page }) => {
    await open(board, FAR);
    await board.zoomDisplay().click();
    await showMap(board);
    const drawn = async () => (await board.overview())!.drawn;
    // What opening the board left to draw.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 700)));
    const before = await drawn();
    await board.drag([[700, 600], [600, 500]], { button: "middle", steps: 20 });
    await board.press("r");
    await page.mouse.move(600, 300);
    await page.mouse.down();
    await page.mouse.move(700, 400, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => (await board.overview())!.objects).toBe(3);
    // Panning drew nothing, and the new rectangle came once.
    expect(await drawn()).toBe(before + 1);
    await board.press("v");
    await page.mouse.move(600, 350);
    await page.mouse.down();
    // Longer than the picture's delay.
    for (let i = 1; i <= 40; i++) {
      await page.mouse.move(600 + i, 350 + i);
      await page.evaluate(() => new Promise((r) => setTimeout(r, 20)));
    }
    expect(await drawn()).toBe(before + 1);
    await page.mouse.up();
    await expect.poll(drawn).toBe(before + 2);
  });

  test("The overview map beside the inspector: in the corner, beside the bottom left and above it", async ({ board, page }) => {
    await showMap(board);
    const groups = ["Zoom", "History", "Snapping"].map((name) => page.getByRole("group", { name }));
    const corner = async (space: number) => {
      await board.frame();
      const map = (await board.overviewMap().boundingBox())!;
      const [w, h] = await page.locator(".board").evaluate((e) => [e.clientWidth, e.clientHeight]);
      expect(map.x + map.width).toBe(w - 12);
      expect(map.y + map.height).toBe(h - space);
      await apart(board.overviewMap(), ...groups, toolbar(page));
    };
    await corner(12);
    await page.getByRole("button", { name: "Collapse inspector" }).click();
    await corner(12);
    await page.getByRole("button", { name: "Expand inspector" }).click();
    await page.setViewportSize({ width: 800, height: 800 });
    await corner(54);
  });

  test("The quick bar beside the overview map: every button can be clicked, on the board", async ({ board }) => {
    await showMap(board);
    await board.press("r");
    await board.drag([[850, 560], [930, 600]]);
    await board.press("v");
    await board.click(850, 580);
    await expect(board.quickBar()).toBeVisible();
    // Above the map at first, then with the view higher up where the map is.
    await board.press("Escape");
    await board.drag([[500, 300], [500, 440]], { button: "middle" });
    await board.press("Control+a");
    await expect(board.quickBar()).toBeVisible();
    await board.frame();
    await apart(board.quickBar(), board.overviewMap());
    for (const button of await board.quickBar().getByRole("button").all()) await button.click({ trial: true });
  });

  test("The hint bar and a notice beside the overview map: none lies over another", async ({ board, page }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    await showMap(board);
    await openFile(board, "notes.malzeit", "no board");
    await board.press("r");
    await page.mouse.move(150, 300);
    await page.mouse.down();
    await page.mouse.move(250, 360, { steps: 4 });
    await board.frame();
    const [hint, notice] = [page.getByRole("note", { name: "Keys", exact: true }), page.getByRole("alert")];
    await expect(hint).toBeVisible();
    await expect(notice).toBeVisible();
    await apart(hint, notice, board.overviewMap(), page.getByRole("group", { name: "Zoom" }));
    await page.mouse.up();
  });

  test("No room for the overview map: its button says so, and it comes back", async ({ board, page }) => {
    await board.press("v");
    await showMap(board);
    await page.setViewportSize({ width: 1200, height: 200 });
    await expect(board.overviewMap()).toHaveCount(0);
    await page.getByRole("button", { name: "Overview map" }).hover();
    await expect(page.getByRole("tooltip")).toContainText("no room");
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(board.overviewMap()).toBeVisible();
  });

  test("The bottom left in a narrow board: every button is on it", async ({ board, page }) => {
    await page.setViewportSize({ width: 600, height: 800 });
    await board.frame();
    const buttons = await page.locator(".corner button").all();
    expect(buttons).toHaveLength(11);
    for (const button of buttons) {
      const box = (await button.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(360);
    }
  });
});
