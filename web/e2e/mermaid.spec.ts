// mermaid-diagrams, and the diagram scenarios of selection, move-and-resize, connectors, eraser,
// drawing-style and undo-history.
import { readFile } from "node:fs/promises";
import { Board, expect, test, type BoardObject, kindOf } from "./fixtures";
import { openFile } from "./files";

const STARTER = "flowchart LR\n  A[Start] --> B[End]";

function editor(board: Board) {
  return board.page.getByRole("dialog", { name: "Mermaid source" });
}

function editorText(board: Board) {
  return editor(board).getByRole("textbox", { name: "Mermaid source" });
}

/** What the diagram `id` shows: "drawn", "pending" or "failed". */
async function diagramState(board: Board, id: string): Promise<string | null> {
  return board.page.evaluate((id) => (window as unknown as { malzeit: { diagramState(id: string): string | null } }).malzeit.diagramState(id), id);
}

async function diagram(board: Board, id: string): Promise<BoardObject & { x: number; y: number; w: number; h: number; source: string }> {
  return (await board.objects()).find((o) => o.id === id) as never;
}

/** Presses M with the pointer at (x, y) and waits for the drawn diagram and its editor. */
async function insert(board: Board, x: number, y: number): Promise<string> {
  await board.page.mouse.move(x, y);
  await board.press("m");
  await expect(editor(board)).toBeVisible();
  const objects = await board.objects();
  const id = objects[objects.length - 1].id;
  await expect.poll(() => diagramState(board, id)).toBe("drawn");
  return id;
}

/** Writes `source` into the open editor and waits until the board has it and Mermaid is done. */
async function write(board: Board, id: string, source: string): Promise<void> {
  await editorText(board).fill(source);
  await expect.poll(async () => (await diagram(board, id)).source).toBe(source);
  await expect.poll(() => diagramState(board, id)).not.toBe("pending");
  await board.frame();
}

/** Inserts a diagram at (x, y) with `source` and closes the editor. */
async function diagramOf(board: Board, source: string, x = 400, y = 400): Promise<string> {
  const id = await insert(board, x, y);
  if (source !== STARTER) await write(board, id, source);
  await board.press("Escape");
  await expect(editor(board)).toBeHidden();
  return id;
}

/** Opens a .malzeit file with these objects. */
async function openBoard(board: Board, objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 1, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
}

/** The whole board as an SVG file. */
async function exportSvg(board: Board): Promise<string> {
  await board.press("Escape");
  await board.page.keyboard.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  return readFile((await file.path())!, "utf8");
}

/** The brightness of every CSS pixel on the row `y`, from x1 to x2. */
async function row(board: Board, y: number, x1: number, x2: number): Promise<number[]> {
  return board.page.evaluate(
    ([y, x1, x2]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(Math.round(x1 * dpr), Math.round(y * dpr), Math.round((x2 - x1) * dpr), 1).data;
      const out: number[] = [];
      for (let x = 0; x < x2 - x1; x++) {
        const i = Math.round(x * dpr) * 4;
        out.push(d[i + 3] === 0 ? 255 : Math.round((d[i] + d[i + 1] + d[i + 2]) / 3));
      }
      return out;
    },
    [y, x1, x2] as const,
  );
}

// --- inserting ---------------------------------------------------------------------------

test("Insert with the key: M adds the starter flowchart centred under the pointer, selected, with its editor open", async ({ board }) => {
  await board.press("p");
  const id = await insert(board, 400, 300);
  const o = await diagram(board, id);
  expect(o).toMatchObject({ type: "mermaid", source: STARTER });
  expect(o.x + o.w / 2).toBeCloseTo(400, 0);
  expect(o.y + o.h / 2).toBeCloseTo(300, 0);
  expect(await board.selection()).toEqual([id]);
  expect(await board.tool()).toBe("Select");
  await expect(editorText(board)).toBeFocused();
  await expect(editorText(board)).toHaveValue(STARTER);
  // Drawn at one board unit per pixel: the size is Mermaid's, not a fixed one.
  expect(o.w).toBeGreaterThan(o.h);
  expect(await board.ink(o.x + o.w / 2, o.y + o.h / 2, 30)).toBeGreaterThan(100);
});

