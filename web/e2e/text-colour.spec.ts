// The colour of the text in a shape: "Text colour" in shape-text, "Text colour in the quick bar",
// "Text colour in the inspector", and what copying a style and Mermaid do with it.
import { readFileSync } from "node:fs";
import { Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";

const RED = "#e03131";
const BLACK = "#1e1e1e";
const WHITE = "#ffffff";
const shape = (id: string, x: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y: 200, w: 200, h: 100, color: BLACK, width: 3, text: "API", ...more });

async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 17, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
  await board.press("Control+a");
}

const at = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as BoardObject & Record<string, unknown>;
/** The inspector's text colour `name`. */
const ink = (board: Board, name: string) => board.style(name === "As" ? "Text as the outline" : `${name} text`);
/** Selects the shape `id` alone, by a click on its left edge. */
async function pick(board: Board, id: string): Promise<void> {
  const o = await at(board, id);
  const view = await board.view();
  await board.click(((o.x as number) - view.x) * view.zoom, ((o.y as number) + 20 - view.y) * view.zoom);
}
const barButton = (board: Board) => board.quickBar().getByRole("button", { name: "Text colour", exact: true });

/** How many pixels inside the shape `id`, clear of its outline, have about the colour `hex`. */
async function pixels(board: Board, id: string, hex: string): Promise<number> {
  await board.frame();
  const { x, y, w, h } = (await at(board, id)) as unknown as { x: number; y: number; w: number; h: number };
  const view = await board.view();
  return board.page.evaluate(
    ([left, top, width, height, hex]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData((left as number) * dpr, (top as number) * dpr, (width as number) * dpr, (height as number) * dpr).data;
      const want = [1, 3, 5].map((i) => parseInt((hex as string).slice(i, i + 2), 16));
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && want.every((v, k) => Math.abs(d[i + k] - v) < 30)) n++;
      return n;
    },
    [(x + 10 - view.x) * view.zoom, (y + 10 - view.y) * view.zoom, (w - 20) * view.zoom, (h - 20) * view.zoom, hex] as const,
  );
}

test("White text on a dark fill: on the board and as SVG, and Ctrl+Z makes it black again", async ({ board, page }) => {
  await open(board, shape("a", 300, { fill: "#1971c2" }));
  await expect(await ink(board, "As")).toHaveAttribute("aria-pressed", "true");
  expect(await pixels(board, "a", WHITE)).toBe(0);
  await (await ink(board, "White")).click();
  expect(await at(board, "a")).toMatchObject({ textColor: WHITE, color: BLACK });
  await expect(await ink(board, "White")).toHaveAttribute("aria-pressed", "true");
  expect(await pixels(board, "a", WHITE)).toBeGreaterThan(30);
  await board.press("Control+Shift+E");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
  const svg = readFileSync((await file.path())!, "utf8");
  expect(svg).toMatch(/<(text|g)[^>]*fill="#ffffff"/);
  expect(svg).toContain(`stroke="${BLACK}"`);
  await page.keyboard.press("Escape");
  await board.press("Control+z");
  expect(await at(board, "a")).not.toHaveProperty("textColor");
  expect(await pixels(board, "a", WHITE)).toBe(0);
});

test("Another outline: the text with a colour of its own keeps it, the other follows", async ({ board }) => {
  await open(board, shape("a", 300, { textColor: BLACK }), shape("b", 600));
  await (await board.style("Red")).click();
  expect(await at(board, "a")).toMatchObject({ color: RED, textColor: BLACK });
  expect(await at(board, "b")).toMatchObject({ color: RED });
  expect(await at(board, "b")).not.toHaveProperty("textColor");
  expect([await pixels(board, "a", RED), await pixels(board, "b", BLACK)]).toEqual([0, 0]);
  expect(await pixels(board, "a", BLACK)).toBeGreaterThan(30);
  expect(await pixels(board, "b", RED)).toBeGreaterThan(30);
});

