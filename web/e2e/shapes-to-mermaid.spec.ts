// shapes-to-mermaid, and "Convert to Mermaid in the More menu" of quick-bar: a flowchart drawn on the
// board becomes a Mermaid diagram beside it. What the source says is in tests/flowchartSource.test.ts.
import { readFileSync } from "node:fs";
import type { Locator } from "@playwright/test";
import { Board, type BoardObject, expect, test } from "./fixtures";
import { openFile } from "./files";

type Place = { id: string; x: number; y: number; w: number; h: number };
type Diagram = BoardObject & Place & { source: string; look?: string };

const LINE = { color: "#1e1e1e", width: 3 };
const shape = (id: string, x: number, y: number, text: string, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y, w: 140, h: 80, ...LINE, text, textSize: 16, ...more });
const note = (id: string, x: number, y: number, text: string) => ({ id, type: "note", x, y, w: 120, h: 120, text, color: "#ffec99" });
/** An arrow from the right side of one object to the left side of another, or to nothing. */
const arrow = (id: string, from: Place, to: Place | null, more: object = {}) => ({
  id,
  type: "connector",
  x1: from.x + from.w,
  y1: from.y + from.h / 2,
  start: { id: from.id, fx: 1, fy: 0.5 },
  x2: to ? to.x : from.x + from.w + 60,
  y2: to ? to.y + to.h / 2 : from.y,
  ...(to && { end: { id: to.id, fx: 0, fy: 0.5 } }),
  ...LINE,
  endHead: "arrow",
  ...more,
});

const more = (board: Board): Locator => board.page.getByRole("menu", { name: "More", exact: true });
const item = (board: Board): Locator => more(board).getByRole("menuitem", { name: "Convert to Mermaid" });
const notice = (board: Board): Locator => board.page.getByRole("alert").filter({ hasText: "leaves out" });

async function openMore(board: Board): Promise<void> {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await expect(more(board)).toBeVisible();
}

async function openObjects(board: Board, objects: object[]): Promise<void> {
  await openFile(board, "flow.malzeit", JSON.stringify({ malzeit: 17, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
}

/** Opens a board of `objects`, converts all of them and returns the diagram. */
async function converted(board: Board, objects: object[]): Promise<Diagram> {
  await openObjects(board, objects);
  await board.press("Control+a");
  return convertSelection(board);
}

async function convertSelection(board: Board): Promise<Diagram> {
  const count = (await board.objects()).length;
  await openMore(board);
  await item(board).click();
  await expect.poll(async () => (await board.objects()).length).toBe(count + 1);
  return (await board.objects()).at(-1) as Diagram;
}

/** The SVG of the selected diagram, as the export draws it. */
async function drawing(board: Board): Promise<string> {
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  return readFileSync((await file.path())!, "utf8");
}

/** The texts in `svg`, without blanks: one at which a line wraps is not in the drawing. */
async function textsIn(board: Board, svg: string): Promise<string> {
  return board.page.evaluate((svg) => [...new DOMParser().parseFromString(svg, "image/svg+xml").querySelectorAll("text")].map((t) => t.textContent).join("\n").replace(/\s+/g, ""), svg);
}

test("A flowchart drawn on the board; Undo the conversion: the diagram stands right of the shapes, selected, and goes in one step", async ({ board }) => {
  await board.press("r");
  await board.drag([[150, 300], [310, 380]]);
  await board.chooseShape("Diamond");
  await board.drag([[450, 280], [610, 400]]);
  await board.press("v");
  for (const [x, y, text] of [[150, 320, "Check order"], [450, 340, "In stock?"]] as const) {
    await board.click(x, y);
    await board.press("Enter");
    await board.page.keyboard.type(text);
    await board.press("Escape");
  }
  await board.press("a");
  await board.drag([[310, 340], [450, 340]]);
  await board.press("v");
  await board.press("Control+a");
  const before = await board.objects();
  expect(before).toHaveLength(3);
  const diagram = await convertSelection(board);
  expect(diagram.source).toBe('flowchart LR\n  checkOrder["Check order"]\n  inStock{"In stock?"}\n  checkOrder --> inStock');
  expect(diagram.x).toBeGreaterThan(610);
  expect(await board.selection()).toEqual([diagram.id]);
  expect((await board.objects()).slice(0, -1)).toEqual(before);
  await expect(notice(board)).toHaveCount(0);
  // In view: the diagram's corners are inside the window.
  const { x, y, zoom } = await board.view();
  expect((diagram.x + diagram.w - x) * zoom).toBeLessThan(1200);
  expect((diagram.y + diagram.h - y) * zoom).toBeLessThan(800);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
});

test("No room on the right: the diagram stands below the shapes", async ({ board }) => {
  await openObjects(board, [shape("a", 300, 200, "a"), shape("b", 480, 200, "b")]);
  await board.press("v");
  const { x, y, zoom } = await board.view();
  await board.click((300 - x) * zoom, (240 - y) * zoom);
  const diagram = await convertSelection(board);
  expect(diagram.source).toContain('a["a"]');
  expect(diagram.y).toBeGreaterThan(280);
});

test("Something to convert: More has the item for a rectangle and not for a pen stroke", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [400, 380]]);
  await board.press("p");
  await board.drag([[600, 300], [700, 380]]);
  await board.press("v");
  await board.click(300, 340);
  await openMore(board);
  await expect(item(board)).toBeVisible();
  await board.press("Escape");
  await board.click(650, 340);
  await openMore(board);
  await expect(more(board).getByRole("menuitem", { name: "Copy", exact: true })).toBeVisible();
  await expect(item(board)).toHaveCount(0);
});

