// malzeit's own fonts (drawing-style, formatted-text, quick-bar, copy-style and board-export specs).
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { openFile, save } from "./files";
import type { Locator } from "@playwright/test";
import { type Board, type BoardObject, expect, test, toolbar } from "./fixtures";
import { CODE_COLORS } from "../src/engine/codeColors";
import { FORMAT_VERSION } from "../src/engine/format";

const FONT = { name: "Font", exact: true };
/** The button of a font, in the inspector unless `place` says where else. */
const font = async (board: Board, name: string, place?: Locator) => (place ? place.getByRole("group", FONT) : await board.open("Font")).getByRole("button", { name: `${name} font`, exact: true });
const pressed = async (board: Board) => (await board.setting("group", "Font")).locator('[aria-pressed="true"]');
const object = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;

/** Writes `words` at (x, y) with the text tool; the text's id. */
async function text(board: Board, words: string, x = 400, y = 300): Promise<string> {
  await board.press("t");
  await board.click(x, y);
  await board.page.keyboard.type(words);
  await board.press("Escape");
  await board.press("v");
  return (await board.ids()).at(-1)!;
}

/** Opens a board file with `objects`. */
const open = (board: Board, objects: object[]) => openFile(board, "fonts.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, name: "fonts", objects }));
const OLD = { id: "old", type: "text", x: 300, y: 200, text: "Quarterly plan", size: 24, color: "#1e1e1e" };
const growing = (font?: string) => ({ id: "g", type: "shape", shape: "rect", x: 300, y: 200, w: 160, h: 60, color: "#1e1e1e", width: 2, text: "Everything that has to be ready before the release", textSize: 24, fit: "grow", ...(font && { font }) });

/** Selects the object `id` alone with a click just inside its corner. */
async function pick(board: Board, id: string): Promise<void> {
  const o = await object(board, id);
  const view = await board.view();
  await board.press("v");
  await board.press("Escape");
  await board.click((Number(o.x) - view.x) * view.zoom + 6, (Number(o.y) - view.y) * view.zoom + 14);
  expect(await board.selection()).toEqual([id]);
}

/** The selection border stands this far around its box, with both sides taken together. */
const FRAME = 16;

/** How wide the selected text is drawn: the width of its frame. */
async function selectedWidth(board: Board): Promise<number> {
  const box = (await board.selectionBox())!;
  return box.x2 - box.x1 - FRAME;
}

async function width(board: Board, id: string): Promise<number> {
  await pick(board, id);
  return selectedWidth(board);
}

/** The width of `words` in the page in the families `family`. */
const measured = (page: Page, words: string, family: string) =>
  page.evaluate(
    ([words, family]) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.font = `24px ${family}`;
      return ctx.measureText(words).width;
    },
    [words, family],
  );

test("New text in Sans: a text, a note, a shape and an arrow, and code in malzeit's mono", async ({ board, page }) => {
  const id = await text(board, "Quarterly plan");
  await board.press("n");
  await board.click(700, 300);
  await board.press("Escape");
  await board.press("r");
  await board.drag([[200, 450], [350, 550]]);
  await board.press("a");
  await board.drag([[450, 500], [600, 500]]);
  expect((await board.objects()).map((o) => o.font)).toEqual(["sans", "sans", "sans", "sans"]);
  await board.press("v");
  expect(await width(board, id)).toBeCloseTo(await measured(page, "Quarterly plan", "Inter"), -1);
});

