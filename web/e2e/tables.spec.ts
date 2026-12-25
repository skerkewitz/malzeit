// Tables in Markdown (formatted-text spec, "Tables" to "Formatting keys in a table"), in an SVG
// (board-export) and in a converted flowchart (shapes-to-mermaid). The board's hook gives the layout, since the
// tests read no glyphs (web/CLAUDE.md).
import { readFileSync } from "node:fs";
import { openFile } from "./files";
import { Board, expect, test } from "./fixtures";

interface Placed {
  layout: {
    size: number;
    width: number;
    height: number;
    lines: { top: number; height: number; runs: { text: string; x: number; width: number; font: { bold?: true }; link?: string }[] }[];
    rules: { x: number; y: number; w: number; h: number }[];
  };
  x: number;
  top: number;
}

/** The width of a note's text area: 200 without the padding. */
const AREA = 168;
const WIDE = "| Who | What |\n|---|---|\n| Anna | the login page and all of its translations |";

const placed = (board: Board, id: string): Promise<Placed> =>
  board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed } }).malzeit.formattedText(id), id);
const cells = ({ layout }: Placed) => layout.lines.map((line) => line.runs.map((r) => r.text));

/** Opens a new note in the middle of (400, 400), or a text further left, so that a wide one stays clear
 * of the side panel in any font, and writes `text`. */
async function write(board: Board, text: string, tool: "n" | "t" = "n"): Promise<void> {
  await board.press(tool);
  await board.click(tool === "t" ? 60 : 400, 400);
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
}

async function written(board: Board, text: string, tool?: "n" | "t"): Promise<string> {
  await write(board, text, tool);
  await board.press("Escape");
  return (await board.ids()).at(-1)!;
}

async function exportSvg(board: Board): Promise<string> {
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  return readFileSync((await file.path())!, "utf8");
}

test("A table in a note; A column of numbers: a grid with a bold header, a column aligned right, and no pipes", async ({ board }) => {
  const id = await written(board, "| Who | Days |\n|:----|-----:|\n| **Anna** | 3 |");
  const table = await placed(board, id);
  expect(cells(table)).toEqual([["Who", "Days"], ["Anna", "3"]]);
  const [[who, days], [anna, three]] = table.layout.lines.map((l) => l.runs);
  expect([who, days, anna, three].map((r) => !!r.font.bold)).toEqual([true, true, true, false]);
  expect(anna.x).toBeCloseTo(who.x);
  expect(three.x + three.width).toBeCloseTo(days.x + days.width);
  // The grid is drawn: darker than the paper on the line below the header, away from its columns.
  expect(table.layout.rules).toHaveLength(6);
  const [, header] = table.layout.rules;
  await board.press("v");
  await board.click(800, 650);
  await board.frame();
  const x = table.x + who.x + 2;
  expect(await board.colorAt(x, table.top + header.y + header.h / 2, 0)).not.toBe(await board.colorAt(305, 305, 0));
});

test("A link in a table: Ctrl+click on the second column opens it", async ({ board, context }) => {
  await context.route("https://example.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>plan</p>" }));
  const id = await written(board, "|a|b|\n|-|-|\n|x|[plan](https://example.com/plan)|");
  const { layout, x, top } = await placed(board, id);
  const line = layout.lines[1];
  const run = line.runs[1];
  expect(run.link).toBe("https://example.com/plan");
  await board.press("v");
  const opened = context.waitForEvent("page");
  await board.page.keyboard.down("Control");
  await board.click(x + run.x + run.width / 2, top + line.top + line.height / 2);
  await board.page.keyboard.up("Control");
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe("https://example.com/plan");
  await tab.close();
});

test("No line of hyphens: both lines show as typed", async ({ board }) => {
  const table = await placed(board, await written(board, "| a | b |\n| 1 | 2 |"));
  expect(cells(table)).toEqual([["| a | b |"], ["| 1 | 2 |"]]);
  expect(table.layout.rules).toEqual([]);
});

test("Missing and extra cells: the short row is filled up and the long one is cut", async ({ board }) => {
  const table = await placed(board, await written(board, "| a | b |\n|---|---|\n| 1 |\n| 1 | 2 | 3 |"));
  expect(cells(table)).toEqual([["a", "b"], ["1"], ["1", "2"]]);
  // Four lines across and three down.
  expect(table.layout.rules).toHaveLength(7);
});

test("A wide table in a note: the words wrap in their cell, whole, inside the note", async ({ board }) => {
  const { layout } = await placed(board, await written(board, WIDE));
  expect(layout.width).toBeCloseTo(AREA);
  expect(layout.height).toBeLessThanOrEqual(AREA);
  const [, first, ...rest] = layout.lines;
  expect(rest.length).toBeGreaterThan(0);
  expect([first.runs[1].text, ...rest.map((l) => l.runs[0].text)].join(" ")).toBe("the login page and all of its translations");
  for (const line of layout.lines) for (const run of line.runs) expect(run.x + run.width).toBeLessThanOrEqual(AREA);
});