/** Opens the row of diagram types and picks `name`. */
async function pickType(board: Board, name: string): Promise<void> {
  await board.button("Mermaid diagram").click();
  await board.toolRow("Diagram types").getByRole("button", { name, exact: true }).click();
}

test("Insert a sequence diagram: the toolbar's row adds it in the middle of the board, selected, with its editor open", async ({ board }) => {
  await pickType(board, "Sequence");
  await expect(editor(board)).toBeVisible();
  await expect(editorText(board)).toHaveValue(/^sequenceDiagram/);
  await expect(board.toolRow("Diagram types")).toHaveCount(0);
  const [o] = (await board.objects()) as unknown as { id: string; x: number; y: number; w: number; h: number }[];
  expect(await board.selection()).toEqual([o.id]);
  // The middle of the 960 x 800 board beside the inspector.
  expect(o.x + o.w / 2).toBeCloseTo(480, 0);
  expect(o.y + o.h / 2).toBeCloseTo(400, 0);
});

test("the example of every diagram type is drawn without an error", { tag: "@regression" }, async ({ board }) => {
  for (const name of ["Flowchart", "Sequence", "State", "Class", "Entity relationship", "Mind map"]) {
    await pickType(board, name);
    await expect(name === "Mind map" ? board.page.getByRole("application", { name: "Mind map editor" }) : editor(board)).toBeVisible();
    const id = (await board.selection())[0];
    await expect.poll(() => diagramState(board, id)).toBe("drawn");
    await expect(board.inspector().getByRole("status")).toHaveCount(0);
    await board.press("Escape");
    await board.press("Delete");
    expect(await board.objects()).toEqual([]);
  }
});

test("Typing an M: an m typed into a note adds no diagram", async ({ board }) => {
  await board.press("n");
  await board.click(400, 400);
  await board.page.keyboard.type("mm");
  await expect(board.noteField()).toHaveValue("mm");
  await board.press("Escape");
  expect((await board.objects()).map((o) => o.type)).toEqual(["note"]);
  await expect(editor(board)).toBeHidden();
});

test("M with Ctrl or Alt adds no diagram", { tag: "@regression" }, async ({ board }) => {
  await board.page.mouse.move(400, 400);
  await board.press("Alt+m");
  await board.press("Control+m");
  // M alone adds one: had either of the others added one, there would be two.
  await board.press("m");
  await expect.poll(async () => (await board.objects()).map((o) => o.type)).toEqual(["mermaid"]);
});

test("Undo inserting: undo takes back an inserted diagram", async ({ board }) => {
  await diagramOf(board, STARTER);
  await board.press("Control+z");
  expect(await board.objects()).toEqual([]);
});

// --- drawing -----------------------------------------------------------------------------

test("A sequence diagram: it shows Alice, Bob and the message between them", async ({ board }) => {
  const id = await diagramOf(board, "sequenceDiagram\n  Alice->>Bob: Hello");
  expect(await diagramState(board, id)).toBe("drawn");
  const o = await diagram(board, id);
  expect(await board.ink(o.x + o.w / 2, o.y + o.h / 2, 40)).toBeGreaterThan(100);
  const svg = await exportSvg(board);
  for (const label of ["Alice", "Bob", "Hello"]) expect(svg).toMatch(new RegExp(`>\\s*${label}\\s*<`));
});

test("A mind map: it shows its root and both branches", async ({ board }) => {
  const id = await diagramOf(board, "mindmap\n  root((malzeit))\n    Drawing\n    Diagrams");
  expect(await diagramState(board, id)).toBe("drawn");
  const svg = await exportSvg(board);
  for (const label of ["malzeit", "Drawing", "Diagrams"]) expect(svg).toMatch(new RegExp(`>\\s*${label}\\s*<`));
});

