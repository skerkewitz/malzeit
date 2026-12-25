// The controls do not cover each other (page-layout spec: "The controls at the top keep clear of each
// other", "A board too narrow for one line", "The row stays under the toolbar", "The toolbar rests while
// the name is written", "Where a notice shows",
// "Where the message about a lost connection shows", "What the message about a lost connection gives way
// to"; issues #361, #362 and #409).
import type { Page } from "@playwright/test";
import { fingersOn } from "./fingers";
import { type Board, expect, test, toolbar } from "./fixtures";
import { type People, type Person, test as roomTest } from "./room";

const TOOLS = '[aria-label="Drawing tools"]';
const NAME = ".main-bar";
const FOLDED = ".inspector.collapsed";
const BAR = '[aria-label="Quick bar"]';
const NOTICE = '[role="alert"]';
const ROW = '.row[role="toolbar"]';
const LOST = '[role="status"]';
const LONG = "Architecture of the payment service, second draft X";

interface Box {
  x: number;
  y: number;
  r: number;
  b: number;
}

/** The box of what `selector` finds, which shows. */
async function box(page: Page, selector: string): Promise<Box> {
  const found = (await page.locator(selector).boundingBox())!;
  return { x: found.x, y: found.y, r: found.x + found.width, b: found.y + found.height };
}

const overlap = (a: Box, b: Box) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

/** Looks at every frame the page paints, until the returned function is called, which gives in how many
 * frames any two of `selectors` overlapped, and the places the first one had. */
async function watch(page: Page, ...selectors: string[]): Promise<() => Promise<{ overlaps: number; places: string[] }>> {
  await page.evaluate((selectors) => {
    const seen = { overlaps: 0, places: [] as string[], on: true };
    Object.assign(window, { seen });
    const next = () => {
      const found = selectors.map((s) => document.querySelector(s));
      // A new observer gets the boxes as this frame is painted, after all that reacts to a size. Read from
      // the elements, they could be those of a change that is not painted yet.
      const observer = new IntersectionObserver((entries) => {
        observer.disconnect();
        const boxes = entries.map((e) => e.boundingClientRect).filter((b) => b.width > 0);
        if (boxes.some((a, i) => boxes.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))) seen.overlaps++;
        const first = entries.find((e) => e.target === found[0])?.boundingClientRect;
        const place = first ? `${Math.round(first.left)},${Math.round(first.top)}` : "none";
        if (seen.places.at(-1) !== place) seen.places.push(place);
      });
      for (const element of found) if (element) observer.observe(element);
      if (seen.on) requestAnimationFrame(next);
    };
    next();
  }, selectors);
  return () =>
    page.evaluate(async () => {
      const { seen } = window as unknown as { seen: { overlaps: number; places: string[]; on: boolean } };
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      seen.on = false;
      await new Promise((r) => setTimeout(r));
      return seen;
    });
}

async function name(board: Board, text: string): Promise<void> {
  const field = board.page.getByRole("textbox", { name: "Board name" });
  await field.fill(text);
  await field.press("Enter");
  await board.frame();
}

/** The board's right side: the inspector's left, or the window's edge. */
async function boardWidth(page: Page): Promise<number> {
  return page.evaluate(() => document.querySelector(".board")!.clientWidth);
}

/** Checks the controls at the top, and gives the toolbar's box. */
async function apart(board: Board): Promise<Box> {
  const { page } = board;
  // The controls take their places with the next frame after the window's size changes.
  await board.frame();
  const [tools, menu, right] = [await box(page, TOOLS), await box(page, NAME), await boardWidth(page)];
  const at = JSON.stringify({ tools, menu, right });
  expect(overlap(tools, menu), at).toBe(false);
  expect(tools.x, at).toBeGreaterThanOrEqual(12);
  expect(tools.r, at).toBeLessThanOrEqual(right - 12);
  if (await page.locator(FOLDED).count()) {
    const folded = await box(page, FOLDED);
    expect(overlap(tools, folded), at).toBe(false);
    expect(overlap(menu, folded), at).toBe(false);
  }
  return tools;
}

