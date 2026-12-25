// Helpers for the browser tests of the laser pointer.
import type { Board } from "./fixtures";

type Point = [number, number];

/** Presses at the first of `points` and moves through the others, with the button still down. */
export async function hold(board: Board, points: Point[], steps = 6): Promise<void> {
  await board.page.mouse.move(...points[0]);
  await board.page.mouse.down();
  for (const p of points.slice(1)) await board.page.mouse.move(...p, { steps });
  await board.frame();
}

/** How strongly a trail shows on the page at (x, y), from 0 to 255, and how wide it is there, in CSS pixels, when it runs level. */
export async function trailAt(board: Board, x: number, y: number): Promise<{ ink: number; width: number }> {
  return board.page.evaluate(
    ([x, y]) => {
      // The live layer, over the board.
      const c = document.querySelectorAll("canvas")[1]!;
      const dpr = c.width / c.clientWidth;
      const reach = Math.round(20 * dpr);
      const d = c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr) - reach, 1, 2 * reach).data;
      const inked = [...d].filter((_, i) => i % 4 === 3);
      return { ink: Math.max(...inked), width: inked.filter((a) => a > 100).length / dpr };
    },
    [x, y],
  );
}

export const inkAt = async (board: Board, x: number, y: number): Promise<number> => (await trailAt(board, x, y)).ink;

/** The mouse pointer over the board. */
export const cursorOf = (board: Board): Promise<string> => board.page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]!).cursor);

/** Stops the clock by which trails fade on the board's page, so that a slow machine changes nothing about what shows. */
export async function stopClock(board: Board) {
  await board.page.evaluate(() => {
    const [clock, real] = [window as unknown as { laserTime: number | null }, performance.now.bind(performance)];
    clock.laserTime = real();
    performance.now = () => clock.laserTime ?? real();
  });
  return {
    /** Lets `ms` pass at once. */
    async pass(ms: number): Promise<void> {
      await board.page.evaluate((ms) => void ((window as unknown as { laserTime: number }).laserTime += ms), ms);
      await board.frame();
    },
    /** Lets the clock go again. */
    async go(): Promise<void> {
      await board.page.evaluate(() => void ((window as unknown as { laserTime: null }).laserTime = null));
    },
  };
}