test("A flowchart box: a blue outline, a light blue inside, dark text and the board's font", async ({ board }) => {
  const id = await diagramOf(board, STARTER);
  const o = await diagram(board, id);
  expect(o.look).toBe("board");
  // Along the middle row from the diagram's left edge: white, the box's blue outline, light blue.
  const pixels = await row(board, Math.round(o.y + o.h / 2), Math.round(o.x), Math.round(o.x + o.w / 4));
  const outline = pixels.findIndex((v) => v < 180);
  expect(outline).toBeGreaterThanOrEqual(0);
  expect(outline).toBeLessThan(20);
  expect(Math.max(...pixels.slice(0, outline))).toBeGreaterThan(245);
  expect(await board.colorAt(o.x + outline + 9, o.y + o.h / 2, 0)).toBe("#d0ebff");
  expect(await board.darkPixels(o.x + o.w / 5, o.y + o.h / 2, 30)).toBeGreaterThan(20);
  expect(await exportSvg(board)).toContain("system-ui");
});

test("Broken source in a file: the diagram shows a grey box with Mermaid error", async ({ board, page }) => {
  await openBoard(board, [{ id: "m", type: "mermaid", x: 0, y: 0, w: 400, h: 200, source: "flowchart LR\n  A -->" }]);
  await expect.poll(() => diagramState(board, "m")).toBe("failed");
  await board.frame();
  const { x, y, zoom } = await board.view();
  const [left, top] = [(0 - x) * zoom, (0 - y) * zoom];
  expect(await board.colorAt(left + 10, top + 10, 1)).toBe("#f1f3f5");
  expect(await board.darkPixels(left + 200 * zoom, top + 100 * zoom, 60)).toBe(0);
  expect(await board.ink(left + 200 * zoom, top + 100 * zoom, 40)).toBeGreaterThan(100);
  // Selected, the inspector shows Mermaid's error with its line.
  await board.press("v");
  await board.click(left + 20, top + 20);
  await expect(page.getByRole("complementary", { name: "Inspector" }).getByRole("status")).toContainText("line");
});

test("An image in a label: it is not loaded, the label shows as text and a click link is dropped", async ({ board }) => {
  const id = await diagramOf(board, 'flowchart LR\n  A["<img src=\'http://example.com/x.png\'/> Picture"] --> B\n  click B "http://example.com/page"');
  expect(await diagramState(board, id)).toBe("drawn");
  // The fixture fails the test on any request to example.com. An exported SVG, opened
  // elsewhere, holds no image and no link either.
  const svg = await exportSvg(board);
  expect(svg).toContain("Picture");
  expect(svg).not.toMatch(/<img|<image/);
  expect(svg).not.toContain("example.com/page");
});

// --- editing -----------------------------------------------------------------------------

test("Add a box: a new line in the editor redraws the diagram while the editor stays open", async ({ board }) => {
  const id = await insert(board, 300, 400);
  await write(board, id, "flowchart LR\n  A --> B");
  const before = await diagram(board, id);
  await editorText(board).press("End");
  await editorText(board).pressSequentially("\n  B --> C");
  await expect.poll(async () => (await diagram(board, id)).w, { timeout: 2000 }).toBeGreaterThan(before.w);
  expect(await diagramState(board, id)).toBe("drawn");
  await expect(editor(board)).toBeVisible();
  await expect(editorText(board)).toBeFocused();
});

test("Half-typed line: the last drawing stays and the error names line 3", async ({ board }) => {
  const id = await insert(board, 300, 400);
  await write(board, id, "flowchart LR\n  A --> B");
  const before = await diagram(board, id);
  await write(board, id, "flowchart LR\n  A --> B\n  B -->");
  await expect(editor(board).getByRole("status")).toContainText("line 3");
  expect(await diagramState(board, id)).toBe("drawn");
  expect(await diagram(board, id)).toMatchObject({ x: before.x, y: before.y, w: before.w, h: before.h });
  expect(await board.ink(before.x + before.w / 2, before.y + before.h / 2, 30)).toBeGreaterThan(100);
});