test("A frame becomes a subgraph: with its boxes, and the arrow points at it", async ({ board }) => {
  const frame = { id: "f", type: "frame", x: 500, y: 150, w: 260, h: 300, name: "Shop" };
  const outside = shape("a", 200, 260, "Customer");
  const { source } = await converted(board, [frame, outside, shape("b", 540, 180, "Cart", { frame: "f" }), shape("c", 540, 320, "Till", { frame: "f" }), arrow("1", outside, frame)]);
  expect(source).toContain('  subgraph shop ["Shop"]\n    cart["Cart"]\n    till["Till"]\n  end');
  expect(source).toContain("  customer --> shop");
  const texts = await textsIn(board, await drawing(board));
  for (const text of ["Shop", "Cart", "Till", "Customer"]) expect(texts).toContain(text);
});

test("A frame in a frame becomes a subgraph in a subgraph: each with its box", async ({ board }) => {
  const frames = [
    { id: "f", type: "frame", x: 300, y: 150, w: 500, h: 400, name: "Shop" },
    { id: "g", type: "frame", x: 560, y: 200, w: 200, h: 200, name: "Till", frame: "f" },
  ];
  const { source } = await converted(board, [...frames, shape("a", 330, 220, "Cart", { frame: "f" }), shape("b", 590, 260, "Pay", { frame: "g" })]);
  expect(source).toContain('  subgraph shop ["Shop"]\n    cart["Cart"]\n    subgraph till ["Till"]\n      pay["Pay"]\n    end\n  end');
  const texts = await textsIn(board, await drawing(board));
  for (const text of ["Shop", "Till", "Cart", "Pay"]) expect(texts).toContain(text);
});

test("A sticky note at an arrow; A note is left out: it is a yellow box, and the other note stays out", async ({ board }) => {
  const [a, n] = [shape("a", 200, 200, "Order"), note("n", 480, 180, "Ask first")];
  const { source } = await converted(board, [a, n, note("m", 480, 400, "Todo"), arrow("1", a, n)]);
  expect(source.split("\n").slice(1)).toEqual(['  order["Order"]', '  askFirst["Ask first"]', "  order --> askFirst", "  style askFirst fill:#ffec99,stroke:#ffec99"]);
  await expect(notice(board)).toContainText("The diagram leaves out 1 note.");
});

