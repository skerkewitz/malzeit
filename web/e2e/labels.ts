// Screenshots of the page, labelled in malzeit itself with shapes and arrows and exported as PNG: for the pictures of
// docs/glossary.md and of the user guide.
import { readFile, writeFile } from "node:fs/promises";
import type { Locator } from "@playwright/test";
import { serializeBoard } from "../src/engine/format";
import { pictureFrom } from "../src/engine/picture";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { openFile, question } from "./files";
import { expect, type Board } from "./fixtures";

export const RED = "#e03131";
export const BLACK = "#1e1e1e";

export interface Point {
  x: number;
  y: number;
}

/** A name with an arrow from it to what has that name; `at` is the middle of the label. */
interface Label {
  text: string;
  at: Point;
  to: Point;
}

export const box = (id: string, x: number, y: number, w: number, h: number, more: Partial<ShapeObject> = {}): ShapeObject => ({ id, type: "shape", shape: "rect", x, y, w, h, color: BLACK, width: 2, ...more });
export const connector = (id: string, x1: number, y1: number, x2: number, y2: number, more: Partial<ConnectorObject> = {}): ConnectorObject => ({ id, type: "connector", x1, y1, x2, y2, color: BLACK, width: 2, ...more });

function labelled({ text, at, to }: Label): BoardObject[] {
  const w = text.length * 9.5 + 28;
  const label = box(`label ${text}`, at.x - w / 2, at.y - 18, w, 36, { color: RED, fill: "#ffffff", radius: 8, text, textSize: 18, textColor: BLACK });
  // An end in the middle of the label is drawn up to its outline.
  return [connector(`arrow ${text}`, at.x, at.y, to.x, to.y, { color: RED, endHead: "arrow", start: { id: label.id, fx: 0.5, fy: 0.5 } }), label];
}

/** The point at the shares (fx, fy) of a control's box. */
export async function on(control: Locator, fx = 0.5, fy = 0.5): Promise<Point> {
  const b = (await control.boundingBox())!;
  return { x: b.x + b.width * fx, y: b.y + b.height * fy };
}

/** Where the point (x, y) of the board is on the page; opening a file moves the view to what is in it. */
export async function onPage(board: Board, x: number, y: number): Promise<Point> {
  const view = await board.view();
  return { x: (x - view.x) * view.zoom, y: (y - view.y) * view.zoom };
}

/** Opens a board in place of the one there, which is asked about only when it was changed. */
async function open(board: Board, content: string): Promise<void> {
  await openFile(board, "labels.malzeit", content);
  if (await question(board).isVisible()) await question(board).getByRole("button", { name: "Replace" }).click();
  await expect.poll(async () => (await board.objects()).some((o) => o.id === "page")).toBe(true);
}

/** Exports what is on the board to the file at `path`. */
export async function exportTo(board: Board, path: string): Promise<void> {
  await board.page.keyboard.press("Escape");
  await board.page.keyboard.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("radio", { name: "White" }).check();
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download PNG" }).click()]);
  await writeFile(path, await readFile((await file.path())!));
}

/** Takes a screenshot of the page, or of its part `clip`, puts the labels on it in malzeit and exports it. */
export async function labelPage(board: Board, path: string, labels: Label[], clip = { x: 0, y: 0, width: 1200, height: 800 }): Promise<void> {
  const picture = pictureFrom(await board.page.screenshot({ clip }))!;
  await board.page.mouse.up();
  const edge = box("edge", clip.x, clip.y, clip.width, clip.height, { color: "#868e96", width: 1 });
  const image: BoardObject = { id: "page", type: "image", x: clip.x, y: clip.y, w: clip.width, h: clip.height, picture: picture.name };
  await open(board, serializeBoard([image, edge, ...labels.flatMap(labelled)], () => picture));
  await exportTo(board, path);
}
