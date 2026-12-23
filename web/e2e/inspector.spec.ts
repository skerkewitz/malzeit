// inspector.
import { Board, expect, test, toolbar } from "./fixtures";

function inspector(board: Board) {
  return board.page.getByRole("complementary", { name: "Inspector" });
}

function source(board: Board) {
  return inspector(board).getByRole("textbox", { name: "Mermaid source" });
}

async function canvasWidth(board: Board): Promise<number> {
  return board.page.evaluate(() => document.querySelector("canvas")!.clientWidth);
}

/** Inserts the starter diagram at (x, y), closes its editor and returns its id. */
async function diagram(board: Board, x = 400, y = 400): Promise<string> {
  await board.page.mouse.move(x, y);
  await board.press("m");
  const editor = board.page.getByRole("dialog", { name: "Mermaid source" });
  await expect(editor).toBeVisible();
  await board.press("Escape");
  await expect(editor).toBeHidden();
  return (await board.ids()).at(-1)!;
}

test("First visit: the inspector is open and the board ends at its edge", async ({ board }) => {
  await expect(inspector(board)).toBeVisible();
  expect((await inspector(board).boundingBox())!).toMatchObject({ x: 960, width: 240 });
  expect(await canvasWidth(board)).toBe(960);
  // A stroke up to the panel's edge is all on the board.
  await board.drag([[700, 400], [958, 400]]);
  expect(await board.ink(956, 400)).toBeGreaterThan(100);
});

test("Collapse: a small bar at the top right, the board to the right edge, the drawing in place", async ({ board }) => {
  await board.drag([[700, 400], [900, 400]]);
  await inspector(board).getByRole("button", { name: "Collapse inspector" }).click();
  await board.frame();
  expect(await canvasWidth(board)).toBe(1200);
  expect(await board.ink(800, 400)).toBeGreaterThan(100);
  const bar = (await inspector(board).boundingBox())!;
  expect(bar.x + bar.width).toBeGreaterThan(1150);
  expect(bar.y).toBeLessThan(30);
  expect(bar.height).toBeLessThan(60);
  await expect(inspector(board).getByRole("button", { name: "Share", exact: true })).toBeVisible();
  await expect(inspector(board).getByText("Select something")).toBeHidden();
  await inspector(board).getByRole("button", { name: "Expand inspector" }).click();
  await board.frame();
  expect(await canvasWidth(board)).toBe(960);
  expect(await board.ink(800, 400)).toBeGreaterThan(100);
});

test("Collapsed after a reload: the inspector stays collapsed", async ({ board, page }) => {
  await inspector(board).getByRole("button", { name: "Collapse inspector" }).click();
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await expect(inspector(board).getByRole("button", { name: "Expand inspector" })).toBeVisible();
  expect(await canvasWidth(board)).toBe(1200);
});

test("Outside a room: the header shows Only you, Share and the collapse button", async ({ board }) => {
  const header = inspector(board).locator("header");
  await expect(header).toContainText("Only you");
  const names = await header.getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim()));
  expect(names).toEqual(["Share", "Collapse inspector"]);
});