test("Shapes and heads Mermaid lacks: a cloud is an ellipse, a hollow diamond a circle", async ({ board }) => {
  const [a, b] = [shape("a", 200, 200, "Web", { shape: "cloud" }), shape("b", 480, 200, "Shop")];
  const { source } = await converted(board, [a, b, arrow("1", a, b, { endHead: "hollow-diamond" })]);
  expect(source).toContain('web(-"Web"-)');
  expect(source).toContain("web --o shop");
  await drawing(board);
});

test("Readable ids: from the words, each once, and no word of Mermaid's", async ({ board }) => {
  const { source } = await converted(board, [shape("a", 200, 150, "Check order"), shape("b", 200, 270, "End"), shape("c", 200, 390, "End")]);
  expect([...source.matchAll(/^ {2}(\w+)\[/gm)].map((m) => m[1])).toEqual(["checkOrder", "endBox", "endBox2"]);
});

test("Colours go along: a light red box and a red arrow, and no style for the black box", async ({ board }) => {
  const [a, b] = [shape("a", 200, 200, "Black"), shape("b", 480, 200, "Red", { fill: "#ffe3e3" })];
  const { source } = await converted(board, [a, b, arrow("1", a, b, { color: "#e03131" })]);
  expect(source.match(/^ {2}(style|linkStyle).*/gm)).toEqual(["  style red fill:#ffe3e3,stroke:#1e1e1e", "  linkStyle 0 stroke:#e03131,color:#e03131"]);
  const svg = await drawing(board);
  expect(svg).toMatch(/#ffe3e3/i);
  expect(svg).toMatch(/#e03131/i);
});

test("Text in a colour of its own: the line is red and the text white", async ({ board }) => {
  const { source } = await converted(board, [shape("a", 200, 200, "Dark", { fill: "#1971c2", color: "#e03131", textColor: "#ffffff" })]);
  expect(source).toContain("  style dark fill:#1971c2,stroke:#e03131,color:#ffffff");
  const svg = await drawing(board);
  expect(svg).toMatch(/#e03131/i);
  expect(svg).toMatch(/#ffffff|rgb\(255, 255, 255\)/i);
});

test("A box with a coloured outline alone: it stays white inside", async ({ board }) => {
  const { source, look } = await converted(board, [shape("a", 200, 200, "Red", { color: "#e03131" })]);
  expect(source).toContain("  style red fill:#ffffff,stroke:#e03131,color:#e03131");
  expect(look).toBe("board");
});

test("Signs that mean something to Mermaid: the diagram shows the texts as typed", async ({ board }) => {
  const nasty = '"end"]; %% #35; <b>';
  const [a, b] = [shape("a", 200, 200, nasty, { w: 200 }), shape("b", 560, 200, "go direction LR")];
  await converted(board, [a, b, arrow("1", a, b, { text: "a | b" })]);
  const texts = await textsIn(board, await drawing(board));
  for (const text of [nasty, "go direction LR", "a | b"]) expect(texts).toContain(text.replace(/ /g, ""));
});

test("Markdown goes along: the bold word is bold in the diagram", async ({ board }) => {
  await converted(board, [shape("a", 200, 200, "**Pack** it", { markdown: true })]);
  const svg = await drawing(board);
  expect(await textsIn(board, svg)).toContain("Packit");
  const bold = await board.page.evaluate((svg) => [...new DOMParser().parseFromString(svg, "image/svg+xml").querySelectorAll('[font-weight="700"], [font-weight="bold"], [style*="font-weight"]')].map((e) => e.textContent?.trim()), svg);
  expect(bold).toContain("Pack");
});

test("Something is left out: one notice counts the loose arrow and the strokes", async ({ board }) => {
  const a = shape("a", 200, 200, "Order");
  await openObjects(board, [a, arrow("1", a, null)]);
  await board.press("p");
  await board.drag([[300, 600], [400, 680]]);
  await board.press("h");
  await board.drag([[500, 600], [600, 600]]);
  await board.press("v");
  await board.press("Control+a");
  const { source } = await convertSelection(board);
  expect(source).toBe('flowchart TB\n  order["Order"]');
  await expect(notice(board)).toHaveCount(1);
  await expect(notice(board)).toContainText("The diagram leaves out 1 connector that does not join two boxes, 1 pen stroke and 1 highlighter stroke.");
});
