// Markdown in shapes and texts (shape-text and text-tool specs), the alignment of a shape's text,
// their controls in the inspector and their place in files. The board's hook gives the formatted
// text in its place, since the tests read no glyphs (web/CLAUDE.md).
import { FORMAT_VERSION } from "../src/engine/format";
import { Board, expect, test, toolbar } from "./fixtures";
import { openFile, save } from "./files";

interface Line {
  top: number;
  height: number;
  size: number;
  runs: { text: string; x: number; width: number; font: { bold?: true }; link?: string }[];
  marker?: { kind: string; x: number };
}

interface Placed {
  layout: { size: number; width: number; height: number; lines: Line[] };
  x: number;
  top: number;
}

const PLAN = "https://example.com/plan";
const BOLD = { bold: true };

async function formatted(board: Board, id: string): Promise<Placed | null> {
  return board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed | null } }).malzeit.formattedText(id), id);
}

const textOf = (line: Line) => line.runs.map((r) => r.text).join("");

function field(board: Board) {
  return board.page.getByRole("textbox", { name: "Shape text" });
}

/** Draws a rectangle with its top left corner at (x, y), and returns its id. */
async function rect(board: Board, x = 300, y = 300, w = 200, h = 100): Promise<string> {
  await board.press("r");
  await board.drag([[x, y], [x + w, y + h]]);
  const ids = await board.ids();
  return ids[ids.length - 1];
}

/** Opens the shape at (x, y) and types `text`, lines broken as typed. */
async function type(board: Board, text: string, x = 400, y = 350): Promise<void> {
  await board.press("v");
  await board.page.mouse.dblclick(x, y);
  await expect(field(board)).toBeFocused();
  await lines(board, text);
}

async function lines(board: Board, text: string): Promise<void> {
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
}

/** Writes `text` with the text tool at (x, y) and returns its id. */
async function text(board: Board, words: string, x = 300, y = 300): Promise<string> {
  await board.press("t");
  await board.click(x, y);
  await lines(board, words);
  await board.press("Escape");
  const ids = await board.ids();
  return ids[ids.length - 1];
}

const object = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;

test("A bold label: API is bold in the middle of the rectangle, without the stars", async ({ board }) => {
  const id = await rect(board);
  await type(board, "**API**");
  await board.press("Escape");
  expect(await object(board, id)).toMatchObject({ text: "**API**", markdown: true });
  const { layout, x, top } = (await formatted(board, id))!;
  const [line] = layout.lines;
  expect(line.runs).toEqual([expect.objectContaining({ text: "API", font: BOLD })]);
  expect(x + line.runs[0].x + line.runs[0].width / 2).toBeCloseTo(400);
  expect(top + layout.height / 2).toBeCloseTo(350);
  expect(await board.darkPixels(400, 350, 15)).toBeGreaterThan(20);
});

test("Bold with a key in a shape: Ctrl+B puts the stars around the selected word", async ({ board, page }) => {
  await rect(board);
  await type(board, "API");
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Control+b");
  await expect(field(board)).toHaveValue("**API**");
});

test("A link in a shape without fill: Ctrl+click opens it, and a click there picks nothing", async ({ board, page, context }) => {
  await context.route("https://example.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>plan</p>" }));
  const id = await rect(board);
  await type(board, `[plan](${PLAN})`);
  await board.press("Escape");
  await board.press("Escape");
  expect((await formatted(board, id))!.layout.lines[0].runs[0].link).toBe(PLAN);
  await board.click(400, 350);
  expect(await board.selection()).toEqual([]);
  const opened = context.waitForEvent("page");
  await page.keyboard.down("Control");
  await board.click(400, 350);
  await page.keyboard.up("Control");
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe(PLAN);
  await tab.close();
});

test("A growing shape with a link: it grows for the source and goes back for the link", async ({ board }) => {
  const id = await rect(board, 300, 300, 200, 60);
  await type(board, "a", 400, 330);
  await board.press("Escape");
  await board.click(300, 330);
  await (await board.style("Grow")).click();
  await type(board, ` [plan](${PLAN}/${"long/".repeat(20)})`, 400, 330);
  await expect.poll(async () => (await object(board, id)).h).toBeGreaterThan(100);
  await board.press("Escape");
  expect(await object(board, id)).toMatchObject({ w: 200, h: 60 });
  await board.press("Control+z");
  expect(await object(board, id)).toMatchObject({ text: "a", h: 60 });
});

