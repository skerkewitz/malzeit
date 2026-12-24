// Helpers for the browser tests of Zen Mode.
import { expect, type Page } from "@playwright/test";
import type { Board } from "./fixtures";

/** The small button that leaves Zen Mode, which is there only in it. */
export const leaveZen = (page: Page) => page.getByRole("button", { name: "Leave Zen Mode", exact: true });

/** Switches Zen Mode on with its key. */
export async function zen(board: Board): Promise<void> {
  await board.press("z");
  await expect(leaveZen(board.page)).toBeVisible();
}
