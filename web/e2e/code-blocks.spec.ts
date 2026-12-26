// Code blocks in Markdown (formatted-text spec, "Code blocks", "Long lines of code", "Writing in a
// code block"), their switch in the inspector, and their place in files; export.spec.ts has the exports. The board's
// hook gives the layout, since the tests read no glyphs (web/CLAUDE.md).
import { Board, expect, test } from "./fixtures";
import { openFile, save } from "./files";

interface Line {
  top: number;
  height: number;
  size: number;
  runs: { text: string; x: number; width: number; font: { mono?: true } }[];
  cut?: true;
}

interface Placed {
  layout: { size: number; width: number; height: number; lines: Line[]; panels: { x: number; top: number; w: number; h: number }[] };
  x: number;
  top: number;
}

const MONO = { mono: true };
/** The width of a note's text area: 200 without the padding. */
const AREA = 168;

async function formatted(board: Board, id: string): Promise<Placed> {
  return board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed } }).malzeit.formattedText(id), id);
}

const textOf = (line: Line) => line.runs.map((r) => r.text).join("");
const layoutOf = async (board: Board, id: string) => (await formatted(board, id)).layout;
const object = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;

async function lines(board: Board, text: string): Promise<void> {
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
}

/** Opens a new note in the middle of (x, y) and writes `text`, each line as given. */
async function write(board: Board, text: string, x = 400, y = 400): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await lines(board, text);
}

/** `write`, and finishes the note; returns its id. */
async function note(board: Board, text: string, x?: number, y?: number): Promise<string> {
  await write(board, text, x, y);
  await board.press("Escape");
  return (await board.ids()).at(-1)!;
}

test("A code block in a note: its lines show as typed in one font on one background", async ({ board }) => {
  const id = await note(board, "Run\n```sh\nif **x**\n  - npm\n```");
  const { layout, x, top } = await formatted(board, id);
  expect(layout.lines.map(textOf)).toEqual(["Run", "if **x**", "  - npm"]);
  const [run, ...code] = layout.lines;
  expect(run.runs[0].font).toEqual({});
  for (const line of code) expect(line.runs).toEqual([expect.objectContaining({ font: MONO })]);
  const [panel, ...others] = layout.panels;
  expect(others).toEqual([]);
  expect(panel).toMatchObject({ x: 0, w: AREA });
  expect(panel.top).toBeGreaterThan(run.top + run.height);
  expect(panel.top + panel.h).toBeGreaterThan(code[1].top + code[1].height);
  // The background is drawn: darker than the paper beside it.
  const paper = await board.colorAt(305, 305, 0);
  expect(await board.colorAt(x + AREA - 3, top + panel.top + 3, 0)).not.toBe(paper);
});

test("No closing fence: the block goes to the end of the text", async ({ board }) => {
  const layout = await layoutOf(board, await note(board, "```\na\n# b"));
  expect(layout.lines.map((l) => [textOf(l), l.runs[0].font])).toEqual([["a", MONO], ["# b", MONO]]);
  expect(layout.panels).toHaveLength(1);
});

test("A code block in a centred shape: the code starts at the left on a background as wide as the text area", async ({ board, page }) => {
  await board.press("r");
  await board.drag([[300, 300], [540, 460]]);
  const [id] = await board.ids();
  await board.press("v");
  await page.mouse.dblclick(420, 380);
  await lines(board, "Run\n```\nnpm ci\n```");
  await board.press("Escape");
  const { layout, x } = await formatted(board, id);
  const [run, code] = layout.lines;
  expect(x + run.runs[0].x + run.runs[0].width / 2).toBeCloseTo(420);
  const [panel] = layout.panels;
  expect(x + panel.x + panel.w / 2).toBeCloseTo(420);
  expect(panel.w).toBeGreaterThan(200);
  expect(code.runs[0].x).toBeLessThan(0.5 * layout.size);
});

test("a code block in a text is as wide as the widest line, and on an arrow no wider than its texts", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("t");
  await board.click(300, 300);
  await lines(board, "```\nnpm ci && npm run build && npm test && npm run e2e\n```");
  await board.press("Escape");
  const [text] = await board.ids();
  const { lines: written, panels, width } = await layoutOf(board, text);
  expect(written).toHaveLength(1);
  expect(panels[0].w).toBeCloseTo(width);
  await board.press("a");
  await board.drag([[200, 550], [800, 550]]);
  const arrow = (await board.ids()).at(-1)!;
  await board.press("v");
  await page.mouse.dblclick(500, 550);
  await lines(board, "```\nnpm ci && npm run build\n```");
  await board.press("Escape");
  const [label] = await board.connectorLabels(arrow);
  expect(label.box.w).toBeLessThanOrEqual(200);
  expect(label.lines).toEqual([]);
});

