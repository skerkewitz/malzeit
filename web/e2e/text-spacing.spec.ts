// The weight and the letter spacing of texts and of the text in shapes: drawing-style, formatted-text, inspector,
// copy-style, board-files and board-export.
import { readFile } from "node:fs/promises";
import { type Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";
import { FORMAT_VERSION } from "../src/engine/format";

const INK = "#1e1e1e";
const text = (id: string, y: number, more: object = {}) => ({ id, type: "text", x: 300, y, text: "TITLE", size: 24, color: INK, font: "sans", ...more });
/** Without a line, so that only its text is dark. */
const shape = (id: string, y: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x: 300, y, w: 300, h: 100, color: INK, width: 2, fill: "#a5d8ff", outline: "none", text: "TITLE", font: "sans", ...more });
const note = { id: "note", type: "note", x: 700, y: 200, w: 160, h: 160, text: "Lunch", color: "#ffec99", font: "sans" };

/** Opens a board with `objects`, and takes the select tool. */
async function open(board: Board, objects: { id: string; type: string; [key: string]: unknown }[], answer?: "Replace"): Promise<void> {
  await openFile(board, "titles.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, name: "titles", objects }), answer && { answer });
  await expect.poll(() => board.ids()).toEqual(objects.map((o) => o.id));
  await board.press("v");
}

const object = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;
const widthOf = async (board: Board, id: string) => (await board.textSize(id))!.w;

/** Where a point of the board is in the window. */
async function onScreen(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

/** Selects the objects `ids` with clicks near their top left corners. */
async function pick(board: Board, ...ids: string[]): Promise<void> {
  await board.press("v");
  await board.press("Escape");
  for (const [i, id] of ids.entries()) {
    const o = await object(board, id);
    if (i) await board.page.keyboard.down("Shift");
    await board.click(...(await onScreen(board, Number(o.x) + 6, Number(o.y) + 14)));
    if (i) await board.page.keyboard.up("Shift");
  }
  expect((await board.selection()).sort()).toEqual([...ids].sort());
}

const weights = (board: Board) => board.setting("group", "Weight");
const weight = async (board: Board, name: string) => (await weights(board)).getByRole("button", { name: `${name} weight` });
const pressed = async (board: Board) => (await weights(board)).locator('[aria-pressed="true"]');
const spacing = (board: Board) => board.setting("spinbutton", "Letter spacing");

async function space(board: Board, percent: number): Promise<void> {
  await (await spacing(board)).fill(String(percent));
  await (await spacing(board)).press("Enter");
  await board.frame();
}

/** The first and the last dark column in a part of the window, in its pixels. */
async function inkIn(board: Board, x: number, y: number, w: number, h: number): Promise<[number, number]> {
  return board.page.evaluate(
    ([x, y, w, h]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const wide = Math.round(w * dpr);
      const { data } = c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr), wide, Math.round(h * dpr));
      const columns: number[] = [];
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200 && data[i] < 100) columns.push((i / 4) % wide);
      return [x + Math.min(...columns) / dpr, x + (Math.max(...columns) + 1) / dpr] as [number, number];
    },
    [x, y, w, h],
  );
}

async function svgOf(board: Board): Promise<string> {
  await board.page.keyboard.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  await board.page.keyboard.press("Escape");
  return readFile((await file.path())!, "utf8");
}

test("Pick a weight: Semibold for a text and a note sets the text alone, and one undo takes it back", async ({ board }) => {
  await open(board, [text("t", 200, { text: "Quarterly plan" }), note]);
  const before = await widthOf(board, "t");
  await pick(board, "t", "note");
  await (await weight(board, "Semibold")).click();
  expect(await object(board, "t")).toMatchObject({ weight: "semibold" });
  expect(await object(board, "note")).toEqual(note);
  expect(await widthOf(board, "t")).toBeGreaterThan(before);
  await board.history("Undo").click();
  expect(await object(board, "t")).not.toHaveProperty("weight");
});