test("Pick a font: the text is set in it as one step, and the next text too", async ({ board, page }) => {
  const id = await text(board, "Quarterly plan");
  await pick(board, id);
  await expect(await pressed(board)).toHaveAccessibleName("Sans font");
  for (const [name, value, family] of [["Serif", "serif", "Source Serif 4"], ["Mono", "mono", "JetBrains Mono"], ["Handwritten", "hand", "Shantell Sans"]] as const) {
    await (await font(board, name)).click();
    expect(await object(board, id)).toMatchObject({ font: value });
    await expect(await pressed(board)).toHaveAccessibleName(`${name} font`);
    expect(await width(board, id)).toBeCloseTo(await measured(page, "Quarterly plan", `"${family}"`), -1);
  }
  await board.history("Undo").click();
  expect(await object(board, id)).toMatchObject({ font: "mono" });
  await text(board, "Next", 400, 500);
  expect((await board.objects()).at(-1)).toMatchObject({ font: "hand" });
});

test("Point at a font: the text shows in it, and has its own again when the pointer leaves", async ({ board, page }) => {
  const id = await text(board, "Quarterly plan");
  await pick(board, id);
  const before = (await board.selectionBox())!;
  const changes = await board.boardChanges();
  await (await font(board, "Mono")).hover();
  await board.frame();
  expect((await board.selectionBox())!.x2).toBeGreaterThan(before.x2 + 10);
  // The control tells the font the text has, not the one that is only shown.
  await expect(await pressed(board)).toHaveAccessibleName("Sans font");
  await page.mouse.move(600, 600);
  await board.frame();
  expect(await board.selectionBox()).toEqual(before);
  expect(await object(board, id)).toMatchObject({ font: "sans" });
  expect(await board.boardChanges()).toBe(changes);
  // The only step is the text itself.
  await board.history("Undo").click();
  expect(await board.objects()).toEqual([]);
});

test("Font in the quick bar: a text beside its size", async ({ board }) => {
  const id = await text(board, "Quarterly plan");
  await pick(board, id);
  const button = board.quickBar().getByRole("button", { name: "Font", exact: true });
  expect(await board.tip(button)).toBe("Font Sans");
  await button.click();
  const menu = board.page.getByRole("dialog", { name: "Font of the text" });
  await (await font(board, "Handwritten", menu)).hover();
  await board.press("Escape");
  await expect(menu).toBeHidden();
  expect(await object(board, id)).toMatchObject({ font: "sans" });
  await button.click();
  await (await font(board, "Serif", menu)).click();
  expect(await object(board, id)).toMatchObject({ font: "serif" });
});

test("A board from before the fonts: its text stays in the system's font", async ({ board, page }) => {
  await open(board, [OLD]);
  await expect.poll(() => board.ids()).toEqual(["old"]);
  expect(await object(board, "old")).not.toHaveProperty("font");
  const system = await measured(page, OLD.text, "system-ui, sans-serif");
  expect(await width(board, "old")).toBeCloseTo(system, -1);
  await expect(await pressed(board)).toHaveCount(0);
  await expect(board.inspector().getByText("The system's font")).toBeVisible();
});

test("A new colour for an older note: it stays in the system's font until one is picked", { tag: "@regression" }, async ({ board }) => {
  await open(board, [{ id: "n", type: "note", x: 300, y: 200, w: 200, h: 200, text: "Lunch", color: "#ffec99" }]);
  await expect.poll(() => board.ids()).toEqual(["n"]);
  await board.press("n");
  const view = await board.view();
  await board.click(400 - view.x, 300 - view.y);
  await expect(board.noteField()).toBeVisible();
  await (await board.style("Blue")).click();
  expect(await object(board, "n")).not.toHaveProperty("font");
  await (await font(board, "Handwritten")).click();
  expect(await object(board, "n")).toMatchObject({ font: "hand" });
  await expect(board.noteField()).toHaveCSS("font-family", /Shantell Sans/);
  await board.press("Escape");
  expect(await object(board, "n")).toMatchObject({ font: "hand", text: "Lunch" });
});

