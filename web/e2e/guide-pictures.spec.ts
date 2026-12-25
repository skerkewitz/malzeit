// Makes the pictures of the user guide (guide/pages/pictures/). Like those of the glossary they are made only when asked
// for. One command builds the app and makes them all again, after a change of a control they show:
//
//   npm run guide-pictures
//
// Look at them before committing them. What is on the boards stands below, and nothing in them depends on the day or the
// machine, so a picture that comes out different shows something that has changed.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Locator } from "@playwright/test";
import { serializeBoard } from "../src/engine/format";
import type { BoardObject } from "../src/engine/types";
import { openFile } from "./files";
import { toolbar, type Board } from "./fixtures";
import { box, connector, labelPage, on, onPage } from "./labels";
import { expect, test } from "./room";
import { zen } from "./zen";

test.skip(!process.env.MALZEIT_PICTURES, "makes the user guide's pictures; run it with npm run guide-pictures");
test.use({ keepTool: false });

const FOLDER = fileURLToPath(new URL("../../guide/pages/pictures/", import.meta.url));
test.beforeAll(() => mkdir(FOLDER, { recursive: true }));

const SHOP = box("shop", 300, 360, 200, 110, { text: "Shop", fill: "#d0ebff" });
const SKETCH: BoardObject[] = [
  SHOP,
  { ...box("orders", 660, 350, 150, 130, { text: "Orders", fill: "#ebfbee" }), shape: "cylinder" },
  connector("saves", 500, 415, 660, 415, { endHead: "arrow", text: "writes", start: { id: "shop", fx: 1, fy: 0.5 }, end: { id: "orders", fx: 0, fy: 0.5 } }),
  { id: "note", type: "note", x: 340, y: 530, w: 120, h: 120, text: "Who tells the customer?", color: "#ffec99" },
];

interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The part of the page that holds all of `controls`, with `margin` around it. */
async function around(margin: number, ...controls: Locator[]): Promise<Clip> {
  const page = controls[0].page().viewportSize()!;
  const boxes = await Promise.all(controls.map(async (c) => (await c.boundingBox())!));
  const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))].map((v) => Math.max(0, v - margin));
  const right = Math.min(page.width, Math.max(...boxes.map((b) => b.x + b.width)) + margin);
  const bottom = Math.min(page.height, Math.max(...boxes.map((b) => b.y + b.height)) + margin);
  return { x, y, width: right - x, height: bottom - y };
}

async function shot(board: Board, name: string, clip: Clip = { x: 0, y: 0, width: 1200, height: 800 }): Promise<void> {
  await board.frame();
  await board.page.screenshot({ path: FOLDER + name, clip, animations: "disabled", caret: "hide" });
}

/** A board with `objects`, the tool Select and the pointer out of the way. */
async function show(board: Board, objects: BoardObject[]): Promise<void> {
  await openFile(board, "Shop.malzeit", serializeBoard(objects));
  await board.press("v");
  await board.page.mouse.move(560, 720);
}

/** Selects the shop on the board of `show`. */
async function selectShop(board: Board): Promise<void> {
  const at = await onPage(board, SHOP.x + 20, SHOP.y + 20);
  await board.click(at.x, at.y);
  await expect(board.quickBar()).toBeVisible();
  await board.page.mouse.move(560, 720);
}

test("page.png", { tag: "@internal" }, async ({ people }) => {
  const board = await people.open(null);
  const { page } = board;
  await show(board, SKETCH);
  await selectShop(board);
  await board.frame();
  const area = (await page.locator(".board").boundingBox())!;
  await labelPage(board, FOLDER + "page.png", [
    { text: "main menu", at: { x: 80, y: -50 }, to: await on(page.getByRole("button", { name: "Main menu" }), 0.5, 0.1) },
    { text: "toolbar", at: { x: 580, y: -50 }, to: await on(toolbar(page), 0.5, 0) },
    { text: "inspector", at: { x: 1080, y: -50 }, to: { x: (area.x + area.width + 1200) / 2, y: 4 } },
    { text: "quick bar", at: { x: -90, y: 200 }, to: await on(board.quickBar(), 0, 0.5) },
    { text: "undo", at: { x: 420, y: 850 }, to: await on(board.history("Undo"), 0.5, 0.9) },
  ]);
});

test("join.png", { tag: "@internal" }, async ({ people }) => {
  const anna = await people.open("Anna");
  await show(anna, SKETCH);
  const link = await anna.share();
  const ben = await people.open(null, `${new URL(link).pathname}?test`);
  await ben.page.getByLabel("Your name").fill("Ben");
  await shot(ben, "join.png", await around(24, ben.page.getByRole("dialog")));
});

