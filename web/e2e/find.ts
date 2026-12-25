// Helpers for the tests of the search on the board (board-search spec).
import type { Page } from "@playwright/test";
import type { SearchState } from "../src/engine/boardSearch";
import type { Box } from "../src/engine/box";
import { type Board, expect } from "./fixtures";

/** The panel of the search, and its field. */
export const panel = (page: Page) => page.getByRole("search", { name: "Find on the board" });
export const field = (page: Page) => panel(page).getByRole("textbox", { name: "Find", exact: true });

/** Opens the search and types `text`. */
export async function find(board: Board, text: string): Promise<void> {
  await board.press("Control+f");
  await expect(field(board.page)).toBeFocused();
  await board.page.keyboard.type(text);
  await board.frame();
}

/** What is found, as the engine has it, or null while the search is not open. */
export const found = (board: Board) => board.page.evaluate(() => (window as unknown as { malzeit: { search(): (SearchState & { words: Box[] }) | null } }).malzeit.search());

/** The present hit as its object's id, and with the place for any but the object's own text; null without one. */
export async function present(board: Board): Promise<string | null> {
  const state = await found(board);
  const hit = state?.hits[state.at];
  return hit ? (hit.place === "text" ? hit.id : `${hit.id} ${hit.place}`) : null;
}

/** The ids of all hits, in their order. */
export const hits = async (board: Board): Promise<string[]> => (await found(board))!.hits.map((hit) => hit.id);
