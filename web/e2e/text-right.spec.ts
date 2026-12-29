// The text of a shape aligned right: on the board, while it is written, in files and in exports (shape-text, inspector,
// board-files and board-export specs, ADR-6JDYV798).
import { readFile } from "node:fs/promises";
import { FORMAT_VERSION } from "../src/engine/format";
import { type Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";

/** Without a line, so that only its text is dark. The area for its text ends 8 before its right side. */
const shape = (id: string, y: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x: 300, y, w: 300, h: 100, color: "#1e1e1e", width: 2, fill: "#a5d8ff", outline: "none", text: "HIM", font: "sans", ...more });
const RIGHT = 592;

async function open(board: Board, objects: { id: string; type: string; [key: string]: unknown }[]): Promise<void> {
  await openFile(board, "prices.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, name: "prices", objects }));
  await expect.poll(() => board.ids()).toEqual(objects.map((o) => o.id));
  await board.press("v");
}

const object = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;

async function onScreen(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

/** The box around what is dark in `png`, a picture with two pixels to a unit: its left, top, right and bottom. */
async function inkOf(board: Board, png: Buffer): Promise<number[]> {
  return board.page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const { data, width } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200 || data[i] > 100 || data[i + 2] > 130) continue;
      const [x, y] = [(i / 4) % width, Math.floor(i / 4 / width)];
      box[0] = Math.min(box[0], x / 2);
      box[1] = Math.min(box[1], y / 2);
      box[2] = Math.max(box[2], (x + 1) / 2);
      box[3] = Math.max(box[3], (y + 1) / 2);
    }
    return box;
  }, png.toString("base64"));
}

/** Where the words of the shape at `y` are seen on the page, from its corner, whether the board or the field shows them. */
async function seen(board: Board, y: number): Promise<number[]> {
  const [left, top] = await onScreen(board, 300, y);
  await board.frame();
  return inkOf(board, await board.page.screenshot({ clip: { x: left, y: top, width: 300, height: 100 } }));
}

const field = (board: Board) => board.page.getByRole("textbox", { name: "Shape text" });

async function pick(board: Board, id: string): Promise<void> {
  const o = await object(board, id);
  await board.click(...(await onScreen(board, Number(o.x) + 6, Number(o.y) + 14)));
  expect(await board.selection()).toEqual([id]);
}

async function exported(board: Board, button: "Download SVG" | "Download PNG"): Promise<Buffer> {
  await board.page.keyboard.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: button }).click()]);
  await expect(dialog).toBeHidden();
  return readFile((await file.path())!);
}

