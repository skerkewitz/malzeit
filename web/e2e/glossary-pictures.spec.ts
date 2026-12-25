// Makes the pictures of docs/glossary.md: screenshots of the page, labelled in malzeit itself with shapes and
// arrows and exported as PNG. Like the benchmark it runs only when asked for; run it on a fresh build when a
// control that a picture shows was moved or renamed, and look at the pictures before committing them:
//
//   npm run build && MALZEIT_PICTURES=1 npx playwright test e2e/glossary-pictures.spec.ts
//
// The names on the labels are those of the glossary.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Locator } from "@playwright/test";
import { serializeBoard } from "../src/engine/format";
import { pictureFrom } from "../src/engine/picture";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { openFile, question } from "./files";
import { expect, test, toolbar, type Board } from "./fixtures";

test.skip(!process.env.MALZEIT_PICTURES, "makes the glossary's pictures; run it with MALZEIT_PICTURES=1");
test.use({ keepTool: false });

const FOLDER = fileURLToPath(new URL("../../docs/pictures/", import.meta.url));
const RED = "#e03131";
const BLACK = "#1e1e1e";

interface Point {
  x: number;
  y: number;
}

/** A name with an arrow from it to what has that name; `at` is the middle of the label. */
interface Label {
  text: string;
  at: Point;
  to: Point;
}

const box = (id: string, x: number, y: number, w: number, h: number, more: Partial<ShapeObject> = {}): ShapeObject => ({ id, type: "shape", shape: "rect", x, y, w, h, color: BLACK, width: 2, ...more });
const connector = (id: string, x1: number, y1: number, x2: number, y2: number, more: Partial<ConnectorObject> = {}): ConnectorObject => ({ id, type: "connector", x1, y1, x2, y2, color: BLACK, width: 2, ...more });

function labelled({ text, at, to }: Label): BoardObject[] {
  const w = text.length * 9.5 + 28;
  const label = box(`label ${text}`, at.x - w / 2, at.y - 18, w, 36, { color: RED, fill: "#ffffff", radius: 8, text, textSize: 18, textColor: BLACK });
  // An end in the middle of the label is drawn up to its outline.
  return [connector(`arrow ${text}`, at.x, at.y, to.x, to.y, { color: RED, endHead: "arrow", start: { id: label.id, fx: 0.5, fy: 0.5 } }), label];
}

/** The point at the shares (fx, fy) of a control's box. */
async function on(control: Locator, fx = 0.5, fy = 0.5): Promise<Point> {
  const b = (await control.boundingBox())!;
  return { x: b.x + b.width * fx, y: b.y + b.height * fy };
}

/** Where the point (x, y) of the board is on the page; opening a file moves the view to what is in it. */
async function onPage(board: Board, x: number, y: number): Promise<Point> {
  const view = await board.view();
  return { x: (x - view.x) * view.zoom, y: (y - view.y) * view.zoom };
}

/** Opens a board in place of the one there, which is asked about only when it was changed. */
async function open(board: Board, content: string): Promise<void> {
  await openFile(board, "glossary.malzeit", content);
  if (await question(board).isVisible()) await question(board).getByRole("button", { name: "Replace" }).click();
  await expect.poll(async () => (await board.objects()).some((o) => o.id === "page")).toBe(true);
}

/** Exports what is on the board to docs/pictures/. */
async function exportTo(board: Board, name: string): Promise<void> {
  await board.page.keyboard.press("Escape");
  await board.page.keyboard.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("radio", { name: "White" }).check();
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download PNG" }).click()]);
  await writeFile(FOLDER + name, await readFile((await file.path())!));
}

