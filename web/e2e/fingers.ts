// Fingers on a page. The touches come through the browser's own protocol: Playwright's touchscreen
// only taps, and with its `hasTouch` the browser says that a finger is the main input, which is a phone
// and not a notebook with a touchscreen.
import type { Page } from "@playwright/test";

export type Place = [number, number];

/** Fingers on the screen of `page`. */
export async function fingersOn(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at: Record<number, Place>) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: Object.entries(at).map(([id, [x, y]]) => ({ id: Number(id), x, y })) });
  let down: Record<number, Place> = {};
  return {
    /** Puts the finger `id` down, beside those that are down. */
    async press(id: number, place: Place) {
      down = { ...down, [id]: place };
      await send("touchStart", down);
    },
    /** Moves fingers to `to` in small steps. */
    async move(to: Record<number, Place>, steps = 5) {
      const from = down;
      for (let i = 1; i <= steps; i++) {
        down = { ...from };
        for (const [id, [x, y]] of Object.entries(to)) {
          const [fx, fy] = from[Number(id)];
          down[Number(id)] = [fx + ((x - fx) * i) / steps, fy + ((y - fy) * i) / steps];
        }
        await send("touchMove", down);
      }
    },
    /** Lifts the finger `id`; the others stay. */
    async lift(id: number) {
      const { [id]: lifted, ...rest } = down;
      down = rest;
      await send("touchEnd", { [id]: lifted });
    },
  };
}
