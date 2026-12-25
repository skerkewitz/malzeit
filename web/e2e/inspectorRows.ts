// What the browser tests of the inspector's rows and popups share (inspector spec).
import { expect, type Board } from "./fixtures";
import { FORMAT_VERSION } from "../src/engine/format";
import { openFile } from "./files";

export const RED = "#e03131";
export const BLUE = "#1971c2";
export const LIGHT_BLUE = "#d0ebff";
export const LIGHT_GREEN = "#d3f9d8";

export const shape = (id: string, x: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y: 200, w: 200, h: 100, color: RED, width: 3, font: "sans", ...more });
export const ARROW = { id: "arrow", type: "connector", x1: 100, y1: 450, x2: 300, y2: 450, endHead: "arrow", color: RED, width: 3, font: "sans" };
export const TEXT = { id: "text", type: "text", x: 400, y: 450, text: "API", size: 24, color: RED, font: "sans" };

/** Opens a board with `objects` and selects them all. */
export async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
  await board.press("Control+a");
}

/** Clicks the left edge of an object at (x, 200) of the board, 40 below its top, which selects it alone. */
export async function pickAt(board: Board, x: number): Promise<void> {
  const view = await board.view();
  await board.click((x - view.x) * view.zoom, (240 - view.y) * view.zoom);
}

/** What the rows say, as "Fill: #d0ebff", without the position and size. */
export const rows = (board: Board): Promise<string[]> => board.inspector().locator("[data-popup-row]").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")!).slice(1));

/** The names of the open popups. */
export const popups = (board: Board): Promise<string[]> => board.inspector().getByRole("dialog").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")!));