test("A list in a centred shape: the bullets are below each other, away from the edge", async ({ board }) => {
  const id = await rect(board, 300, 300, 300, 150);
  await type(board, "Release\n- a\n- longer", 450, 375);
  await board.press("Escape");
  const { layout, x } = (await formatted(board, id))!;
  const [release, a, longer] = layout.lines;
  expect(x + release.runs[0].x + release.runs[0].width / 2).toBeCloseTo(450);
  expect(a.marker!.x).toBe(longer.marker!.x);
  expect(a.runs[0].x).toBe(longer.runs[0].x);
  expect(a.marker!.x).toBeGreaterThan(40);
});

test("Align the text left: it starts at the left, also while writing, and Ctrl+Z centres it", async ({ board }) => {
  const id = await rect(board);
  await type(board, "API");
  await expect(field(board)).toHaveCSS("text-align", "center");
  await board.press("Escape");
  await board.click(300, 350);
  await expect(await board.style("Text centre")).toHaveAttribute("aria-pressed", "true");
  await (await board.style("Text left")).click();
  expect(await object(board, id)).toMatchObject({ textAlign: "left" });
  await board.press("Escape");
  expect(await board.darkPixels(325, 350, 12)).toBeGreaterThan(10);
  expect(await board.darkPixels(400, 350, 15)).toBe(0);
  await type(board, "");
  await expect(field(board)).toHaveCSS("text-align", "left");
  await board.press("Escape");
  await board.press("Control+z");
  expect(await object(board, id)).not.toHaveProperty("textAlign");
  expect(await board.darkPixels(400, 350, 15)).toBeGreaterThan(10);
});

test("Align several shapes: left aligns both in one step", async ({ board }) => {
  const one = await rect(board, 200, 200);
  await type(board, "one", 300, 250);
  await board.press("Escape");
  await board.click(200, 250);
  await (await board.style("Text left")).click();
  const two = await rect(board, 500, 200);
  await type(board, "**two**", 600, 250);
  await board.press("Escape");
  await board.press("Control+a");
  await expect(await board.style("Text left")).toHaveAttribute("aria-pressed", "false");
  await expect(await board.style("Text centre")).toHaveAttribute("aria-pressed", "false");
  await (await board.style("Text left")).click();
  for (const id of [one, two]) expect(await object(board, id)).toMatchObject({ textAlign: "left" });
  expect((await formatted(board, two))!.layout.lines[0].runs[0].x).toBe(0);
  await board.press("Control+z");
  expect(await object(board, one)).toMatchObject({ textAlign: "left" });
  expect(await object(board, two)).not.toHaveProperty("textAlign");
});

test("Turn Markdown off for a shape: Plain shows the stars, and Ctrl+Z the bold word", async ({ board }) => {
  const id = await rect(board);
  await type(board, "**API**");
  await board.press("Escape");
  await board.click(300, 350);
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "true");
  await (await board.style("Plain")).click();
  expect(await object(board, id)).not.toHaveProperty("markdown");
  expect(await formatted(board, id)).toBeNull();
  await board.press("Control+z");
  expect(await formatted(board, id)).not.toBeNull();
});

test("Plain shapes drawn next: the rectangle shows its stars, and notes keep Markdown", async ({ board, page }) => {
  await board.press("r");
  await (await board.style("Plain")).click();
  const id = await rect(board);
  await type(board, "*a*");
  // The formatting keys are off as well.
  await page.keyboard.press("Control+b");
  await expect(field(board)).toHaveValue("*a*");
  await board.press("Escape");
  expect(await object(board, id)).not.toHaveProperty("markdown");
  await board.press("t");
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "true");
  await board.press("n");
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "true");
});

