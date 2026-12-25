// Helpers for the tests of the hierarchy panel (hierarchy spec).
import type { Page } from "@playwright/test";
import { serializeBoard } from "../src/engine/format";
import type { BoardObject } from "../src/engine/types";
import { openFile } from "./files";
import { type Board, expect } from "./fixtures";

export const note = (id: string, x: number, y: number, more: object = {}): BoardObject => ({ id, type: "note", x, y, w: 100, h: 100, text: id, color: "#ffec99", ...more }) as BoardObject;
export const rect = (id: string, x: number, y: number, more: object = {}): BoardObject => ({ id, type: "shape", shape: "rect", x, y, w: 100, h: 60, color: "#1e1e1e", width: 2, fill: "#d0ebff", text: id, ...more }) as BoardObject;
export const frame = (id: string, x: number, y: number, w: number, h: number, more: object = {}): BoardObject => ({ id, type: "frame", x, y, w, h, name: id, ...more }) as BoardObject;

/** Opens a board with `objects` with the whole of it in the window and Select picked. */
export async function open(board: Board, objects: BoardObject[]): Promise<void> {
  await openFile(board, "tree.malzeit", serializeBoard(objects));
  await expect.poll(async () => (await board.ids()).sort()).toEqual(objects.map((o) => o.id).sort());
  await board.press("v");
}

export const opener = (page: Page) => page.getByRole("button", { name: "Hierarchy", exact: true });
export const panel = (page: Page) => page.getByRole("region", { name: "Hierarchy" });
export const list = (page: Page) => panel(page).getByRole("tree");
/** The rows, without those that stay at the top. */
export const rows = (page: Page) => panel(page).getByRole("treeitem");
export const pins = (page: Page) => panel(page).locator(".pins .row");
/** The row with the name `name`. */
export const row = (page: Page, name: string) => rows(page).filter({ has: page.getByText(name, { exact: true }) });
/** The marked rows. */
export const marked = (page: Page) => panel(page).getByRole("treeitem", { selected: true });

/** The names of the rows in sight, from the top. */
export const names = (page: Page): Promise<string[]> => rows(page).locator(".label").allInnerTexts();

export async function show(page: Page): Promise<void> {
  await opener(page).click();
  await expect(panel(page)).toBeVisible();
}

export const unfold = (page: Page, name: string) => row(page, name).getByRole("button", { name: "Unfold" }).click();

/** Drags the row `from` over the row `to`, `part` of its height down: a quarter is in front of it, the middle is into it. */
export async function dragRow(page: Page, from: string, to: string, part: number, drop = true): Promise<void> {
  const a = (await row(page, from).boundingBox())!;
  const b = (await row(page, to).boundingBox())!;
  await page.mouse.move(a.x + 90, a.y + 14);
  await page.mouse.down();
  await page.mouse.move(b.x + 90, b.y + b.height * part - 4);
  await page.mouse.move(b.x + 90, b.y + b.height * part);
  if (drop) await page.mouse.up();
}

/** The words at the pointer. */
export const says = (page: Page) => page.locator(".says span");