test("Code in an object with a font: malzeit's mono, and without one the system's", async ({ board, page }) => {
  const note = (id: string, x: number, font?: string) => ({ id, type: "note", x, y: 200, w: 200, h: 200, text: "`iiiiii`", color: "#ffec99", markdown: true, ...(font && { font }) });
  await open(board, [note("a", 200, "serif"), note("b", 500)]);
  await expect.poll(() => board.ids()).toEqual(["a", "b"]);
  const laid = (id: string) => page.evaluate((id) => (window as unknown as { malzeit: { noteLayout(id: string): { size: number; lines: { runs: { width: number }[] }[] } } }).malzeit.noteLayout(id), id);
  const ratio = async (id: string) => {
    const { size, lines } = await laid(id);
    return (lines[0].runs[0].width / size) * 24;
  };
  expect(await ratio("a")).toBeCloseTo(await measured(page, "iiiiii", '"JetBrains Mono"'), -1);
  expect(await ratio("b")).toBeCloseTo(await measured(page, "iiiiii", "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"), -1);
});

test("Objects in different fonts: the inspector shows the font of one, and none for two", async ({ board }) => {
  await open(board, [
    { ...OLD, id: "a", font: "serif" },
    { ...OLD, id: "b", y: 320, font: "sans" },
    { id: "n", type: "note", x: 600, y: 200, w: 160, h: 160, text: "Plan", color: "#ffec99", font: "mono" },
  ]);
  await pick(board, "a");
  await expect(await pressed(board)).toHaveAccessibleName("Serif font");
  await pick(board, "n");
  await expect(await pressed(board)).toHaveAccessibleName("Mono font");
  await pick(board, "a");
  const b = await object(board, "b");
  const view = await board.view();
  await board.page.keyboard.down("Shift");
  await board.click((Number(b.x) - view.x) * view.zoom + 6, (Number(b.y) - view.y) * view.zoom + 14);
  await board.page.keyboard.up("Shift");
  expect(await board.selection()).toHaveLength(2);
  await expect(await font(board, "Serif")).toBeVisible();
  await expect(await pressed(board)).toHaveCount(0);
});

test("A font comes back: a handwritten note is one again when its file is opened", async ({ board }) => {
  await board.press("n");
  await board.click(500, 300);
  await board.page.keyboard.type("Lunch");
  await board.press("Escape");
  await board.press("v");
  const [note] = await board.ids();
  await pick(board, note);
  await (await font(board, "Handwritten")).click();
  const { data } = await save(board);
  expect(data.objects[0]).toMatchObject({ type: "note", font: "hand" });
  await (await font(board, "Mono")).click();
  await openFile(board, "back.malzeit", JSON.stringify(data), { answer: "Replace" });
  expect(await object(board, note)).toMatchObject({ text: "Lunch", font: "hand" });
});

test("Paste a font: a copied style sets it", async ({ board }) => {
  await open(board, [{ ...OLD, id: "a", font: "hand" }, { ...OLD, id: "b", y: 400, font: "sans" }, { ...OLD, id: "c", y: 500 }]);
  await expect.poll(() => board.ids()).toEqual(["a", "b", "c"]);
  await pick(board, "a");
  await board.press("Control+Shift+C");
  await pick(board, "b");
  await board.press("Control+Shift+V");
  expect(await object(board, "b")).toMatchObject({ font: "hand" });
  await pick(board, "c");
  await board.press("Control+Shift+C");
  await pick(board, "b");
  await board.press("Control+Shift+V");
  expect(await object(board, "b")).not.toHaveProperty("font");
});