test("The pen active: the inspector shows the pen's colour and width for new strokes", async ({ board }) => {
  await expect(inspector(board).getByRole("heading", { name: "Pen" })).toBeVisible();
  await expect(board.style("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(board.widthField()).toHaveValue("3");
  await board.width(6);
  await board.drag([[200, 400], [500, 400]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", width: 6 });
});

test("The note tool active: note colours and no widths", async ({ board }) => {
  await board.press("n");
  await expect(inspector(board).getByRole("heading", { name: "Note" })).toBeVisible();
  await expect(board.style("Yellow")).toHaveAttribute("aria-pressed", "true");
  await expect(inspector(board).getByRole("slider", { name: "Width" })).toHaveCount(0);
});

test("Nothing selected: a short hint and no board name", async ({ board }) => {
  await board.press("v");
  await expect(inspector(board).getByText("Select something to see its properties here")).toBeVisible();
  await expect(inspector(board).getByRole("textbox")).toHaveCount(0);
  await expect(board.style("Black")).toHaveCount(0);
});

test("A diagram selected: the inspector shows its source and opens the editor", async ({ board, page }) => {
  await diagram(board);
  await expect(source(board)).toHaveValue("flowchart LR\n  A[Start] --> B[End]");
  await inspector(board).getByRole("button", { name: "Open editor" }).click();
  await expect(page.getByRole("dialog", { name: "Mermaid source" })).toBeVisible();
});

test("A rectangle selected: the inspector shows its colours and widths and no text box", async ({ board }) => {
  await diagram(board, 600, 300);
  await board.press("r");
  await board.style("Red").click();
  await board.drag([[100, 500], [300, 650]]);
  await board.press("v");
  await board.click(100, 550);
  expect(await board.selection()).toHaveLength(1);
  await expect(board.style("Red")).toHaveAttribute("aria-pressed", "true");
  await expect(board.widthField()).toHaveValue("3");
  await expect(board.style("Rectangle")).toHaveAttribute("aria-pressed", "true");
  await expect(inspector(board).getByRole("spinbutton", { name: "Corner radius" })).toHaveValue("0");
  await expect(board.style("No fill")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Solid")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Text size 24")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Shrink")).toHaveAttribute("aria-pressed", "true");
  await expect(source(board)).toHaveCount(0);
});

test("every style row of a shape with text fits in the inspector's width", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("r");
  await board.drag([[100, 500], [300, 650]]);
  await board.press("v");
  await page.mouse.dblclick(200, 575);
  await page.keyboard.type("API");
  await board.press("Escape");
  await board.click(100, 575);
  const rows = await inspector(board).locator(".ui-row").evaluateAll((els) =>
    els.map((row) => {
      const control = row.children[1] as HTMLElement;
      return { key: row.children[0].textContent, over: control.scrollWidth - control.clientWidth, right: control.getBoundingClientRect().right - row.getBoundingClientRect().right };
    }),
  );
  expect(rows.map((r) => r.key)).toEqual(["Happens", "Exists", "Plain", "More", "Colour", "Width", "Outline", "Corners", "Fill", "Text", "Text colour", "Text size", "Text align", "Text fit"]);
  for (const row of rows) expect(row, row.key ?? "").toMatchObject({ over: 0, right: 0 });
});

test("The shape tool active: kinds, colours, widths, fills and outlines, and no text fits", async ({ board }) => {
  await board.press("r");
  await expect(inspector(board).getByRole("heading", { name: "Shape" })).toBeVisible();
  for (const group of ["What happens", "What exists", "Plain shapes", "More shapes", "Outline style", "Fill"]) await expect(inspector(board).getByRole("group", { name: group })).toBeVisible();
  await expect(inspector(board).getByRole("slider", { name: "Width" })).toBeVisible();
  await expect(board.style("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(inspector(board).getByRole("group", { name: "Text size" })).toHaveCount(0);
  await expect(inspector(board).getByRole("group", { name: "Text fit" })).toHaveCount(0);
});

test("a stroke and a rectangle selected: the shape rows change only the rectangle", { tag: "@regression" }, async ({ board }) => {
  await board.drag([[600, 500], [700, 550], [650, 600]]);
  await board.press("r");
  await board.drag([[100, 500], [300, 650]]);
  const [stroke] = await board.objects();
  await board.press("Control+a");
  await board.style("Dashed").click();
  await board.style("Diamond").click();
  const [after, shape] = await board.objects();
  expect(after).toEqual(stroke);
  expect(shape).toMatchObject({ shape: "diamond", outline: "dashed" });
  await board.press("Control+z");
  expect((await board.objects())[1]).toMatchObject({ shape: "rect", outline: "dashed" });
});

test("keys typed into the inspector while the board catches up are kept", { tag: "@regression" }, async ({ board, page }) => {
  await diagram(board);
  await source(board).fill("");
  // A class diagram: Mermaid first loads its code, so drawing it takes a while.
  await page.keyboard.type("classDiagram\n  A <|-- B");
  // After a pause the board takes the text and Mermaid starts; the user types on meanwhile.
  const onBoard = async () => (await board.objects()).find((o) => o.type === "mermaid")?.source;
  await expect.poll(onBoard).toBe("classDiagram\n  A <|-- B");
  await page.keyboard.type("\n  B <|-- C\n  C <|-- D", { delay: 15 });
  await expect.poll(onBoard).toBe("classDiagram\n  A <|-- B\n  B <|-- C\n  C <|-- D");
  await expect(source(board)).toHaveValue("classDiagram\n  A <|-- B\n  B <|-- C\n  C <|-- D");
});

test("Typing letters and Delete in the inspector: they change the source, not the board", async ({ board }) => {
  const id = await diagram(board);
  await source(board).click();
  await source(board).press("Control+End");
  await board.page.keyboard.type("r");
  await board.page.keyboard.press("Delete");
  await board.page.keyboard.press("Backspace");
  await board.page.keyboard.type("\n  B --> r");
  await expect.poll(async () => (await board.objects()).find((o) => o.id === id)?.source).toBe("flowchart LR\n  A[Start] --> B[End]\n  B --> r");
  expect(await board.tool()).toBe("Select");
  expect(await board.selection()).toEqual([id]);
  await expect(source(board)).toBeFocused();
  // Leaving the text box ends the edit: one undo takes it back.
  await board.click(100, 700);
  await board.press("Control+z");
  expect((await board.objects()).find((o) => o.id === id)?.source).toBe("flowchart LR\n  A[Start] --> B[End]");
});