test("Space a title: four times the room between five letters, and twice as much at twice the size", async ({ board }) => {
  await open(board, [text("t", 200)]);
  const before = await widthOf(board, "t");
  await pick(board, "t");
  await space(board, 50);
  const spaced = await widthOf(board, "t");
  expect(spaced - before).toBeCloseTo(4 * 12, 1);
  const { size } = (await board.textSize("t"))!;
  await open(board, [text("t", 200, { size: 2 * size, letterSpacing: 0.5 })], "Replace");
  // The browser may set letters on whole pixels.
  expect(Math.abs((await widthOf(board, "t")) - 2 * spaced)).toBeLessThan(5);
});

test("A spaced text in the middle: typed and formatted, on the board and in the field", async ({ board }) => {
  await open(board, [shape("typed", 150, { letterSpacing: 0.5 }), shape("formatted", 300, { letterSpacing: 0.5, text: "**TITLE**", markdown: true })]);
  for (const y of [150, 300]) {
    const [left, top] = await onScreen(board, 300, y);
    const [from, to] = await inkIn(board, left + 2, top + 10, 296, 80);
    expect(to - from).toBeGreaterThan(100);
    expect(Math.abs(from - left - (left + 300 - to))).toBeLessThan(3);
  }
  const [left, top] = await onScreen(board, 300, 150);
  await board.page.mouse.dblclick(left + 150, top + 50);
  const field = board.page.getByRole("textbox", { name: "Shape text" });
  await expect(field).toHaveCSS("letter-spacing", "12px");
  // The browser counts 12 pixels after the last letter to the line, and the field has them more on its right.
  const box = (await field.boundingBox())!;
  expect(box.x + (box.width - 12) / 2).toBeCloseTo(left + 150, 0);
});

test("Spaced text needs more room: it shrinks in a shape, makes one grow and wraps in a text with a width", async ({ board }) => {
  const words = "Everything that has to be ready before the release";
  await open(board, [shape("shrinks", 100, { text: words, w: 200 }), shape("grows", 250, { text: words, w: 200, fit: "grow" }), text("wraps", 480, { text: words, w: 300 })]);
  const [size, tall, high] = [(await board.textSize("shrinks"))!.size, (await object(board, "grows")).h as number, (await board.textSize("wraps"))!.h];
  await pick(board, "shrinks", "grows", "wraps");
  await space(board, 30);
  expect((await board.textSize("shrinks"))!.size).toBeLessThan(size);
  expect((await object(board, "grows")).h).toBeGreaterThan(tall);
  expect((await board.textSize("wraps"))!.h).toBeGreaterThan(high);
});

test("Write in a spaced text: the field has its look and breaks its lines where the board does", async ({ board }) => {
  const words = "The server orders the changes, and the last value of a property wins.";
  await open(board, [150, 163, 176, 189, 202, 215].map((w, i) => text(`t${w}`, 150 + 250 * Math.floor(i / 3), { x: 200 + 230 * (i % 3), text: words, size: 16, w, weight: "medium", letterSpacing: 0.2 })));
  for (const w of [150, 163, 176, 189, 202, 215]) {
    const o = await object(board, `t${w}`);
    await board.page.mouse.dblclick(...(await onScreen(board, Number(o.x) + 8, Number(o.y) + 10)));
    const field = board.textField();
    await expect(field).toHaveCSS("font-weight", "500");
    await expect(field).toHaveCSS("letter-spacing", "3.2px");
    // As tall as its lines need, without the height the board gave it.
    const lines = await field.evaluate((el) => {
      const copy = el.cloneNode() as HTMLTextAreaElement;
      copy.value = (el as HTMLTextAreaElement).value;
      copy.style.height = "0";
      el.after(copy);
      const tall = copy.scrollHeight;
      copy.remove();
      return Math.round(tall / 20);
    });
    await board.press("Escape");
    expect(lines, `${w} wide`).toBe(Math.round((await board.textSize(`t${w}`))!.h / 20));
  }
});

