// Holds back what malzeit waits for after a paste or an insert, until the test lets it come, so that
// a test decides what the user does meanwhile.
import type { Page } from "@playwright/test";
import { type Board, expect } from "./fixtures";

/** Holds back every script the page asks for from now on, Mermaid's among them, or only those whose name
 * starts with `name`; returns what lets them come. */
export async function holdScripts(page: Page, name = ""): Promise<() => void> {
  let give!: () => void;
  const given = new Promise<void>((resolve) => (give = resolve));
  await page.route(`**/assets/${name}*.js`, async (route) => {
    await given;
    await route.continue();
  });
  return give;
}

/** Holds back every picture the page decodes from now on; returns what lets them come. */
export async function holdPictures(page: Page): Promise<() => Promise<void>> {
  await page.evaluate(() => {
    const decode = window.createImageBitmap.bind(window) as (...args: unknown[]) => Promise<ImageBitmap>;
    const given = new Promise<void>((resolve) => Object.assign(window, { malzeitGivePictures: resolve }));
    Object.assign(window, {
      createImageBitmap: async (...args: unknown[]) => {
        await given;
        return decode(...args);
      },
    });
  });
  return () => page.evaluate(() => (window as unknown as { malzeitGivePictures: () => void }).malzeitGivePictures());
}

/** Waits until `count` pasted or inserted things or styles are ready and wait for the end of a drag. */
export async function waitForDragEnd(board: Board, count = 1): Promise<void> {
  await expect.poll(() => board.page.evaluate(() => (window as unknown as { malzeit: { late(): number } }).malzeit.late())).toBe(count);
}

/** Pastes `text` as another program's, with the pointer at (x, y). */
export async function pasteText(board: Board, text: string, x: number, y: number): Promise<void> {
  await board.page.mouse.move(x, y);
  await board.page.evaluate((text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}