test("Align the text right; The row says right: the third choice puts the text at the right, and Ctrl+Z centres it again", async ({ board }) => {
  await open(board, [shape("s", 200)]);
  const centred = await seen(board, 200);
  await pick(board, "s");
  const popup = await board.open("Layout");
  const choices = popup.getByRole("group", { name: "Text alignment" }).getByRole("button");
  expect(await choices.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label") ?? b.textContent))).toEqual(["Text left", "Text centre", "Text right"]);
  await choices.nth(2).click();
  await expect(choices.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(choices.nth(1)).toHaveAttribute("aria-pressed", "false");
  await expect(board.inspectorRow("Layout")).toContainText("Right, shrinks");
  expect(await object(board, "s")).toMatchObject({ textAlign: "right" });
  await board.closePopup();
  await board.press("Escape");
  const right = await seen(board, 200);
  // The M ends a little before its room does.
  expect(right[2]).toBeGreaterThan(286);
  expect(right[2]).toBeLessThanOrEqual(292);
  expect(right[0] - centred[0]).toBeGreaterThan(100);
  await board.press("Control+z");
  expect(await object(board, "s")).not.toHaveProperty("textAlign");
  expect(await seen(board, 200)).toEqual(centred);
});

test("Write in text aligned right: the field shows the words where the board does, spaced and with spaces after them", async ({ board }) => {
  await open(board, [
    shape("plain", 100, { textAlign: "right", text: "HIM\n12.50" }),
    shape("spaced", 220, { textAlign: "right", letterSpacing: 0.5 }),
    shape("blanks", 340, { textAlign: "right", text: "HIM   \n12.50 " }),
    shape("wrapped", 460, { textAlign: "right", text: "The server orders all changes   and keeps them" }),
  ]);
  for (const y of [100, 220, 340, 460]) {
    const before = await seen(board, y);
    const [x, top] = await onScreen(board, 450, y + 50);
    await board.page.mouse.dblclick(x, top);
    await expect(field(board)).toHaveCSS("text-align", "right");
    const writing = await seen(board, y);
    // The browser may set the letters of a field on whole pixels.
    for (const side of [0, 1, 2, 3]) expect(Math.abs(writing[side] - before[side]), `side ${side} at ${y}`).toBeLessThanOrEqual(1);
    await board.press("Escape");
    await expect(field(board)).toHaveCount(0);
    await board.press("Escape");
    expect(await seen(board, y)).toEqual(before);
  }
});

test("A list in a shape aligned right: the paragraph ends at the right, and the bullets stay", async ({ board }) => {
  await open(board, [shape("s", 200, { text: "Release\n- a\n- longer", markdown: true })]);
  interface Line {
    runs: { x: number; width: number }[];
    marker?: { x: number };
  }
  const lines = (): Promise<Line[]> => board.page.evaluate(() => (window as unknown as { malzeit: { formattedText(id: string): { layout: { lines: Line[] } } } }).malzeit.formattedText("s").layout.lines);
  const centred = await lines();
  await pick(board, "s");
  await (await board.style("Text right")).click();
  const [release, ...items] = await lines();
  expect(release.runs[0].x + release.runs[0].width).toBeCloseTo(284);
  expect(items).toEqual(centred.slice(1));
});

test("Text aligned right comes back: the opened file has it, in the version that knows it", async ({ board }) => {
  await open(board, [shape("s", 200, { textAlign: "right" })]);
  const before = await board.objects();
  const { name, data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(22);
  await open(board, [shape("other", 200)]);
  await openFile(board, name, JSON.stringify(data));
  await expect.poll(() => board.ids()).toEqual(["s"]);
  expect(await board.objects()).toEqual(before);
});

test("Export text aligned right: it ends at the right of its area in an SVG and in a PNG", async ({ board }) => {
  await open(board, [shape("typed", 100, { textAlign: "right" }), shape("formatted", 300, { textAlign: "right", text: "**HIM**", markdown: true, letterSpacing: 0.2 })]);
  const onBoard = [await seen(board, 100), await seen(board, 300)];
  const svg = (await exported(board, "Download SVG")).toString("utf8");
  const page = await board.page.context().newPage();
  const ends = await page.evaluate((svg) => {
    document.body.innerHTML = svg;
    return [...document.querySelectorAll("text")].map((t) => {
      const { x, width } = t.getBBox();
      return x + width;
    });
  }, svg);
  await page.close();
  // A viewer counts the letter spacing after the last letter to the line.
  expect(ends).toHaveLength(2);
  expect(ends[0]).toBeCloseTo(RIGHT, 0);
  expect(ends[1] - 0.2 * 24).toBeCloseTo(RIGHT, 0);
  const png = await inkOf(board, await exported(board, "Download PNG"));
  // The picture starts 24 before the shapes.
  expect(png[2] - 24).toBeCloseTo(Math.max(...onBoard.map((box) => box[2])), 0);
  expect(png[0] - 24).toBeCloseTo(Math.min(...onBoard.map((box) => box[0])), 0);
});

test("a file with both additions of version 22, a hidden frame title and a text aligned right, opens, saves and exports", { tag: "@regression" }, async ({ board }) => {
  const frame = { id: "f", type: "frame", x: 250, y: 150, w: 400, h: 200, name: "Prices", fill: "#e9ecef" };
  await open(board, [{ ...frame, hideTitle: true }, shape("s", 200, { textAlign: "right", frame: "f" })]);
  const before = await board.objects();
  expect(before).toMatchObject([{ hideTitle: true }, { textAlign: "right" }]);
  const { name, data } = await save(board);
  expect(data.malzeit).toBe(FORMAT_VERSION);
  await open(board, [frame, shape("s", 200, { frame: "f" })]);
  // The same words with neither: the title shows, and the text is in the middle.
  const plain = (await exported(board, "Download SVG")).toString("utf8");
  expect(plain).toContain(">Prices</text>");
  expect(plain).not.toContain('text-anchor="end"');
  await openFile(board, name, JSON.stringify(data));
  await expect.poll(() => board.objects()).toEqual(before);
  const svg = (await exported(board, "Download SVG")).toString("utf8");
  expect(svg).not.toContain(">Prices</text>");
  expect(svg).toMatch(/text-anchor="end"[^>]*>\s*<text x="592"[^>]*>HIM</);
});