test("Arabic stays joined: a letter spacing changes the Latin text alone", async ({ board }) => {
  await open(board, [text("arabic", 200, { text: "مرحبا بالعالم" }), text("latin", 300)]);
  const [arabic, latin] = [await widthOf(board, "arabic"), await widthOf(board, "latin")];
  await pick(board, "arabic", "latin");
  await space(board, 30);
  expect(await object(board, "arabic")).toMatchObject({ letterSpacing: 0.3 });
  expect(await widthOf(board, "arabic")).toBe(arabic);
  expect(await widthOf(board, "latin")).toBeGreaterThan(latin + 20);
});

test("A browser without letter spacing: the text shows without it, can be written in, and keeps it", async ({ board, page }) => {
  await open(board, [text("t", 200, { letterSpacing: 0.5 }), text("plain", 300)]);
  await board.kept();
  await page.addInitScript(() => {
    delete (CanvasRenderingContext2D.prototype as { letterSpacing?: string }).letterSpacing;
  });
  await page.reload();
  await expect.poll(() => board.ids()).toEqual(["t", "plain"]);
  expect(await widthOf(board, "t")).toBe(await widthOf(board, "plain"));
  await board.press("v");
  await page.mouse.dblclick(...(await onScreen(board, 310, 214)));
  await expect(board.textField()).toHaveCSS("letter-spacing", "normal");
  await page.keyboard.type("S");
  await board.press("Escape");
  expect((await save(board)).data.objects[0]).toMatchObject({ text: "TITLES", letterSpacing: 0.5 });
  expect(await svgOf(board)).not.toContain("letter-spacing");
});

test("The next title: a new text and a new shape take over the weight and the spacing, an arrow does not", async ({ board }) => {
  await open(board, [text("t", 100)]);
  await pick(board, "t");
  await (await weight(board, "Medium")).click();
  await space(board, 10);
  await board.press("t");
  await expect(await pressed(board)).toHaveAccessibleName("Medium weight");
  await expect(await spacing(board)).toHaveValue("10");
  await board.click(300, 250);
  await expect(board.textField()).toHaveCSS("font-weight", "500");
  await board.page.keyboard.type("NEXT");
  await board.press("Escape");
  await board.press("r");
  await board.drag([[300, 350], [450, 420]]);
  await board.press("a");
  await board.drag([[550, 350], [700, 420]]);
  const [, next, box, arrow] = await board.objects();
  for (const o of [next, box]) expect(o).toMatchObject({ weight: "medium", letterSpacing: 0.1 });
  for (const key of ["weight", "letterSpacing"]) expect(arrow).not.toHaveProperty(key);
});

test("Bold in a semibold text: bold and headings stay bold, all but the code is spaced", async ({ board }) => {
  await open(board, [text("t", 200, { text: "# Head\nplain **bold** `code`", markdown: true, weight: "semibold", letterSpacing: 0.1 })]);
  const svg = await svgOf(board);
  const pieces = [...svg.matchAll(/<text ([^>]*)>([^<]*)</g)].map(([, attributes, words]) => [words.trim(), /font-weight="(\w+)"/.exec(attributes)?.[1], /letter-spacing="([^"]+)"/.exec(attributes)?.[1]]);
  expect(pieces.filter(([words]) => words)).toEqual([["Head", "bold", "0.1em"], ["plain", "600", "0.1em"], ["bold", "bold", "0.1em"], ["code", "600", undefined]]);
});