test("Larger after a resize: a diagram resized to twice its size stays twice as large for a new source", async ({ board }) => {
  const id = await diagramOf(board, "flowchart LR\n  A --> B", 200, 300);
  const drawn = await diagram(board, id);
  const box = await board.selectionBox();
  await board.drag([[box!.x2 - 4, box!.y2 - 4], [box!.x2 - 4 + drawn.w, box!.y2 - 4 + drawn.h]]);
  const resized = await diagram(board, id);
  expect(resized.w).toBeCloseTo(2 * drawn.w, 0);
  await board.page.mouse.dblclick(resized.x + resized.w / 2, resized.y + resized.h / 2);
  await expect(editor(board)).toBeVisible();
  await write(board, id, "flowchart LR\n  A --> B --> C");
  const grown = await diagram(board, id);
  await board.press("Escape");
  // The same source, inserted new, shows its drawn size.
  const fresh = await diagram(board, await diagramOf(board, "flowchart LR\n  A --> B --> C", 400, 650));
  expect(grown).toMatchObject({ x: resized.x, y: resized.y });
  expect(grown.w).toBeCloseTo(2 * fresh.w, 0);
  expect(grown.h).toBeCloseTo(2 * fresh.h, 0);
});

test("A diagram grows: an arrow at its right side follows it, and one undo takes back both", async ({ board }) => {
  const id = await diagramOf(board, "flowchart LR\n  A --> B", 250, 400);
  const before = await diagram(board, id);
  const cy = before.y + before.h / 2;
  await board.press("a");
  await board.drag([[before.x + before.w + 200, cy], [before.x + before.w - 1, cy]]);
  const arrow = (await board.objects()).find((o) => kindOf(o) === "arrow")!;
  expect(arrow.end).toMatchObject({ id });
  await board.press("v");
  await board.page.mouse.dblclick(before.x + 10, cy);
  await expect(editor(board)).toBeVisible();
  await write(board, id, "flowchart LR\n  A --> B --> C");
  const after = await diagram(board, id);
  expect(after.w).toBeGreaterThan(before.w + 20);
  const moved = (await board.objects()).find((o) => kindOf(o) === "arrow")!;
  expect(moved.x2 as number).toBeCloseTo((after.x + after.w * (arrow.end as { fx: number }).fx) as number, 0);
  await board.press("Escape");
  await expect(editor(board)).toBeHidden();
  await board.press("Control+z");
  expect(await diagram(board, id)).toMatchObject({ source: "flowchart LR\n  A --> B", w: before.w });
  expect((await board.objects()).find((o) => kindOf(o) === "arrow")).toMatchObject({ x2: arrow.x2 });
});

test("Edit a diagram from Select; Write in the editor; Undo a source edit: double-click, typing and Escape change the source in one undo step and keep the diagram selected", async ({ board, page }) => {
  const id = await diagramOf(board, "flowchart LR\n  A --> B");
  const o = await diagram(board, id);
  await board.click(100, 700);
  expect(await board.selection()).toEqual([]);
  await page.mouse.dblclick(o.x + 10, o.y + o.h / 2);
  await expect(editor(board)).toBeVisible();
  await expect(editorText(board)).toHaveValue("flowchart LR\n  A --> B");
  expect(await board.selection()).toEqual([id]);
  await editorText(board).press("End");
  await page.keyboard.type("\n  B --> C\n  C --> D");
  await board.press("Escape");
  await expect(editor(board)).toBeHidden();
  expect((await diagram(board, id)).source).toBe("flowchart LR\n  A --> B\n  B --> C\n  C --> D");
  expect(await board.selection()).toEqual([id]);
  await board.press("Control+z");
  expect((await diagram(board, id)).source).toBe("flowchart LR\n  A --> B");
});

test("The page waits: while the editor is open, the toolbar and the board do not react", async ({ board, page }) => {
  await insert(board, 400, 400);
  const pen = await board.button("Pen").boundingBox();
  await page.mouse.click(pen!.x + pen!.width / 2, pen!.y + pen!.height / 2);
  await page.mouse.click(700, 650);
  await board.frame();
  expect(await board.tool()).toBe("Select");
  expect(await board.objects()).toHaveLength(1);
  await expect(editor(board)).toBeVisible();
  // Keys go to the editor, not to the board.
  await page.keyboard.press("Control+z");
  expect(await board.objects()).toHaveLength(1);
});

