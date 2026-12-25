// Helpers for the tests that press Escape until they are back on the plain board (giving-up spec, "Escape is always
// safe").
import { type Board, expect, toolbar } from "./fixtures";
import { leaveZen } from "./zen";

/** More presses than anything on the page is deep. */
const ENOUGH = 10;

/** What a press of Escape can change: the page, where the keys go, what is selected and whom the user follows. */
const seen = (board: Board) =>
  board.page.evaluate(() => {
    const { malzeit } = window as unknown as { malzeit: { selection(): string[]; view(): unknown; room(): { following: string | null } | null } };
    const { tagName, ariaLabel } = document.activeElement ?? {};
    return JSON.stringify([document.body.innerHTML, tagName, ariaLabel, malzeit.selection(), malzeit.view(), malzeit.room()?.following]);
  });

/** Presses Escape until a press changes nothing any more; gives how many did something. */
export async function pressUntilBack(board: Board): Promise<number> {
  for (let done = 0; done < ENOUGH; done++) {
    const before = await seen(board);
    await board.press("Escape");
    if ((await seen(board)) === before) return done;
  }
  throw new Error(`${ENOUGH} presses of Escape still changed something`);
}

/** The plain board shows, with the Select tool and nothing selected, open or being written. */
export async function backOnBoard(board: Board): Promise<void> {
  const { page } = board;
  await expect(toolbar(page)).toBeVisible();
  await expect(leaveZen(page)).toHaveCount(0);
  await expect(page.locator("dialog[open], [role=dialog], [role=menu], [role=application], [role=listbox], [data-loupe], .ui-popup-panel, .board textarea")).toHaveCount(0);
  await expect(board.toolRow("Diagram types")).toHaveCount(0);
  await expect(page.locator("input:focus, textarea:focus")).toHaveCount(0);
  expect(await board.tool()).toBe("Select");
  expect(await board.selection()).toEqual([]);
}