test("Type a letter spacing: each number is one change, and one too large becomes the largest", async ({ board }) => {
  await open(board, [text("t", 200)]);
  await pick(board, "t");
  await expect(await spacing(board)).toHaveValue("0");
  await space(board, 12);
  expect(await object(board, "t")).toMatchObject({ letterSpacing: 0.12 });
  await space(board, 80);
  expect(await object(board, "t")).toMatchObject({ letterSpacing: 0.5 });
  await expect(await spacing(board)).toHaveValue("50");
  await board.history("Undo").click();
  expect(await object(board, "t")).toMatchObject({ letterSpacing: 0.12 });
  await (await spacing(board)).focus();
  await board.page.keyboard.press("ArrowUp");
  expect(await object(board, "t")).toMatchObject({ letterSpacing: 0.13 });
  await board.page.keyboard.press("Shift+ArrowUp");
  expect(await object(board, "t")).toMatchObject({ letterSpacing: 0.23 });
  await space(board, -9);
  expect(await object(board, "t")).toMatchObject({ letterSpacing: -0.05 });
  await space(board, 0);
  expect(await object(board, "t")).not.toHaveProperty("letterSpacing");
});

test("Weights that differ: nothing is pressed, the spacing says Mixed, and a pick sets both", async ({ board }) => {
  await open(board, [text("t", 150, { weight: "semibold", letterSpacing: 0.1 }), shape("s", 300)]);
  await pick(board, "t", "s");
  await expect(await weights(board)).toBeVisible();
  await expect(await pressed(board)).toHaveCount(0);
  await expect(await spacing(board)).toHaveAttribute("placeholder", "Mixed");
  await expect(await spacing(board)).toHaveValue("");
  await (await weight(board, "Medium")).click();
  for (const id of ["t", "s"]) expect(await object(board, id)).toMatchObject({ weight: "medium" });
  await expect(await pressed(board)).toHaveAccessibleName("Medium weight");
});

test("Where there is no weight: a note and an arrow have a font, and neither weights nor a letter spacing", async ({ board }) => {
  await open(board, [note, { id: "a", type: "connector", x1: 300, y1: 300, x2: 500, y2: 300, color: INK, width: 3, font: "sans", text: "reads" }]);
  await pick(board, "note");
  for (const next of [async () => board.click(...(await onScreen(board, 330, 300))), () => Promise.resolve()]) {
    await expect(await board.setting("group", "Font")).toBeVisible();
    await expect(await weights(board)).toHaveCount(0);
    await expect(await spacing(board)).toHaveCount(0);
    await next();
  }
  expect(await board.selection()).toEqual(["a"]);
});

test("Paste a weight: a style takes both along, also when they are the usual ones", async ({ board }) => {
  await open(board, [text("title", 100, { weight: "semibold", letterSpacing: 0.1 }), text("plain", 200), shape("s", 300)]);
  await pick(board, "title");
  await board.press("Control+Shift+C");
  await pick(board, "s");
  await board.press("Control+Shift+V");
  expect(await object(board, "s")).toMatchObject({ weight: "semibold", letterSpacing: 0.1 });
  await pick(board, "plain");
  await board.press("Control+Shift+C");
  await pick(board, "s");
  await board.press("Control+Shift+V");
  for (const key of ["weight", "letterSpacing"]) expect(await object(board, "s")).not.toHaveProperty(key);
});

test("A spaced title comes back: its file holds both, and nothing for a regular text", async ({ board }) => {
  await open(board, [text("t", 200), text("plain", 300)]);
  await pick(board, "t");
  await (await weight(board, "Semibold")).click();
  await space(board, 12);
  const { data } = await save(board);
  expect(data.objects).toEqual([text("t", 200, { weight: "semibold", letterSpacing: 0.12 }), text("plain", 300)]);
  await (await weight(board, "Regular")).click();
  await openFile(board, "back.malzeit", JSON.stringify(data), { answer: "Replace" });
  expect(await object(board, "t")).toMatchObject({ weight: "semibold", letterSpacing: 0.12 });
});