test("Fonts in an SVG: only the files its text is set in, and it shows the same without malzeit", async ({ board, page }) => {
  const svgOf = async () => {
    await page.keyboard.press("Control+Shift+E");
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
    await page.keyboard.press("Escape");
    return readFile((await file.path())!, "utf8");
  };
  const faces = (svg: string) => [...svg.matchAll(/@font-face\{font-family:'?([^;']+)'?;font-style:(\w+)/g)].map((m) => `${m[1]} ${m[2]}`);
  await open(board, [OLD]);
  await expect.poll(() => board.ids()).toEqual(["old"]);
  expect(faces(await svgOf())).toEqual([]);
  await open(board, [{ ...OLD, font: "serif", text: "Plan" }]);
  await expect.poll(async () => (await board.objects())[0]?.font).toBe("serif");
  const plain = await svgOf();
  expect(faces(plain)).toEqual(["Source Serif 4 normal"]);
  expect(plain.length).toBeLessThan(60_000);
  // Cyrillic is in a second file, and the handwritten font has its Greek from the sans one.
  await open(board, [{ ...OLD, font: "hand", text: "Plan *План* α", markdown: true }]);
  await expect.poll(async () => (await board.objects())[0]?.font).toBe("hand");
  const svg = await svgOf();
  expect(faces(svg)).toEqual(["Inter normal", "Shantell Sans normal", "Shantell Sans italic"]);
  const other = await page.context().newPage();
  const width = await other.evaluate(async (svg) => {
    document.body.innerHTML = svg;
    await document.fonts.ready;
    return document.querySelector("svg text")!.getBoundingClientRect().width;
  }, svg);
  await other.close();
  expect(width).toBeCloseTo(await measured(page, "Plan ", '"Shantell Sans"'), 0);
  // Code in colours: its runs are in the mono font, whose second file has the letters of the comment.
  await open(board, [{ ...OLD, font: "serif", text: "```java\nreturn 1; // план\n```", markdown: true }]);
  await expect.poll(async () => (await board.objects())[0]?.font).toBe("serif");
  const code = await svgOf();
  expect(faces(code)).toEqual(["JetBrains Mono normal", "JetBrains Mono normal"]);
  expect(code).toMatch(new RegExp(`<text [^>]*fill="${CODE_COLORS.comment}"[^>]*font-family="'JetBrains Mono'[^>]*>// план<`));
});

/** Opens malzeit with the kept `objects` while the fonts do not come, until the function it returns is
 * called. */
async function withoutFonts(page: Page, objects: object[]): Promise<() => Promise<void>> {
  let give!: () => void;
  const given = new Promise<void>((resolve) => (give = resolve));
  await page.route("**/*.woff2", async (route) => {
    await given;
    await route.continue();
  });
  // Before the page reads it, as the page that goes writes its board once more.
  await page.addInitScript(([version, objects]) => localStorage.setItem("malzeit.board", JSON.stringify({ malzeit: version, objects })), [FORMAT_VERSION, objects] as const);
  await page.reload();
  await expect(toolbar(page)).toBeVisible({ timeout: 8000 });
  return async () => {
    give();
    await expect.poll(() => page.evaluate(() => document.fonts.size)).toBe(16);
  };
}

test("Fonts that come late: the board shows without them, and is measured again", async ({ board, page }) => {
  await board.kept();
  const come = await withoutFonts(page, [{ ...OLD, font: "mono" }]);
  const late = await width(board, "old");
  await come();
  await expect.poll(() => selectedWidth(board)).toBeGreaterThan(late + 10);
  const inMono = await measured(page, OLD.text, '"JetBrains Mono"');
  expect(await selectedWidth(board)).toBeCloseTo(inMono, -1);
});

test("A growing shape waits for the fonts: no height from another font is kept", async ({ board, page }) => {
  await open(board, [growing()]);
  await expect.poll(() => board.ids()).toEqual(["g"]);
  await pick(board, "g");
  await (await font(board, "Mono")).click();
  const right = (await object(board, "g")).h as number;
  expect(right).toBeGreaterThan(60);
  await board.kept();
  const come = await withoutFonts(page, [growing()]);
  await pick(board, "g");
  await (await font(board, "Mono")).click();
  const waiting: BoardObject = await object(board, "g");
  expect(waiting).toMatchObject({ font: "mono", h: 60 });
  await come();
  await expect.poll(async () => (await object(board, "g")).h).toBe(right);
});
