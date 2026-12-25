// Markdown in sticky notes (formatted-text spec), the switch in the inspector (inspector spec) and
// its place in files (board-files spec). The board's hook gives the layout of a note's formatted
// text, since the tests read no glyphs (web/CLAUDE.md).
import { Board, expect, test, toolbar } from "./fixtures";
import { openFile, save } from "./files";

interface Run {
  text: string;
  x: number;
  font: { bold?: true; italic?: true; mono?: true };
  strike?: true;
  code?: true;
}

interface Line {
  top: number;
  height: number;
  size: number;
  runs: Run[];
  marker?: { kind: string; x: number; checked?: boolean };
}

interface Layout {
  size: number;
  height: number;
  lines: Line[];
}

/** Places a note centred on (x, y), writes `text` and finishes it; returns its id. Lines are
 * broken with Shift+Enter, as Enter in a list item would start the next item itself. */
async function note(board: Board, x: number, y: number, text: string): Promise<string> {
  await board.press("n");
  await board.click(x, y);
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
  await board.press("Escape");
  const objects = await board.objects();
  return objects[objects.length - 1].id;
}

async function layoutOf(board: Board, id: string): Promise<Layout | null> {
  return board.page.evaluate((id) => (window as unknown as { malzeit: { noteLayout(id: string): Layout | null } }).malzeit.noteLayout(id), id);
}

const textOf = (line: Line) => line.runs.map((r) => r.text).join("");

/** Where the text of the note at (300, 300), 200 wide, starts on the page. */
const TEXT_LEFT = 316;
const textTop = (layout: Layout) => 300 + (200 - layout.height) / 2;

test("A checklist: an empty and a ticked box before the items, without brackets", async ({ board }) => {
  const id = await note(board, 400, 400, "- [ ] slides\n- [x] room");
  expect((await board.objects())[0]).toMatchObject({ text: "- [ ] slides\n- [x] room", markdown: true });
  const layout = (await layoutOf(board, id))!;
  expect(layout.lines.map((l) => [l.marker?.kind, l.marker?.checked, textOf(l)])).toEqual([
    ["check", false, "slides"],
    ["check", true, "room"],
  ]);
  // The middle of the empty box is empty, the ticked one has its tick there.
  const middle = (line: Line) => [TEXT_LEFT + line.marker!.x + 0.45 * line.size, textTop(layout) + line.top + line.height / 2] as const;
  expect(await board.darkPixels(...middle(layout.lines[0]), 3)).toBe(0);
  expect(await board.darkPixels(...middle(layout.lines[0]), 0.4 * layout.size)).toBeGreaterThan(5);
  expect(await board.darkPixels(...middle(layout.lines[1]), 4)).toBeGreaterThan(0);
});

test("Bold and a heading: the heading larger and bold, the bold word bold, no marks", async ({ board }) => {
  const id = await note(board, 400, 400, "# Plan\nship **today**");
  const [heading, ...body] = (await layoutOf(board, id))!.lines;
  expect(heading.runs).toEqual([expect.objectContaining({ text: "Plan", font: { bold: true } })]);
  expect(heading.size).toBeGreaterThan(body[0].size);
  // "ship" and "today" share a line or not, depending on the browser's font.
  expect(body.flatMap((l) => l.runs).map((r) => [r.text.trim(), r.font])).toEqual([
    ["ship", {}],
    ["today", { bold: true }],
  ]);
});

test("Small headings: the third level is larger than the text, the fourth only bold", async ({ board }) => {
  const id = await note(board, 400, 400, "### Plan\n#### Rooms\ntoday");
  const [plan, rooms, today] = (await layoutOf(board, id))!.lines;
  expect([plan, rooms, today].map((l) => l.runs.map((r) => [r.text, r.font]))).toEqual([[["Plan", { bold: true }]], [["Rooms", { bold: true }]], [["today", {}]]]);
  expect(plan.size).toBeGreaterThan(today.size);
  expect(rooms.size).toBe(today.size);
});

test("A star on its own: it shows as typed", async ({ board }) => {
  const id = await note(board, 400, 400, "2 * 3");
  expect((await layoutOf(board, id))!.lines.map(textOf)).toEqual(["2 * 3"]);
});

test("A Markdown note is aligned left: both lines start at the note's padding", async ({ board }) => {
  const id = await note(board, 400, 400, "a\nlonger line");
  const layout = (await layoutOf(board, id))!;
  // "longer line" may wrap, depending on the browser's font; every line starts at the padding.
  expect(layout.lines.length).toBeGreaterThanOrEqual(2);
  for (const line of layout.lines) expect(line.runs[0].x).toBe(0);
  const [short, long] = layout.lines;
  const top = textTop(layout);
  expect(await board.darkPixels(TEXT_LEFT + 8, top + short.top + short.height / 2, 8)).toBeGreaterThan(5);
  expect(await board.darkPixels(TEXT_LEFT + 8, top + long.top + long.height / 2, 8)).toBeGreaterThan(5);
  // The short line has nothing in the middle of the note, where a centred one would be.
  expect(await board.darkPixels(420, top + short.top + short.height / 2, 10)).toBe(0);
});