test("A spaced title in an SVG: one text in weight 600, as wide as on the board and in the middle", async ({ board }) => {
  await open(board, [shape("s", 200, { weight: "semibold", letterSpacing: 0.5 })]);
  const onBoard = await widthOf(board, "s");
  const svg = await svgOf(board);
  const page = await board.page.context().newPage();
  const drawn = await page.evaluate(async (svg) => {
    document.body.innerHTML = svg;
    await document.fonts.ready;
    const texts = document.querySelectorAll("svg text");
    const t = texts[0] as SVGTextElement;
    const last = t.getNumberOfChars() - 1;
    // In the units of the board.
    return { count: texts.length, words: t.textContent, weight: getComputedStyle(t).fontWeight, from: t.getStartPositionOfChar(0).x, length: t.getComputedTextLength(), last };
  }, svg);
  await page.close();
  expect(drawn).toMatchObject({ count: 1, words: "TITLE", weight: "600" });
  // The browser counts the room after the last letter, 12, to the text.
  expect(Math.abs(drawn.length - 12 - onBoard)).toBeLessThan(2.5);
  expect(Math.abs(drawn.from + (drawn.length - 12) / 2 - 450)).toBeLessThan(0.5);
});

test("Spaced text at an angle: it stays in the middle of a turned shape, a turned text grows from its beginning, and the field is upright there", { tag: "@regression" }, async ({ board }) => {
  await open(board, [shape("s", 200, { h: 160, w: 160, angle: 90 }), text("t", 260, { x: 600, angle: 90 })]);
  // Where the text, which reads downwards, is drawn: the first letter to the last.
  const down = async (left: number, top: number, w: number, h: number) =>
    board.page.evaluate(
      ([x, y, w, h]) => {
        const c = document.querySelector("canvas")!;
        const dpr = c.width / c.clientWidth;
        const wide = Math.round(w * dpr);
        const { data } = c.getContext("2d")!.getImageData(Math.round(x * dpr), Math.round(y * dpr), wide, Math.round(h * dpr));
        const rows: number[] = [];
        for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200 && data[i] < 100) rows.push(Math.floor(i / 4 / wide));
        return [y + Math.min(...rows) / dpr, y + (Math.max(...rows) + 1) / dpr] as [number, number];
      },
      [left, top, w, h],
    );
  await board.click(...(await onScreen(board, 306, 206)));
  await space(board, 50);
  const [left, top] = await onScreen(board, 300, 200);
  const [from, to] = await down(left + 4, top + 4, 152, 152);
  expect(to - from).toBeGreaterThan(100);
  expect(Math.abs(from - top - (top + 160 - to))).toBeLessThan(3);
  const place = await onScreen(board, 600, 100);
  const along = () => down(place[0], place[1], 90, 350);
  const [start, end] = await along();
  await board.press("Escape");
  await board.click(place[0] + 35, (start + end) / 2);
  expect(await board.selection()).toEqual(["t"]);
  await space(board, 50);
  await (await weight(board, "Semibold")).click();
  await board.press("Escape");
  await board.frame();
  const [first, last] = await along();
  expect(Math.abs(first - start)).toBeLessThan(2);
  expect(last - end).toBeGreaterThan(45);
  await board.page.mouse.dblclick(left + 80, top + 80);
  const field = board.page.getByRole("textbox", { name: "Shape text" });
  await expect(field).toHaveCSS("letter-spacing", "12px");
  const box = (await field.boundingBox())!;
  expect(box.x + (box.width - 12) / 2).toBeCloseTo(left + 80, 0);
});

test("Weight and spacing in the quick bar: it shows neither", { tag: "@regression" }, async ({ board }) => {
  await open(board, [text("t", 200)]);
  await pick(board, "t");
  await expect(board.quickBar().getByRole("button", { name: "Font", exact: true })).toBeVisible();
  await expect(board.quickBar().getByRole("button", { name: /weight/i })).toHaveCount(0);
  await expect(board.quickBar().getByRole("spinbutton")).toHaveCount(0);
});
