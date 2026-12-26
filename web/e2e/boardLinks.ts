// Boards with links between their objects, for the browser tests of links on the board.
import { FORMAT_VERSION } from "../src/engine/format";
import { type Board, type BoardObject, expect } from "./fixtures";

export const FRAME = "3f2a91bc-5d1e-4c07-9a3b-0e6f7d8c9b1a";
export const NOTE = "91bc3f2a-5d1e-4c07-9a3b-0e6f7d8c9b1a";
export const SHAPE = "c07a3b5d-5d1e-4c07-9a3b-0e6f7d8c9b1a";

type Made = { id: string } & Record<string, unknown>;

/** A note from (400, 300) to (600, 500). */
export const note = (text: string, more: object = {}): Made => ({ id: NOTE, type: "note", x: 400, y: 300, w: 200, h: 200, text, color: "#ffec99", markdown: true, ...more });
export const frame = (name: string, x = 5000, y = 4000): Made => ({ id: FRAME, type: "frame", x, y, w: 400, h: 300, name });
export const shape = (x = 5000, y = 4000, more: object = {}): Made => ({ id: SHAPE, type: "shape", shape: "rect", x, y, w: 200, h: 100, color: "#1e1e1e", width: 3, ...more });

/** Shows a board of `objects` that the browser kept, with the view at its start, and Select active. */
export async function open(board: Board, ...objects: Made[]): Promise<void> {
  await board.page.addInitScript((kept) => localStorage.setItem("malzeit.board", kept), JSON.stringify({ malzeit: FORMAT_VERSION, objects }));
  await board.page.reload();
  await expect.poll(() => board.ids()).toEqual(objects.map((o) => o.id));
  await board.press("v");
}

/** The middle of the first run of the note `id` on the page. */
export async function firstRun(board: Board, id = NOTE): Promise<[number, number]> {
  const layout = await board.page.evaluate((id) => (window as unknown as { malzeit: { noteLayout(id: string): { height: number; lines: { top: number; height: number; runs: { x: number; width: number }[] }[] } } }).malzeit.noteLayout(id), id);
  const { x, y, h } = (await board.objects()).find((o) => o.id === id) as BoardObject & { x: number; y: number; h: number };
  const view = await board.view();
  const [line] = layout.lines;
  const at = [x + 16 + line.runs[0].x + line.runs[0].width / 2, y + (h - layout.height) / 2 + line.top + line.height / 2];
  return [(at[0] - view.x) * view.zoom, (at[1] - view.y) * view.zoom];
}

export async function ctrlClick(board: Board, [x, y]: [number, number]): Promise<void> {
  await board.page.keyboard.down("Control");
  await board.click(x, y);
  await board.page.keyboard.up("Control");
}

/** Whether all of the object `id` is in the window. */
export async function inSight(board: Board, id: string): Promise<boolean> {
  const o = (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number; w: number; h: number };
  const { x, y, zoom } = await board.view();
  const { width, height } = board.page.viewportSize()!;
  return o.x >= x && o.y >= y && o.x + o.w <= x + width / zoom && o.y + o.h <= y + height / zoom;
}
