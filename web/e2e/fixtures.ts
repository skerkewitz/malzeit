// The page under test, opened with ?test, and helpers that read the canvas and the board.
import { expect, test as base, type Page } from "@playwright/test";

export interface BoardObject {
  id: string;
  type: string;
  [key: string]: unknown;
}

export class Board {
  constructor(readonly page: Page) {}

  /** Waits until the engine has drawn what the last input changed. */
  async frame(): Promise<void> {
    await this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }

  /** The most opaque pixel within `r` CSS pixels of (x, y) over both canvases: 0 is nothing. */
  async ink(x: number, y: number, r = 1): Promise<number> {
    return this.page.evaluate(
      ([x, y, r]) => {
        let best = 0;
        for (const c of document.querySelectorAll("canvas")) {
          const dpr = c.width / c.clientWidth;
          const half = Math.round(r * dpr) + 1;
          const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - half, Math.round(y * dpr) - half, 2 * half + 1, 2 * half + 1).data;
          for (let i = 3; i < d.length; i += 4) best = Math.max(best, d[i]);
        }
        return best;
      },
      [x, y, r],
    );
  }

  /** The colour of the most opaque pixel within `r` CSS pixels of (x, y), as "#rrggbb". */
  async colorAt(x: number, y: number, r = 2): Promise<string> {
    return this.page.evaluate(
      ([x, y, r]) => {
        let best = -1;
        let color = "";
        for (const c of document.querySelectorAll("canvas")) {
          const dpr = c.width / c.clientWidth;
          const half = Math.round(r * dpr);
          const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - half, Math.round(y * dpr) - half, 2 * half + 1, 2 * half + 1).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] > best) {
              best = d[i + 3];
              color = "#" + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
            }
          }
        }
        return color;
      },
      [x, y, r],
    );
  }

  async drag(points: [number, number][], options: { button?: "left" | "middle"; steps?: number } = {}): Promise<void> {
    const { button = "left", steps = 4 } = options;
    const mouse = this.page.mouse;
    await mouse.move(...points[0]);
    await mouse.down({ button });
    for (const p of points.slice(1)) await mouse.move(...p, { steps });
    await mouse.up({ button });
    await this.frame();
  }

  async click(x: number, y: number): Promise<void> {
    await this.page.mouse.click(x, y);
    await this.frame();
  }

  async objects(): Promise<BoardObject[]> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { objects(): BoardObject[] } }).malzeit.objects());
  }

  async view(): Promise<{ x: number; y: number; zoom: number }> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { view(): { x: number; y: number; zoom: number } } }).malzeit.view());
  }

  /** The name of the tool whose toolbar button looks pressed. */
  async tool(): Promise<string | null> {
    const pressed = this.page.getByRole("toolbar").locator("button[title*='('][aria-pressed='true']");
    return (await pressed.count()) === 1 ? pressed.getAttribute("aria-label") : null;
  }

  button(name: string) {
    return this.page.getByRole("toolbar").getByRole("button", { name, exact: true });
  }

  async press(key: string): Promise<void> {
    await this.page.keyboard.press(key);
    await this.frame();
  }

  zoomDisplay() {
    return this.page.getByTitle("Reset to 100%");
  }

  textField() {
    return this.page.getByRole("textbox", { name: "Text" });
  }

  noteField() {
    return this.page.getByRole("textbox", { name: "Note" });
  }

  /** How many CSS pixels within `r` of (x, y) are dark, such as text on a note. */
  async darkPixels(x: number, y: number, r: number): Promise<number> {
    return this.page.evaluate(
      ([x, y, r]) => {
        let count = 0;
        const c = document.querySelector("canvas")!;
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(Math.round((x - r) * dpr), Math.round((y - r) * dpr), Math.round(2 * r * dpr), Math.round(2 * r * dpr)).data;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 100 && d[i + 1] < 100 && d[i + 2] < 100) count++;
        return count / (dpr * dpr);
      },
      [x, y, r],
    );
  }
}

/** Every test checks at its end that the page logged no error and asked no other host. */
export const test = base.extend<{ board: Board }>({
  board: async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    const foreign: string[] = [];
    const origin = new URL(baseURL!).origin;
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("request", (r) => {
      const url = r.url();
      if (!url.startsWith(origin) && !url.startsWith("data:")) foreign.push(url);
    });
    await page.goto("/?test");
    // The toolbar appears once the engine runs.
    await expect(page.getByRole("toolbar")).toBeVisible();
    const board = new Board(page);
    await board.frame();
    await use(board);
    expect(errors, "errors in the console").toEqual([]);
    expect(foreign, "requests to other hosts").toEqual([]);
  },
});

export { expect };