test("Resize the editor: the editor closes with its Close button, moves by its title bar and resizes at its corner", async ({ board, page }) => {
  // On the left, so that the editor beside the diagram has room to grow inside the window.
  await insert(board, 150, 400);
  const dialog = editor(board);
  const start = (await dialog.boundingBox())!;
  const text = (await editorText(board).boundingBox())!;
  // Resize: the corner 200 pixels to the right.
  await board.drag([[start.x + start.width - 3, start.y + start.height - 3], [start.x + start.width + 197, start.y + start.height - 3]]);
  const wider = (await dialog.boundingBox())!;
  expect(wider.width).toBeCloseTo(start.width + 200, 0);
  expect((await editorText(board).boundingBox())!.width).toBeCloseTo(text.width + 200, 0);
  // Move: the title bar 100 pixels left and 50 down.
  const title = (await dialog.getByRole("heading", { name: "Mermaid source" }).boundingBox())!;
  await board.drag([[title.x + 5, title.y + 5], [title.x - 95, title.y + 55]]);
  const moved = (await dialog.boundingBox())!;
  expect(moved.x).toBeCloseTo(wider.x - 100, 0);
  expect(moved.y).toBeCloseTo(wider.y + 50, 0);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// --- a diagram among the other objects --------------------------------------------------

test("Select a diagram: a click inside a diagram away from its lines selects it", async ({ board }) => {
  const id = await diagramOf(board, STARTER);
  const o = await diagram(board, id);
  await board.click(100, 700);
  await board.click(o.x + 3, o.y + 3);
  expect(await board.selection()).toEqual([id]);
});

test("Click inside a diagram: the eraser removes it", async ({ board }) => {
  const id = await diagramOf(board, STARTER);
  const o = await diagram(board, id);
  await board.press("e");
  await board.click(o.x + 3, o.y + 3);
  expect(await board.objects()).toEqual([]);
});

test("Arrow to a diagram: an arrow from a note to inside a diagram sticks to the diagram", async ({ board }) => {
  const id = await diagramOf(board, STARTER, 600, 400);
  const o = await diagram(board, id);
  await board.press("n");
  await board.click(150, 400);
  await board.press("Escape");
  await board.press("a");
  await board.drag([[150, 400], [o.x + 5, o.y + o.h / 2]]);
  const arrow = (await board.objects()).find((o) => kindOf(o) === "arrow")!;
  expect(arrow.end).toMatchObject({ id });
});

test("Diagram keeps its proportions: a diagram 300 by 100 dragged to 600 wide is 600 by 200", async ({ board }) => {
  await openBoard(board, [{ id: "m", type: "mermaid", x: 0, y: 0, w: 300, h: 100, source: STARTER }]);
  const { x, y, zoom } = await board.view();
  await board.press("v");
  await board.click((10 - x) * zoom, (10 - y) * zoom);
  expect(await board.selection()).toEqual(["m"]);
  const box = await board.selectionBox();
  await board.drag([[box!.x2 - 4, box!.y2 - 4], [box!.x2 - 4 + 300 * zoom, box!.y2 - 4 + 20]]);
  const o = await diagram(board, "m");
  expect(o.w).toBeCloseTo(600, 0);
  expect(o.h).toBeCloseTo(200, 0);
});

test("A diagram in the selection: red and thick change a selected rectangle and leave a selected diagram as it was", async ({ board }) => {
  const id = await diagramOf(board, STARTER, 600, 300);
  const before = await diagram(board, id);
  await board.press("r");
  await board.drag([[100, 500], [300, 650]]);
  await board.press("Control+a");
  await board.style("Red").click();
  await board.width(6);
  const rect = (await board.objects()).find((o) => o.type === "shape")!;
  expect(rect).toMatchObject({ color: "#e03131", width: 6 });
  expect(await diagram(board, id)).toEqual(before);
});