/** Takes a screenshot of the page, or of its part `clip`, puts the labels on it in malzeit and exports it. */
async function labelPage(board: Board, name: string, labels: Label[], clip = { x: 0, y: 0, width: 1200, height: 800 }): Promise<void> {
  const picture = pictureFrom(await board.page.screenshot({ clip }))!;
  await board.page.mouse.up();
  const edge = box("edge", clip.x, clip.y, clip.width, clip.height, { color: "#868e96", width: 1 });
  const image: BoardObject = { id: "page", type: "image", x: clip.x, y: clip.y, w: clip.width, h: clip.height, picture: picture.name };
  await open(board, serializeBoard([image, edge, ...labels.flatMap(labelled)], () => picture));
  await exportTo(board, name);
}

const SKETCH: BoardObject[] = [
  box("shop", 300, 360, 200, 110, { text: "Shop", radius: 0, meaning: "system" }),
  { ...box("orders", 660, 350, 150, 130, { text: "Orders", meaning: "store" }), shape: "cylinder" },
  connector("saves", 500, 415, 660, 415, { endHead: "arrow", text: "writes", start: { id: "shop", fx: 1, fy: 0.5 }, end: { id: "orders", fx: 0, fy: 0.5 } }),
];

test("The page with a selected shape", { tag: "@internal" }, async ({ board, page }) => {
  await openFile(board, "Shop.malzeit", serializeBoard(SKETCH));
  await board.press("v");
  await board.press("w");
  const edge = await onPage(board, 330, 360);
  await board.click(edge.x, edge.y);
  await expect(board.quickBar()).toBeVisible();
  await board.page.mouse.move(560, 640);
  await board.frame();
  const at = (await board.selectionBox())!;
  const area = (await page.locator(".board").boundingBox())!;
  await labelPage(board, "page.png", [
    { text: "main menu", at: { x: 70, y: -60 }, to: await on(page.getByRole("button", { name: "Main menu" }), 0.5, 0.1) },
    { text: "tool selection lock", at: { x: 280, y: -60 }, to: await on(toolbar(page).getByRole("button").first(), 0.5, 0.1) },
    { text: "toolbar", at: { x: 560, y: -60 }, to: await on(toolbar(page), 0.5, 0) },
    { text: "inspector", at: { x: 1060, y: -60 }, to: { x: (area.x + area.width + 1200) / 2, y: 4 } },
    { text: "inspector section", at: { x: 1320, y: 500 }, to: await on(page.getByRole("button", { name: "Outline", exact: true }), 1, 0.5) },
    { text: "quick bar", at: { x: -130, y: 200 }, to: await on(board.quickBar(), 0, 0.5) },
    { text: "rotate handle", at: { x: -130, y: 265 }, to: await onPage(board, 393, 318) },
    { text: "connect dot", at: { x: -130, y: 415 }, to: await onPage(board, 280, 415) },
    { text: "selection border", at: { x: -130, y: 330 }, to: await onPage(board, 296, 385) },
    { text: "handle", at: { x: -130, y: 540 }, to: { x: at.x1, y: at.y2 } },
    { text: "bottom bar", at: { x: 150, y: 860 }, to: await on(page.locator(".corner"), 0.5, 1) },
    { text: "overview map", at: { x: 840, y: 860 }, to: await on(board.overviewMap(), 0.5, 1) },
  ]);
});

test("The page while an arrow is drawn", { tag: "@internal" }, async ({ board, page }) => {
  await openFile(board, "Shop.malzeit", serializeBoard(SKETCH.slice(0, 2)));
  // A file that is none brings a notice.
  await openFile(board, "notes.malzeit", "no board");
  await expect(page.locator(".notice")).toBeVisible();
  await board.press("a");
  const from = await onPage(board, 500, 415);
  const to = await onPage(board, 662, 415);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await board.frame();
  await expect(page.locator(".line.ui-panel")).toBeVisible();
  await labelPage(board, "drawing.png", [
    { text: "tool option bar", at: { x: -130, y: 90 }, to: await on(board.toolRow("Connector choices"), 0, 0.5) },
    { text: "notice", at: { x: -130, y: 640 }, to: await on(page.locator(".notice"), 0, 0.5) },
    { text: "connection point", at: { x: 720, y: 860 }, to: await onPage(board, 735, 484) },
    { text: "hint bar", at: { x: 480, y: 860 }, to: await on(page.locator(".line.ui-panel"), 0.5, 1) },
  ]);
});