test("A long command: it goes on below, further in, and nothing is lost", async ({ board }) => {
  const command = "docker run --rm --name board --publish 8765:8765 malzeit --port 8765";
  const layout = await layoutOf(board, await note(board, "```\n" + command + "\n```"));
  const [first, ...rest] = layout.lines;
  expect(rest.length).toBeGreaterThan(0);
  expect(layout.lines.map(textOf).join(" ").replace(/ +/g, " ")).toBe(command);
  for (const line of rest) expect(line.runs[0].x).toBeGreaterThan(first.runs[0].x);
  for (const line of layout.lines) for (const run of line.runs) expect(run.x + run.width).toBeLessThanOrEqual(AREA + 0.01);
});

test("Cut long lines off: they end at the edge, the text gets larger, and Ctrl+Z wraps them again", async ({ board, page }) => {
  const id = await note(board, "```\n" + "a_long_name = another_long_name + 1\n".repeat(4) + "```");
  const wrapped = await layoutOf(board, id);
  expect(wrapped.lines.length).toBeGreaterThan(4);
  await board.press("v");
  await board.click(400, 305);
  await expect(await board.style("Wrap")).toHaveAttribute("aria-pressed", "true");
  await (await board.style("Cut off")).click();
  expect(await object(board, id)).toMatchObject({ cutCode: true, w: 200, h: 200 });
  const cut = await layoutOf(board, id);
  expect(cut.lines.map((l) => l.cut)).toEqual([true, true, true, true]);
  expect(cut.size).toBeGreaterThan(wrapped.size);
  expect(cut.panels[0].w).toBe(AREA);
  // Nothing dark right of the background, up to the note's edge.
  await board.press("Escape");
  await board.frame();
  expect(await board.darkPixels(492, 400, 6)).toBe(0);
  expect(await board.darkPixels(470, 400, 12)).toBeGreaterThan(0);
  await page.keyboard.press("Control+z");
  expect(await object(board, id)).not.toHaveProperty("cutCode");
});

test("The switch for long lines: it shows for objects with a code block only, and sets all of them", async ({ board, page }) => {
  const plain = await note(board, "`one`", 300, 300);
  const first = await note(board, "```\na\n```", 550, 300);
  const second = await note(board, "```\nb\n```", 300, 550);
  await board.press("v");
  await board.click(300, 205);
  expect(await board.selection()).toEqual([plain]);
  await expect(await board.style("Plain")).toBeVisible();
  await expect(await board.style("Wrap")).toHaveCount(0);
  await board.click(550, 205);
  await (await board.style("Cut off")).click();
  await page.keyboard.down("Shift");
  await board.click(300, 455);
  await page.keyboard.up("Shift");
  await expect(await board.style("Wrap")).toHaveAttribute("aria-pressed", "false");
  await expect(await board.style("Cut off")).toHaveAttribute("aria-pressed", "false");
  await (await board.style("Cut off")).click();
  for (const id of [first, second]) expect(await object(board, id)).toMatchObject({ cutCode: true });
  await (await board.style("Plain")).click();
  await expect(await board.style("Cut off")).toHaveCount(0);
});

test("Cut off lines come back: a saved note still cuts them off", async ({ board }) => {
  const id = await note(board, "```\na\n```");
  await board.press("v");
  await board.click(400, 305);
  await (await board.style("Cut off")).click();
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(18);
  await board.press("Delete");
  await openFile(board, "code.malzeit", JSON.stringify(data), { answer: "Replace" });
  expect(await object(board, id)).toMatchObject({ cutCode: true });
});

test("Enter in a code block: the next line has the same indent and no marker", async ({ board, page }) => {
  await write(board, "```\n  - a");
  await page.keyboard.press("Enter");
  await page.keyboard.type("b");
  await expect(board.noteField()).toHaveValue("```\n  - a\n  b");
});

test("Tab in a code block: it indents and stays in the field, and Shift+Tab takes the indent away", async ({ board, page }) => {
  await write(board, "```\n");
  await page.keyboard.press("Tab");
  await page.keyboard.type("a");
  await expect(board.noteField()).toHaveValue("```\n  a");
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(board.noteField()).toHaveValue("```\na");
  // Nothing more to take: the line stays, and so does the focus.
  await page.keyboard.press("Shift+Tab");
  await expect(board.noteField()).toHaveValue("```\na");
  await expect(board.noteField()).toBeFocused();
});

test("Formatting keys in a code block: Ctrl+B changes nothing", async ({ board, page }) => {
  await write(board, "```\nword");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Control+b");
  await expect(board.noteField()).toHaveValue("```\nword");
});