const isCut = (page: Page) => page.getByRole("textbox", { name: "Board name" }).evaluate((e: HTMLInputElement) => e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow === "ellipsis");

test.describe("The top of the board", () => {
  for (const width of [800, 1024, 1100, 1200, 1280, 1600]) {
    test(`the controls at the top are apart in a window ${width} wide, with and without the inspector`, { tag: "@regression" }, async ({ board, page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const folded of [false, true]) {
        if (folded) await page.getByRole("button", { name: "Collapse inspector" }).click();
        for (const text of ["", "api", LONG]) {
          await name(board, text);
          await board.press("r");
          const tools = await apart(board);
          const [row, right] = [await box(page, '[aria-label="Shapes"]'), await boardWidth(page)];
          expect(row.x).toBeGreaterThanOrEqual(11.5);
          expect(row.r).toBeLessThanOrEqual(right - 11.5);
          expect(row.y).toBeGreaterThan(tools.b);
          // Centred wherever there is room for it.
          const menu = await box(page, NAME);
          const middle = (right - (tools.r - tools.x)) / 2;
          const limit = folded ? (await box(page, FOLDED)).x : right;
          if (menu.r + 8 <= middle && middle + tools.r - tools.x + 8 <= limit) expect(Math.abs(tools.x - middle)).toBeLessThanOrEqual(1);
        }
      }
    });
  }

  test("The toolbar moves aside: right of the name with a small gap, the pen's tool option bar centred below it", async ({ board, page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await board.press("p");
    const [tools, menu, row] = [await apart(board), await box(page, NAME), await box(page, '[aria-label="Pen choices"]')];
    expect(tools.x - menu.r).toBeGreaterThan(4);
    expect(tools.x - menu.r).toBeLessThan(12);
    expect(await isCut(page)).toBe(false);
    expect(Math.abs((row.x + row.r) / 2 - (tools.x + tools.r) / 2)).toBeLessThan(1.5);
    // One tool's width further left there is nothing in the way.
    await name(board, "api");
    expect((await apart(board)).x).toBeLessThan(tools.x);
  });

  test("A long name gets shorter; The tool option bar at the board's edge: it ends in an ellipsis, and all of the shape row shows", async ({ board, page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await name(board, LONG);
    const tools = await apart(board);
    expect(await isCut(page)).toBe(true);
    await expect(page.getByRole("textbox", { name: "Board name" })).toHaveValue(LONG);
    await board.press("r");
    const row = await box(page, '[aria-label="Shapes"]');
    expect(row.r - row.x).toBeGreaterThan(tools.r - tools.x);
    expect(row.r).toBeLessThanOrEqual((await boardWidth(page)) - 11.5);
    expect(row.y).toBeGreaterThan(tools.b);
  });

  test("Too narrow for one line: menu, toolbar, row and the quick bar are below each other", async ({ board, page }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    const [tools, menu, row] = [await apart(board), await box(page, NAME), await box(page, '[aria-label="Pen choices"]')];
    expect(tools.y).toBeGreaterThan(menu.b);
    expect(row.y).toBeGreaterThan(tools.b);
    await board.press("r");
    await board.drag([[250, 400], [350, 460]]);
    await board.press("v");
    // Up to where its bar would be between the menu and the toolbar.
    await board.drag([[250, 430], [250, 180]]);
    const bar = await box(page, BAR);
    expect(bar.y).toBeGreaterThan(tools.b);
  });

  test("Resize the window: apart in every frame, also when the inspector folds, and centred again", async ({ board, page }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    await name(board, "Payment service");
    const before = await apart(board);
    // Each width is painted, also where the browser would take several together.
    const resize = async (width: number) => {
      await page.setViewportSize({ width, height: 800 });
      await board.frame();
    };
    const seen = await watch(page, TOOLS, NAME, FOLDED);
    for (const width of [1300, 1200, 1130, 1060, 1000, 930, 860, 800]) await resize(width);
    await page.getByRole("button", { name: "Collapse inspector" }).click();
    for (const width of [900, 1100, 1400]) await resize(width);
    await page.getByRole("button", { name: "Expand inspector" }).click();
    await board.frame();
    const { overlaps, places } = await seen();
    expect(overlaps).toBe(0);
    expect(places.length).toBeGreaterThan(5);
    expect((await apart(board)).x).toBe(before.x);
  });

  test("Write a long name: the toolbar waits until Enter, and the field stops before it", async ({ board, page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await name(board, "api");
    const before = await apart(board);
    const field = page.getByRole("textbox", { name: "Board name" });
    await field.click();
    const seen = await watch(page, TOOLS, NAME);
    await field.pressSequentially(` ${LONG}`);
    await board.frame();
    const { overlaps, places } = await seen();
    expect(overlaps).toBe(0);
    expect(places).toHaveLength(1);
    expect((await apart(board)).x).toBe(before.x);
    await field.press("Enter");
    await board.frame();
    expect((await apart(board)).x).toBeGreaterThan(before.x);
    // And back when the name is short again, once it is written.
    await field.fill("api");
    await board.frame();
    expect((await apart(board)).x).toBeGreaterThan(before.x);
    await field.press("Enter");
    await board.frame();
    expect((await apart(board)).x).toBe(before.x);
  });
});

roomTest("Collapsed in a room: the toolbar covers neither the name nor the people and Share", async ({ people }) => {
  const anna = await people.open("Anna", undefined, { width: 1024, height: 800 });
  const link = await anna.share();
  if (await anna.page.getByRole("dialog").count()) await anna.page.keyboard.press("Escape");
  await anna.page.getByRole("button", { name: "Collapse inspector" }).click();
  await name(anna, LONG);
  const seen = await watch(anna.page, TOOLS, NAME, FOLDED);
  const alone = await box(anna.page, FOLDED);
  for (const who of ["Ben", "Cem", "Dora"]) await people.join(who, link);
  await expect.poll(async () => (await box(anna.page, FOLDED)).x).toBeLessThan(alone.x);
  await anna.frame();
  await apart(anna);
  expect((await seen()).overlaps).toBe(0);
  for (const width of [800, 1100, 1200, 1280, 1600]) {
    await anna.page.setViewportSize({ width, height: 800 });
    await anna.frame();
    await apart(anna);
  }
});

/** A selected rectangle from `top` down, whose quick bar is where a notice usually shows, and then a notice. */
async function lowWithNotice(board: Board, top = 735): Promise<void> {
  await board.press("r");
  await board.drag([[430, top], [530, Math.min(top + 40, 799)]]);
  await board.press("v");
  await board.click(430, top + 20);
  await expect(board.quickBar()).toBeVisible();
  await board.press("Control+Shift+v");
  await expect(board.page.getByRole("alert")).toContainText("No style is copied yet");
  await board.frame();
}

test.describe("Where a notice shows", () => {
  test("A notice while the selection is low: beside the quick bar, whose buttons all take a click", async ({ board, page }) => {
    await lowWithNotice(board);
    const [notice, bar] = [await box(page, NOTICE), await box(page, BAR)];
    // They would overlap at the notice's usual place, 100 above the bottom.
    expect(bar.b).toBeGreaterThan(700 - (notice.b - notice.y));
    expect(bar.y).toBeLessThan(700);
    expect(overlap(notice, bar)).toBe(false);
    for (const button of await board.quickBar().getByRole("button").all()) await button.click({ trial: true });
    expect(Math.abs((notice.x + notice.r) / 2 - (await boardWidth(page)) / 2)).toBeLessThan(1);
    // It stays when the bar goes, and closes with its button.
    await board.press("Escape");
    await expect(board.quickBar()).toHaveCount(0);
    expect(await box(page, NOTICE)).toEqual(notice);
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("The quick bar comes to the notice: apart in every frame, and the notice moves only out of its way", async ({ board, page }) => {
    await board.press("r");
    await board.drag([[430, 300], [530, 360]]);
    await board.press("v");
    await board.click(430, 330);
    await board.press("Control+Shift+v");
    const notice = await box(page, NOTICE);
    const grip = (await board.quickBar().locator(".ui-grip").boundingBox())!;
    const [x, y] = [grip.x + grip.width / 2, grip.y + grip.height / 2];
    const seen = await watch(page, NOTICE, BAR);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, 600, { steps: 10 });
    await board.frame();
    expect(await box(page, NOTICE)).toEqual(notice);
    await page.mouse.move(x, 760, { steps: 30 });
    await page.mouse.move(x, 300, { steps: 40 });
    await page.mouse.up();
    const { overlaps, places } = await seen();
    expect(overlaps).toBe(0);
    expect(places.length).toBeGreaterThan(1);
    // Below the bar, above it when that has no room any more, and back below on the bar's way up.
    expect(places.length).toBeLessThanOrEqual(4);
  });

  test("a notice keeps off the quick bar while the view zooms, and off a pinned one", { tag: "@regression" }, async ({ board, page }) => {
    await lowWithNotice(board, 755);
    const seen = await watch(page, NOTICE, BAR);
    await page.mouse.move(480, 300);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 100);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -100);
    await board.frame();
    expect((await seen()).overlaps).toBe(0);
    await page.getByRole("button", { name: "Pin the quick bar" }).click();
    await board.press("Escape");
    await board.frame();
    expect(overlap(await box(page, NOTICE), await box(page, '[aria-label="Pinned quick bar"]'))).toBe(false);
  });

  test("A notice and the hint bar: no overlap with the hint bar or the bottom left, and the notice stays", async ({ board, page }) => {
    await board.press("r");
    await board.drag([[430, 300], [530, 360]]);
    await board.press("v");
    await board.click(430, 330);
    await board.press("Control+Shift+v");
    const notice = await box(page, NOTICE);
    await board.press("a");
    await page.mouse.move(200, 200);
    await page.mouse.down();
    await page.mouse.move(300, 230, { steps: 3 });
    const line = page.getByRole("note", { name: "Keys", exact: true });
    await expect(line).toBeVisible();
    await board.frame();
    expect(await box(page, NOTICE)).toEqual(notice);
    expect(overlap(notice, await box(page, '[role="note"][aria-label="Keys"]'))).toBe(false);
    for (const group of ["Zoom", "History", "Snapping"]) expect(overlap(notice, await box(page, `[role="group"][aria-label="${group}"]`))).toBe(false);
    await page.mouse.up();
  });

  test("A popup over the notice: the More menu's items lie on top", async ({ board, page }) => {
    // The bar is so low that the notice goes above it.
    await lowWithNotice(board, 770);
    await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
    await board.frame();
    const notice = await box(page, NOTICE);
    expect(overlap(await box(page, '[role="menu"]'), notice)).toBe(true);
    for (const item of await page.getByRole("menuitem").all()) await item.click({ trial: true });
  });

  test("the notice of a converted flowchart is beside the quick bar of the new shapes", { tag: "@regression" }, async ({ board, page }) => {
    // The new shapes end low enough that their bar is at the bottom.
    const source = "flowchart TD\n  subgraph S\n    A --> B --> C --> D\n  end\n  style S fill:#fdd";
    await page.evaluate((source) => localStorage.setItem("malzeit.board", JSON.stringify({ malzeit: 1, objects: [{ id: "d", type: "mermaid", x: 100, y: 70, w: 320, h: 640, source }] })), source);
    await page.addInitScript((source) => localStorage.setItem("malzeit.board", JSON.stringify({ malzeit: 1, objects: [{ id: "d", type: "mermaid", x: 100, y: 70, w: 320, h: 640, source }] })), source);
    await page.reload();
    await expect(toolbar(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as unknown as { malzeit: { diagramState(id: string): string } }).malzeit.diagramState("d"))).toBe("drawn");
    await board.press("v");
    await board.press("Control+a");
    await board.inspector().getByRole("button", { name: "Convert to shapes" }).click();
    await expect(page.getByRole("alert")).toContainText("Left out");
    await expect(board.quickBar()).toBeVisible();
    await board.frame();
    expect(overlap(await box(page, NOTICE), await box(page, BAR))).toBe(false);
  });
});

/** Somebody in a room whose connection is lost, with a stroke at the bottom right of the board. */
async function lost(people: People, width: number, height = 800): Promise<Person> {
  const anna = await people.open("Anna", undefined, { width, height });
  await anna.share();
  await anna.context.setOffline(true);
  // The loss shows once something cannot be sent.
  const right = await boardWidth(anna.page);
  await anna.press("p");
  await anna.drag([[right - 60, height - 60], [right - 30, height - 30]]);
  await expect(anna.page.getByRole("status")).toContainText("Connection lost. Keep drawing");
  await anna.frame();
  return anna;
}

/** Checks that the message is centred and right below the controls at the top, and covers none of them. */
async function messageApart(person: Person): Promise<Box> {
  const { page } = person;
  await person.frame();
  const message = await box(page, LOST);
  const others: Record<string, Box> = {};
  for (const selector of [TOOLS, NAME, ROW, FOLDED, '[aria-label="People in the room"]', BAR, NOTICE]) {
    if (await page.locator(selector).count()) others[selector] = await box(page, selector);
  }
  const at = JSON.stringify({ message, others });
  for (const other of Object.values(others)) expect(overlap(message, other), at).toBe(false);
  const above = (others[ROW] ?? others[TOOLS]).b;
  expect(message.y, at).toBeGreaterThan(above);
  expect(message.y, at).toBeLessThan(above + 13);
  expect(Math.abs((message.x + message.r) / 2 - (await boardWidth(page)) / 2), at).toBeLessThan(1);
  return message;
}

roomTest.describe("Where the message about a lost connection shows", () => {
  for (const width of [800, 1024, 1400]) {
    roomTest(`The connection is lost while the tool option bar shows; The tool option bar changes: apart in a window ${width} wide, in every frame`, async ({ people }) => {
      const anna = await lost(people, width);
      const seen = await watch(anna.page, LOST, TOOLS, NAME, ROW, FOLDED);
      for (const folded of [false, true]) {
        if (folded) await anna.page.getByRole("button", { name: "Collapse inspector" }).click();
        await anna.press("r");
        const shapes = await messageApart(anna);
        for (const choice of await anna.page.locator(ROW).getByRole("button").all()) await choice.click({ trial: true });
        await anna.press("p");
        const pen = await messageApart(anna);
        await anna.press("v");
        await expect(anna.page.locator(ROW)).toHaveCount(0);
        const none = await messageApart(anna);
        expect(shapes.y).toBeGreaterThan(pen.y);
        expect(pen.y).toBeGreaterThan(none.y);
        await anna.page.getByRole("button", { name: "Choose the diagram type" }).click();
        await messageApart(anna);
        await anna.page.getByRole("button", { name: "Choose the diagram type" }).click();
      }
      const { overlaps, places } = await seen();
      expect(overlaps).toBe(0);
      expect(places.length).toBeGreaterThan(5);
    });
  }

  roomTest("the message follows a row that wraps to more lines", { tag: "@regression" }, async ({ people }) => {
    const anna = await lost(people, 1400);
    await anna.press("r");
    const wide = await messageApart(anna);
    const seen = await watch(anna.page, LOST, TOOLS, ROW);
    for (const width of [1000, 800, 640]) {
      await anna.page.setViewportSize({ width, height: 800 });
      await messageApart(anna);
    }
    expect((await messageApart(anna)).y).toBeGreaterThan(wide.y + 44);
    expect((await seen()).overlaps).toBe(0);
  });

  roomTest("The quick bar comes to the message; A popup over the message: it goes below the bar once, and back when the bar passed", async ({ people }) => {
    const anna = await lost(people, 1200);
    const { page } = anna;
    await anna.press("r");
    await anna.drag([[430, 400], [530, 460]]);
    await anna.press("v");
    await anna.click(430, 430);
    await expect(anna.quickBar()).toBeVisible();
    const home = await messageApart(anna);
    const grip = (await anna.quickBar().locator(".ui-grip").boundingBox())!;
    const [x, y] = [grip.x + grip.width / 2, grip.y + grip.height / 2];
    const seen = await watch(page, LOST, BAR);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, 75, { steps: 40 });
    await page.mouse.up();
    await anna.frame();
    const [message, bar] = [await box(page, LOST), await box(page, BAR)];
    expect(overlap(bar, home)).toBe(true);
    expect(message.y).toBeGreaterThan(bar.b);
    for (const button of await anna.quickBar().getByRole("button").all()) await button.click({ trial: true });
    await anna.quickBar().getByRole("button", { name: "More", exact: true }).click();
    await anna.frame();
    expect(overlap(await box(page, '[role="menu"]'), await box(page, LOST))).toBe(true);
    for (const item of await page.getByRole("menuitem").all()) await item.click({ trial: true });
    await page.keyboard.press("Escape");
    const back = (await anna.quickBar().locator(".ui-grip").boundingBox())!;
    await page.mouse.move(back.x + back.width / 2, back.y + back.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, 400, { steps: 40 });
    await page.mouse.up();
    const { overlaps, places } = await seen();
    expect(overlaps).toBe(0);
    // Down when the bar comes from below, perhaps once more as it goes on up, and back.
    expect(places.length).toBeLessThanOrEqual(5);
    expect(await box(page, LOST)).toEqual(home);
  });

  roomTest("Draw through the message: a stroke starts on it", async ({ people }) => {
    const anna = await lost(people, 1200);
    await anna.press("p");
    const message = await messageApart(anna);
    const [x, y] = [(message.x + message.r) / 2, (message.y + message.b) / 2];
    await anna.drag([[x, y], [x + 60, y + 150]]);
    expect(await anna.objects()).toHaveLength(2);
  });

  roomTest("A notice in a low window: the notice gives way to the message", async ({ people }) => {
    const anna = await lost(people, 1400, 330);
    // The style goes to the stroke, whose quick bar is at the right.
    await anna.press("v");
    await anna.click(1130, 300);
    await anna.press("Control+Shift+v");
    await expect(anna.page.getByRole("alert")).toContainText("No style is copied yet");
    const before = await box(anna.page, NOTICE);
    await anna.press("r");
    const message = await messageApart(anna);
    expect(overlap(message, before)).toBe(true);
  });

  roomTest("The message on a phone: at the top, below the name", async ({ people }) => {
    const anna = await people.open("Anna");
    const phone = await people.join("Ben", await anna.share(), { width: 390, height: 800 }, undefined, true);
    await phone.context.setOffline(true);
    const fingers = await fingersOn(phone.page);
    await fingers.press(1, [200, 400]);
    await fingers.move({ 1: [200, 300] });
    await fingers.lift(1);
    await expect(phone.page.getByRole("status")).toContainText("Connection lost. The board is up to date again");
    await phone.frame();
    const message = await box(phone.page, LOST);
    expect(message.y).toBe(60);
    expect(Math.abs((message.x + message.r) / 2 - 195)).toBeLessThan(1);
  });
});