test("The parts of a connector", { tag: "@internal" }, async ({ board, page }) => {
  await openFile(
    board,
    "Connector.malzeit",
    serializeBoard([
      box("a", 200, 300, 140, 90, { text: "Shop" }),
      box("b", 660, 420, 140, 90, { text: "Orders" }),
      connector("c", 340, 345, 660, 465, { route: "curve", endHead: "arrow", via: [{ t: 0.5, dx: 0, dy: -90 }], start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } }),
    ]),
  );
  await board.press("v");
  const handle = await onPage(board, 500, 315);
  await board.click(handle.x, handle.y);
  await expect.poll(() => board.selection()).toEqual(["c"]);
  await page.mouse.move(500, 700);
  await board.frame();
  // Only the connector is of interest here, not the controls over it.
  await page.evaluate(() => document.querySelectorAll<HTMLElement>(".ui-panel").forEach((e) => (e.style.visibility = "hidden")));
  const { x, y } = await onPage(board, 0, 0);
  const near = (px: number, py: number): Point => ({ x: x + px, y: y + py });
  await labelPage(
    board,
    "connector.png",
    [
      { text: "start", at: near(400, 480), to: near(344, 352) },
      { text: "control point", at: near(500, 200), to: near(500, 308) },
      { text: "end", at: near(690, 580), to: near(661, 474) },
      { text: "head", at: near(530, 480), to: near(644, 461) },
    ],
    { x: x + 160, y: y + 240, width: 680, height: 300 },
  );
});

test("The objects", { tag: "@internal" }, async ({ board }) => {
  const picture = pictureFrom(await board.page.screenshot({ clip: { x: 0, y: 0, width: 600, height: 400 } }))!;
  const wave = Array.from({ length: 41 }, (_, i) => [40 + i * 3.5, 85 + Math.sin(i / 4) * 30]).flat();
  const objects: BoardObject[] = [
    { id: "stroke", type: "stroke", points: wave, color: BLACK, width: 3 },
    connector("line", 270, 120, 410, 50),
    connector("arrow", 500, 120, 640, 50, { endHead: "arrow" }),
    box("shape", 730, 40, 140, 90),
    { id: "text", type: "text", x: 50, y: 270, text: "Ask Anna", size: 28, color: BLACK },
    { id: "note", type: "note", x: 285, y: 230, w: 110, h: 110, text: "Idea", color: "#ffec99" },
    { id: "frame", type: "frame", x: 500, y: 240, w: 140, h: 100, name: "Ideas" },
    { id: "image", type: "image", x: 730, y: 240, w: 150, h: 100, picture: picture.name },
    { id: "mermaid", type: "mermaid", x: 960, y: 60, w: 130, h: 260, source: "flowchart TD\n  A[Cart] --> B[Pay]", look: "board" },
  ];
  const names: [string, number, number][] = [
    ["pen stroke", 110, 150], ["line", 340, 150], ["arrow", 570, 150], ["shape", 800, 150],
    ["text", 110, 365], ["sticky note", 340, 365], ["frame", 570, 365], ["image", 805, 365], ["Mermaid diagram", 1025, 365],
  ];
  const captions = names.map(([text, x, y]) => box(`name ${text}`, x - 90, y, 180, 30, { color: "#00000000", text, textSize: 18, textColor: RED }));
  await openFile(board, "Objects.malzeit", serializeBoard([...objects, ...captions], () => picture));
  await expect.poll(() => board.page.evaluate(() => (window as unknown as { malzeit: { diagramSettled(id: string): boolean } }).malzeit.diagramSettled("mermaid"))).toBe(true);
  await exportTo(board, "objects.png");
});