test("A wide table in a text: each row is one line, and the box is as wide as the table", async ({ board, page }) => {
  const id = await written(board, WIDE, "t");
  const table = await placed(board, id);
  expect(cells(table)).toEqual([["Who", "What"], ["Anna", "the login page and all of its translations"]]);
  await board.press("v");
  await board.click(400, 650);
  expect(await board.selection()).toEqual([]);
  // The end of the last cell belongs to the text.
  await page.mouse.click(table.x + table.layout.width - 8, table.top + table.layout.height - 8);
  expect(await board.selection()).toEqual([id]);
});

test("A wide table in a text with a width: the table is as wide as the text, and the words wrap in their cell", async ({ board }) => {
  const id = await written(board, WIDE, "t");
  await board.press("v");
  await board.press("Control+a");
  const width = board.inspector().getByRole("spinbutton", { name: "Text width" });
  await width.fill("250");
  await width.press("Enter");
  await expect.poll(async () => (await placed(board, id)).layout.width).toBeCloseTo(250);
  const { layout } = await placed(board, id);
  expect(layout.lines.length).toBeGreaterThan(2);
  for (const line of layout.lines) for (const run of line.runs) expect(run.x + run.width).toBeLessThanOrEqual(250);
});

test("a table in a shape is centred as a block, and one on an arrow lies in its gap", { tag: "@regression" }, async ({ board }) => {
  const line = { color: "#1e1e1e", width: 2 };
  const text = "|a|b|\n|-|-|\n|1|2|";
  await openFile(board, "tables.malzeit", JSON.stringify({ malzeit: 17, objects: [
    { id: "s", type: "shape", shape: "rect", x: 200, y: 200, w: 300, h: 160, text, markdown: true, ...line },
    { id: "c", type: "connector", x1: 200, y1: 500, x2: 700, y2: 500, text, markdown: true, ...line },
  ] }));
  await expect.poll(async () => (await board.objects()).length).toBe(2);
  const { layout, x } = await placed(board, "s");
  const [left, right] = [layout.rules.at(-3)!, layout.rules.at(-1)!];
  expect(x + (left.x + right.x + right.w) / 2).toBeCloseTo(350);
  const [label] = await board.connectorLabels("c");
  expect(label.lines).toEqual([]);
  expect(label.box.x + label.box.w / 2).toBeCloseTo(450);
});

test("Bold a row: each cell gets its own marks, and a second Ctrl+B takes them away", async ({ board, page }) => {
  const head = "| Who | What |\n|---|---|\n";
  await write(board, `${head}| Anna | Export |`);
  // Character by character: the row wraps in the field, and Home would stop at the wrap.
  for (let i = 0; i < "| Anna | Export |".length; i++) await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Control+b");
  await expect(board.noteField()).toHaveValue(`${head}| **Anna** | **Export** |`);
  await page.keyboard.press("Control+b");
  await expect(board.noteField()).toHaveValue(`${head}| Anna | Export |`);
  await page.keyboard.press("Control+End");
  await page.keyboard.press("Enter");
  await expect(board.noteField()).toHaveValue(`${head}| Anna | Export |\n`);
});

test("A table in an SVG: the cells are texts over a grid, without pipes", async ({ board }) => {
  await written(board, "| a | b |\n|---|---|\n| 1 | 2 |");
  const svg = await exportSvg(board);
  const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map((m) => [m[2], m[1].includes("bold")]);
  expect(texts).toEqual([["a", true], ["b", true], ["1", false], ["2", false]]);
  // One path with the three lines across and the three down.
  const grid = [...svg.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1].match(/M/g)!.length);
  expect(grid).toContain(6);
});

test("A table goes along as typed: the diagram shows its three lines", async ({ board, page }) => {
  await openFile(board, "flow.malzeit", JSON.stringify({ malzeit: 17, objects: [
    { id: "a", type: "shape", shape: "rect", x: 200, y: 200, w: 240, h: 120, color: "#1e1e1e", width: 2, markdown: true, text: "| a | b |\n|---|---|\n| 1 | 2 |" },
  ] }));
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  await board.press("Control+a");
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Convert to Mermaid" }).click();
  await expect.poll(async () => (await board.objects()).length).toBe(2);
  const svg = await exportSvg(board);
  const texts = await page.evaluate((svg) => [...new DOMParser().parseFromString(svg, "image/svg+xml").querySelectorAll("text")].map((t) => t.textContent).join("").replace(/\s+/g, ""), svg);
  expect(texts).toContain("|a|b||---|---||1|2|");
});