test("room.png", { tag: "@internal" }, async ({ people }) => {
  const anna = await people.open("Anna");
  await show(anna, SKETCH);
  const ben = await people.join("Ben", await anna.share());
  await ben.press("1");
  await ben.page.mouse.move(80, 700);
  await expect.poll(() => ben.row()).toHaveLength(2);
  await anna.frame();
  // Beside the cylinder on both boards, which show the same part.
  const at = await onPage(anna, 850, 330);
  await anna.press("1");
  await anna.page.mouse.move(at.x, at.y, { steps: 3 });
  const seen = await onPage(ben, 850, 330);
  const there = await onPage(anna, 850, 330);
  await anna.page.mouse.move(there.x, there.y, { steps: 3 });
  await expect.poll(() => ben.seenAt(seen.x, seen.y, 2)).toBe((await anna.room())!.you!.colour);
  // The name a new board gets has the date in it, and a room's link is different each time.
  await ben.page.getByRole("textbox", { name: "Board name" }).evaluate((e: HTMLInputElement) => (e.placeholder = "Shop"));
  await ben.inspector().getByRole("textbox", { name: "Link to send" }).evaluate((e: HTMLInputElement) => (e.value = "http://192.168.0.17:8080/r/3f2a91bc"));
  await shot(ben, "room.png", { x: 0, y: 0, width: 1200, height: 700 });
});

test("tools.png", { tag: "@internal" }, async ({ people }) => {
  // Wide enough that the board's name, which has the date, is not beside the toolbar.
  const board = await people.open(null, undefined, { width: 1600, height: 800 });
  await board.press("r");
  await expect(board.toolRow("Shapes")).toBeVisible();
  await shot(board, "tools.png", await around(12, toolbar(board.page), board.toolRow("Shapes")));
});

test("dots.png and change.png", { tag: "@internal" }, async ({ people }) => {
  const board = await people.open(null);
  await show(board, SKETCH);
  await selectShop(board);
  await board.open("Fill");
  await shot(board, "change.png", { x: 0, y: 0, width: 1200, height: 700 });
  await board.closePopup();
  await show(board, [SHOP]);
  await selectShop(board);
  const from = await onPage(board, SHOP.x - 60, SHOP.y - 50);
  const to = await onPage(board, SHOP.x + SHOP.w + 60, SHOP.y + SHOP.h + 60);
  await shot(board, "dots.png", { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y });
});

/** A page of a web shop, the screenshot people talk about. */
const WEB_SHOP = `<body style="margin:0;font:16px sans-serif;color:#212529;background:#fff">
  <div style="background:#364fc7;color:#fff;padding:14px 20px;font-weight:bold">Tea &amp; Co</div>
  <div style="padding:20px"><h2 style="margin:0 0 14px">Your basket</h2>
  <p style="margin:8px 0">Green tea, 100 g <span style="float:right">6.50</span></p>
  <p style="margin:8px 0">Teapot <span style="float:right">24.00</span></p><hr>
  <p style="margin:8px 0"><b>Total <span style="float:right">30.50</span></b></p>
  <button style="margin-top:16px;padding:10px 26px;border:0;border-radius:6px;background:#adb5bd;color:#fff;font-size:16px">Pay</button></div></body>`;

test("explain.png", { tag: "@internal" }, async ({ people, browser }) => {
  const other = await browser.newPage({ viewport: { width: 440, height: 300 }, deviceScaleFactor: 2 });
  await other.setContent(WEB_SHOP);
  const png = [...(await other.screenshot())];
  await other.close();
  const board = await people.open(null);
  await show(board, [
    { id: "note", type: "note", x: 760, y: 420, w: 130, h: 130, text: "Nobody sees that this is a button", color: "#ffec99" },
    connector("to the button", 760, 511, 352, 511, { color: "#e03131", width: 4, endHead: "arrow", start: { id: "note", fx: 0, fy: 0.7 } }),
  ]);
  const at = await onPage(board, 460, 420);
  await board.page.mouse.move(at.x, at.y);
  await board.page.evaluate((bytes) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], "image.png", { type: "image/png" }));
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, png);
  await expect.poll(async () => (await board.objects()).some((o) => o.type === "image")).toBe(true);
  // Below the note and the arrow, which were there before it.
  await board.press("PageDown");
  await board.press("Escape");
  await board.press("1");
  await board.page.mouse.move(560, 760);
  await shot(board, "explain.png", { x: 130, y: 220, width: 800, height: 370 });
});

test("zen.png", { tag: "@internal" }, async ({ people }) => {
  const board = await people.open(null);
  await show(board, SKETCH);
  await zen(board);
  await board.press("1");
  await shot(board, "zen.png");
});

test("menu.png", { tag: "@internal" }, async ({ people }) => {
  const board = await people.open(null);
  await show(board, SKETCH);
  await board.page.getByRole("button", { name: "Main menu" }).click();
  const menu = board.page.getByRole("menu", { name: "Main menu" });
  // The version, which would make the picture old with every release.
  await menu.getByRole("menuitem").last().locator(".keys").evaluate((e) => (e.style.visibility = "hidden"));
  await board.page.mouse.move(700, 720);
  await shot(board, "menu.png", await around(12, menu, board.page.getByRole("textbox", { name: "Board name" })));
});

test("export.png", { tag: "@internal" }, async ({ people }) => {
  const board = await people.open(null);
  await show(board, SKETCH);
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  await expect(dialog.getByRole("button", { name: "Download PNG" })).toBeEnabled();
  await shot(board, "export.png", await around(24, dialog));
});
