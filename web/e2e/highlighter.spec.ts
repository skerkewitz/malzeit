// The highlighter (highlighter spec), and its strokes in files, exports and the clipboard.
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { FORMAT_VERSION } from "../src/engine/format";
import { type Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";

const YELLOW = "#ffeb3b";
const area = (id: string, x: number, fill: string) => ({ id, type: "shape", shape: "rect", x, y: 300, w: 100, h: 100, color: fill, width: 2, fill });
/** Side by side: a white area, one as dark as text, a light blue one; right of them the empty board. */
const AREAS = [area("white", 200, "#ffffff"), area("dark", 300, "#1e1e1e"), area("blue", 400, "#a5d8ff")];
/** A place on each area and on the empty board, and what a yellow mark makes of it there. */
const MARKED: [x: number, color: string][] = [[250, YELLOW], [350, "#1e1c07"], [450, "#a5c73b"]];

/** Opens a board with `AREAS` and gives where a place of it is on the page: a board opens with its middle in the window's. */
async function openAreas(board: Board): Promise<(x: number, y: number) => [number, number]> {
  await openFile(board, "marks.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, objects: AREAS }));
  const view = await board.view();
  expect(view.zoom).toBe(1);
  return (x, y) => [x - view.x, y - view.y];
}
const last = async (board: Board) => (await board.objects()).at(-1)!;
const mark = (board: Board, x1: number, y1: number, x2: number, y2: number) => board.press("h").then(() => board.drag([[x1, y1], [x2, y2]]));

/** The colours a person sees at `places` of the page, with all layers mixed. */
async function seen(page: Page, places: [number, number][]): Promise<string[]> {
  const shot = (await page.screenshot({ animations: "disabled" })).toString("base64");
  return colours(page, `data:image/png;base64,${shot}`, places, page.viewportSize()!.width);
}

/** The colours of the picture `url` at `places`, when it is shown `width` wide. */
function colours(page: Page, url: string, places: [number, number][], width: number): Promise<string[]> {
  return page.evaluate(
    async ([url, places, width]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      const scale = image.naturalWidth / width;
      return places.map(([x, y]) => "#" + [...ctx.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join(""));
    },
    [url, places, width] as const,
  );
}

/** Whether two colours are the same but for rounding. */
function expectNear(colors: string[], wanted: string[]): void {
  const channels = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const off = colors.map((c, i) => Math.max(...channels(c).map((v, k) => Math.abs(v - channels(wanted[i]!)[k]!))));
  expect(Math.max(...off), `${colors.join(" ")} against ${wanted.join(" ")}`).toBeLessThanOrEqual(2);
}

test("Mark with the highlighter; Yellow and broad at first: H picks it, its strokes are marked as such, and it stays active", async ({ board }) => {
  await board.press("h");
  expect(await board.tool()).toBe("Highlighter");
  await expect(board.toolRow("Highlighter choices").getByRole("button", { name: "Yellow", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(board.toolRow("Highlighter choices").getByRole("button", { name: "Recognise shapes" })).toHaveCount(0);
  await board.drag([[200, 300], [500, 300]]);
  await board.drag([[200, 400], [500, 400]]);
  expect(await board.objects()).toHaveLength(2);
  for (const o of await board.objects()) expect(o).toMatchObject({ type: "stroke", highlight: true, color: YELLOW, width: 24 });
  expect(await board.tool()).toBe("Highlighter");
  await board.press("p");
  await board.drag([[200, 500], [500, 500]]);
  expect(await last(board)).not.toHaveProperty("highlight");
});

test.describe("without the tool selection lock", () => {
  test.use({ keepTool: false });

  test("The highlighter stays: after a stroke it is still the active tool", async ({ board }) => {
    await mark(board, 200, 300, 500, 300);
    expect(await board.tool()).toBe("Highlighter");
    expect(await board.selection()).toEqual([]);
  });
});

test("Dark stays dark; The same while drawing: white takes the colour and dark stays, before and after the release", async ({ board, page }) => {
  const at = await openAreas(board);
  await board.press("h");
  const places = [...MARKED.map(([x]) => at(x, 350)), at(600, 350)];
  const wanted = [...MARKED.map(([, color]) => color), YELLOW];
  await page.mouse.move(...at(210, 350));
  await page.mouse.down();
  await page.mouse.move(...at(700, 350), { steps: 8 });
  await board.frame();
  expectNear(await seen(page, places), wanted);
  await page.mouse.up();
  await board.frame();
  expectNear(await seen(page, places), wanted);
  // The layer it was drawn on is gone.
  await expect(page.locator("canvas")).toHaveCount(2);
});

test("In its place in the drawing order: what is brought to the front covers the mark", async ({ board }) => {
  const at = await openAreas(board);
  await mark(board, ...at(210, 350), ...at(700, 350));
  expect(await board.colorAt(...at(450, 350), 0)).not.toBe("#a5d8ff");
  await board.press("v");
  await board.click(...at(450, 310));
  await board.press("PageUp");
  expect(await board.colorAt(...at(450, 350), 0)).toBe("#a5d8ff");
});

test("One mark over itself: where it crosses itself it is no darker, and two marks are", async ({ board, page }) => {
  await board.press("h");
  await board.toolRow("Highlighter choices").getByRole("button", { name: "Pink", exact: true }).click();
  // Down, round and across itself at (600, 400).
  await board.drag([[600, 300], [600, 500], [700, 500], [700, 400], [500, 400]], { steps: 12 });
  expect(await board.objects()).toHaveLength(1);
  const [once, crossing] = await seen(page, [[600, 340], [600, 400]]);
  expect(crossing).toBe(once);
  await board.drag([[500, 340], [700, 340]]);
  const [twice] = await seen(page, [[600, 340]]);
  expect(twice).not.toBe(once);
});

test("Apart from the pen: each keeps its colour and width", async ({ board }) => {
  await board.style("Red").click();
  await board.press("h");
  await board.toolRow("Highlighter choices").getByRole("button", { name: "Pink", exact: true }).click();
  await board.width(16);
  await board.drag([[200, 300], [500, 300]]);
  expect(await last(board)).toMatchObject({ color: "#faa2c1", width: 16, highlight: true });
  await board.press("p");
  await expect(board.style("Red")).toHaveAttribute("aria-pressed", "true");
  await expect(board.widthField()).toHaveValue("3");
  await board.press("h");
  await expect(board.style("Pink")).toHaveAttribute("aria-pressed", "true");
  await expect(board.widthField()).toHaveValue("16");
  expect(await board.tip(board.button("Highlighter"))).toBe("Highlighter [H] Pink, width 16");
});

test("Another colour for a mark: the next mark has it, and the pen keeps its own", async ({ board }) => {
  await mark(board, 200, 300, 500, 300);
  await board.press("v");
  await board.click(300, 300);
  await expect(board.inspector().getByRole("heading", { name: "Highlighter stroke" })).toBeVisible();
  await expect(board.inspector().getByRole("button", { name: "Tidy up" })).toHaveCount(0);
  await board.lineColour("Highlighter green");
  expect(await last(board)).toMatchObject({ color: "#a9e34b", highlight: true });
  await board.style("Blue").click();
  await board.width(12);
  expect(await last(board)).toMatchObject({ color: "#74c0fc", width: 12, highlight: true });
  await mark(board, 200, 500, 500, 500);
  expect(await last(board)).toMatchObject({ color: "#74c0fc", width: 12 });
  await board.press("p");
  await board.drag([[200, 600], [500, 600]]);
  expect(await last(board)).toMatchObject({ color: "#1e1e1e", width: 3 });
});

test("Straight with Shift; Let go of Shift: the mark is level while the key is held, and the hint bar says so", async ({ board, page }) => {
  await board.press("h");
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(350, 340, { steps: 5 });
  await page.mouse.move(500, 310, { steps: 5 });
  const hints = page.getByRole("status", { name: "Keys" }).or(page.getByLabel("Keys", { exact: true })).first();
  await expect(hints).toContainText("straight, in steps of 45°");
  await page.keyboard.down("Shift");
  await board.frame();
  expect(await board.ink(350, 300, 0)).toBeGreaterThan(200);
  expect(await board.ink(350, 335, 0)).toBe(0);
  await page.keyboard.up("Shift");
  await board.frame();
  expect(await board.ink(350, 335, 0)).toBeGreaterThan(200);
  await page.keyboard.down("Shift");
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await board.frame();
  const { points } = (await last(board)) as unknown as { points: number[] };
  expect(points).toHaveLength(4);
  expect([points[0], points[1], points[3]]).toEqual([200, 300, 300]);
});

test("Give up a mark: Escape before letting go leaves the board as it was", async ({ board, page }) => {
  await board.press("h");
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(500, 300, { steps: 5 });
  await board.press("Escape");
  await expect(page.locator("canvas")).toHaveCount(2);
  await page.mouse.up();
  expect(await board.objects()).toEqual([]);
  expect(await board.tool()).toBe("Highlighter");
});

test("No shape from a mark: neither Recognise shapes nor Tidy up turns it into one", async ({ board }) => {
  await board.button("Recognise shapes").click();
  await mark(board, 200, 300, 500, 302);
  expect(await board.objects()).toHaveLength(1);
  expect(await last(board)).toMatchObject({ type: "stroke", highlight: true });
  await board.button("Recognise shapes").click();
  await board.press("p");
  await board.drag([[200, 500], [500, 500]], { steps: 20 });
  await board.press("v");
  await board.press("Control+a");
  await board.inspector().getByRole("button", { name: "Tidy up" }).click();
  await board.frame();
  expect((await board.objects()).map((o) => o.type)).toEqual(["stroke", "connector"]);
});

test("Like any other stroke: a mark is moved, copied and erased", async ({ board }) => {
  await mark(board, 200, 300, 500, 300);
  await board.press("v");
  await board.drag([[300, 300], [300, 400]]);
  expect((await last(board)).points).toEqual(expect.arrayContaining([200, 400]));
  await board.press("Control+d");
  expect(await board.objects()).toHaveLength(2);
  for (const o of await board.objects()) expect(o).toMatchObject({ highlight: true, color: YELLOW, width: 24 });
  await board.press("Delete");
  expect(await board.objects()).toHaveLength(1);
  await board.press("e");
  await board.drag([[350, 330], [350, 500]], { steps: 20 });
  expect(await board.objects()).toEqual([]);
});

test("A mark in a file: it is saved as one, and opens again as it was", async ({ board }) => {
  await mark(board, 200, 300, 500, 300);
  const [drawn] = await board.objects();
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(20);
  expect(data.objects.find((o) => o.type === "stroke")).toMatchObject({ highlight: true });
  await board.press("Control+a");
  await board.press("Delete");
  await openFile(board, "again.malzeit", JSON.stringify(data));
  expect(await board.objects()).toEqual([drawn]);
});

test("Marks in an SVG; Marks in a PNG: both show the colours of the board", async ({ board, page }) => {
  const at = await openAreas(board);
  await mark(board, ...at(210, 350), ...at(700, 350));
  const exported = async (format: "PNG" | "SVG") => {
    await board.press("Control+Shift+E");
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: `Download ${format}` }).click()]);
    return readFile((await file.path())!);
  };
  const svg = (await exported("SVG")).toString("utf8");
  const [, x, y, width] = /viewBox="(\S+) (\S+) (\S+) /.exec(svg)!.map(Number);
  const places = [250, 350, 450, 600].map((at): [number, number] => [at - x!, 350 - y!]);
  const wanted = [...MARKED.map(([, color]) => color), YELLOW];
  expectNear(await colours(page, `data:image/png;base64,${(await exported("PNG")).toString("base64")}`, places, width!), wanted);
  // A file of its own, in an empty page, as somebody else opens it.
  const other = await page.context().newPage();
  await other.setContent(`<body style="margin: 0">${svg}</body>`);
  expectNear(await seen(other, places), wanted);
  expectNear(await colours(other, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, places, width!), wanted);
  await other.close();
});
