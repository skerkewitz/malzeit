// Whether the board draws a frame's title, for the browser tests.
import type { Board } from "./fixtures";

/** Whether something dark is drawn where the title of a frame would be whose top left corner is at
 * (x, y) on the page, also on the white of another frame. The handle of a selected one is left of it. */
export async function titleDrawn(board: Board, x: number, y: number): Promise<boolean> {
  await board.frame();
  return board.page.evaluate(
    ([x, y]) =>
      [...document.querySelectorAll("canvas")].some((c) => {
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(Math.round((x + 9) * dpr), Math.round((y - 16) * dpr), Math.round(20 * dpr), Math.round(9 * dpr)).data;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 150 && d[i] < 170) return true;
        return false;
      }),
    [x, y] as const,
  );
}