test("Back to the outline: As the outline makes white text red", async ({ board }) => {
  await open(board, shape("a", 300, { color: RED, textColor: WHITE }));
  await barButton(board).click();
  await board.colours("Text colour").getByRole("button", { name: "As the outline" }).click();
  expect(await at(board, "a")).not.toHaveProperty("textColor");
  expect(await pixels(board, "a", RED)).toBeGreaterThan(30);
});

test("Write in the text colour: the field is white", async ({ board, page }) => {
  await open(board, shape("a", 300, { fill: BLACK, textColor: WHITE }));
  await board.press("Enter");
  await expect(page.getByRole("textbox", { name: "Shape text" })).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("Text colour from the quick bar: the palette closes and the tooltip says White", async ({ board, page }) => {
  await open(board, shape("a", 300, { fill: "#1971c2" }));
  await barButton(board).click();
  await board.colours("Text colour").getByRole("button", { name: "White", exact: true }).click();
  await expect(board.colours("Text colour")).toHaveCount(0);
  expect(await at(board, "a")).toMatchObject({ textColor: WHITE });
  await page.mouse.move(5, 400);
  await barButton(board).hover();
  await expect(page.getByRole("tooltip")).toContainText("White");
});

test("No text, no text colour: neither the quick bar nor the inspector has one", async ({ board }) => {
  await open(board, shape("a", 300, { text: undefined }));
  await expect(board.quickBar().getByRole("button", { name: "Fill", exact: true })).toBeVisible();
  await expect(barButton(board)).toHaveCount(0);
  await expect(await ink(board, "White")).toHaveCount(0);
});

test("Texts that differ: none is pressed, and As the outline is for both", async ({ board }) => {
  await open(board, shape("a", 300, { textColor: WHITE }), shape("b", 600));
  for (const name of ["As", "White", "Black"]) await expect(await ink(board, name)).toHaveAttribute("aria-pressed", "false");
  await (await ink(board, "As")).click();
  for (const id of ["a", "b"]) expect(await at(board, id)).not.toHaveProperty("textColor");
  await expect(await ink(board, "As")).toHaveAttribute("aria-pressed", "true");
});

test("The text colour goes along: a pasted style makes the text white", async ({ board }) => {
  await open(board, shape("a", 300, { textColor: WHITE, fill: BLACK }), shape("b", 600));
  await board.press("Escape");
  await pick(board, "a");
  await board.press("Control+Shift+c");
  await pick(board, "b");
  await board.press("Control+Shift+Alt+v");
  await expect(board.page.getByRole("dialog", { name: "Paste parts of style" })).toContainText("Text colour");
  await board.press("Enter");
  expect(await at(board, "b")).toMatchObject({ textColor: WHITE, fill: BLACK });
});

test("any colour from the picker shows while it is picked, and new shapes start without it", { tag: "@regression" }, async ({ board }) => {
  await open(board, shape("a", 300));
  const panel = await board.open("Text");
  await panel.getByRole("button", { name: "Own colour" }).click();
  await panel.getByRole("textbox", { name: "Hex" }).fill("#7048e8");
  await expect.poll(() => pixels(board, "a", "#7048e8")).toBeGreaterThan(30);
  await board.closePopup();
  await expect.poll(async () => (await at(board, "a")).textColor).toBe("#7048e8");
  await board.press("r");
  await board.drag([[600, 400], [700, 460]]);
  expect((await board.objects()).at(-1)).not.toHaveProperty("textColor");
});

test("a see-through outline leaves the text its own colour, formatted or not", { tag: "@regression" }, async ({ board }) => {
  const more = { color: "#1e1e1e40", textColor: RED };
  await open(board, shape("a", 300, more), shape("b", 600, { ...more, text: "**API**", markdown: true }));
  await board.press("Escape");
  for (const id of ["a", "b"]) expect(await pixels(board, id, RED)).toBeGreaterThan(30);
});