test("A bold word in a text: today is bold, without the stars", async ({ board }) => {
  const id = await text(board, "ship **today**");
  const { layout, x, top } = (await formatted(board, id))!;
  expect([x, top]).toEqual([300, 300]);
  expect(layout.lines.map((l) => l.runs.map((r) => [r.text, r.font]))).toEqual([[["ship ", {}], ["today", BOLD]]]);
  expect(await board.darkPixels(310, 315, 8)).toBeGreaterThan(5);
});

test("A list in a text: Enter starts the next item, and both show bullets", async ({ board, page }) => {
  await board.press("t");
  await board.click(300, 300);
  await page.keyboard.type("- a");
  await page.keyboard.press("Enter");
  await page.keyboard.type("b");
  await expect(board.textField()).toHaveValue("- a\n- b");
  await board.press("Escape");
  const [id] = await board.ids();
  expect((await formatted(board, id))!.layout.lines.map((l) => [l.marker?.kind, textOf(l)])).toEqual([
    ["bullet", "a"],
    ["bullet", "b"],
  ]);
});

test("A heading in a text: it is larger, and a click on either line selects the text", async ({ board }) => {
  const id = await text(board, "# Plan\nship");
  const { layout } = (await formatted(board, id))!;
  const [plan, ship] = layout.lines;
  expect(plan.runs[0].font).toEqual(BOLD);
  expect(ship.size).toBe(24);
  expect(plan.size).toBeGreaterThan(30);
  await board.press("v");
  // The foot of the second line lies below two lines of the text's own size.
  const foot = 300 + layout.height - 4;
  expect(foot).toBeGreaterThan(300 + 2 * 30);
  for (const y of [310, foot]) {
    await board.click(305, y);
    expect(await board.selection()).toEqual([id]);
    await board.press("Escape");
  }
});

test("Turn Markdown off for a text: Plain shows the stars, and Ctrl+Z the bold word", async ({ board }) => {
  const id = await text(board, "**today**");
  await board.press("v");
  await board.click(310, 315);
  await (await board.style("Plain")).click();
  expect(await object(board, id)).not.toHaveProperty("markdown");
  expect(await formatted(board, id)).toBeNull();
  await board.press("Control+z");
  expect(await formatted(board, id)).not.toBeNull();
});

test("the switch applies to the new text that is open @regression", async ({ board, page }) => {
  await board.press("t");
  await board.click(300, 300);
  await page.keyboard.type("**a**");
  await (await board.style("Plain")).click();
  await expect(board.textField()).toBeFocused();
  await board.deselect();
  expect((await board.objects())[0]).not.toHaveProperty("markdown");
});

test("The shape tool shows Markdown: Markdown is pressed, and there is no alignment", async ({ board }) => {
  await board.press("r");
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "false");
  await expect(await board.style("Text left")).toHaveCount(0);
});

test("A plain and a Markdown shape selected: neither is pressed, and Markdown turns it on for both", async ({ board }) => {
  await rect(board);
  await board.press("t");
  await (await board.style("Plain")).click();
  await text(board, "*b*", 300, 500);
  await board.press("v");
  await board.press("Control+a");
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "false");
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "false");
  await expect(board.quickBar().getByRole("button", { name: "Markdown" })).toHaveCount(0);
  await (await board.style("Markdown")).click();
  expect((await board.objects()).map((o) => o.markdown)).toEqual([true, true]);
});

test("Shape text comes back: a left-aligned Markdown rectangle and a plain text open as they were", async ({ board, browser, baseURL }) => {
  const shape = await rect(board);
  await type(board, "**API**");
  await board.press("Escape");
  await board.click(300, 350);
  await (await board.style("Text left")).click();
  await board.press("t");
  await (await board.style("Plain")).click();
  const plain = await text(board, "**off**", 300, 500);
  const objects = await board.objects();
  const { name, data } = await save(board);
  expect(data.malzeit).toBe(FORMAT_VERSION);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(toolbar(other.page)).toBeVisible();
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  expect((await formatted(other, shape))!.layout.lines[0].runs[0]).toMatchObject({ text: "API", x: 0, font: BOLD });
  expect(await formatted(other, plain)).toBeNull();
  await context.close();
});