test("Open a formatted note: the field shows the source aligned left, and Escape the formatted text again", async ({ board, page }) => {
  const id = await note(board, 400, 400, "**today**");
  await board.click(450, 450);
  await expect(board.noteField()).toHaveValue("**today**");
  await expect(board.noteField()).toHaveCSS("text-align", "left");
  await page.keyboard.type("!");
  await board.press("Escape");
  expect((await layoutOf(board, id))!.lines[0].runs.map((r) => [r.text, r.font])).toEqual([
    ["today", { bold: true }],
    ["!", {}],
  ]);
});

test("Turn Markdown off for a note: Plain shows the text as typed, and Ctrl+Z turns it back on", async ({ board }) => {
  const id = await note(board, 400, 400, "**today**");
  await board.press("v");
  await board.click(400, 450);
  expect(await board.selection()).toEqual([id]);
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "true");
  await (await board.style("Plain")).click();
  expect((await board.objects())[0]).not.toHaveProperty("markdown");
  expect(await layoutOf(board, id)).toBeNull();
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "true");
  // Centred now: the stars and the word cross the middle of the note.
  await board.press("Escape");
  expect(await board.darkPixels(400, 400, 10)).toBeGreaterThan(5);
  await board.press("Control+z");
  expect((await board.objects())[0]).toMatchObject({ markdown: true });
  expect(await layoutOf(board, id)).not.toBeNull();
});

test("Plain notes placed next: with Plain picked for the note tool, a new note shows its marks", async ({ board, page }) => {
  await board.press("n");
  await (await board.style("Plain")).click();
  await board.click(400, 400);
  await expect(board.noteField()).toHaveCSS("text-align", "center");
  await page.keyboard.type("**a**");
  await board.press("Escape");
  const [placed] = await board.objects();
  expect(placed).toMatchObject({ text: "**a**" });
  expect(placed).not.toHaveProperty("markdown");
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "true");
});

test("the switch turns Markdown on for the open note, also when new notes have it @regression", async ({ board, page }) => {
  await board.press("n");
  await (await board.style("Plain")).click();
  await board.click(400, 400);
  await page.keyboard.type("**a**");
  await (await board.style("Markdown")).click();
  await expect(board.noteField()).toHaveCSS("text-align", "left");
  await expect(board.noteField()).toBeFocused();
  await board.deselect();
  expect((await board.objects())[0]).toMatchObject({ text: "**a**", markdown: true });
});

test("The note tool shows Markdown: Markdown is pressed below the note colours after the page loads", async ({ board }) => {
  await board.press("n");
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "false");
  // The quick bar has no switch.
  await note(board, 400, 400, "a");
  await board.press("v");
  await board.click(400, 450);
  await expect(board.quickBar().getByRole("button", { name: "Markdown" })).toHaveCount(0);
});

test("A plain and a Markdown note selected: neither is pressed, and Markdown turns it on for both", async ({ board }) => {
  await note(board, 300, 300, "*a*");
  await (await board.style("Plain")).click();
  await note(board, 600, 300, "*b*");
  await board.press("v");
  await board.press("Control+a");
  expect(await board.selection()).toHaveLength(2);
  await expect(await board.style("Markdown")).toHaveAttribute("aria-pressed", "false");
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "false");
  await (await board.style("Markdown")).click();
  expect((await board.objects()).map((o) => o.markdown)).toEqual([true, true]);
});

test("Markdown comes back: a saved note with Markdown on and one with it off open as they were", async ({ board, browser, baseURL }) => {
  await note(board, 300, 300, "**on**");
  await (await board.style("Plain")).click();
  await note(board, 600, 300, "**off**");
  const objects = await board.objects();
  const { name, data } = await save(board);
  expect(data.objects.map((o) => o.markdown)).toEqual([true, undefined]);
  const context = await browser.newContext({ baseURL: baseURL! });
  const other = new Board(await context.newPage());
  await other.page.goto("/?test");
  await expect(toolbar(other.page)).toBeVisible();
  await openFile(other, name, JSON.stringify(data));
  expect(await other.objects()).toEqual(objects);
  expect((await layoutOf(other, objects[0].id))!.lines[0].runs[0]).toMatchObject({ text: "on", font: { bold: true } });
  expect(await layoutOf(other, objects[1].id)).toBeNull();
  await context.close();
});
