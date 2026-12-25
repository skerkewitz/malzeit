// The row of choices below the toolbar for the pen, the highlighter, the shape tool and the connector tool
// (tool-selection spec, "The tool option bar"), its place and that it does not
// draw (page-layout), the routes in the connector's tool option bar (shape-tools), the pen's colours and
// widths (drawing-style) and the recognition switch in two places (shape-recognition).
import { ARROW_WORDS } from "../src/engine/arrowWords";
import { expect, test, toolbar } from "./fixtures";

const ROWS = ["Pen choices", "Highlighter choices", "Shapes", "Connector choices"] as const;

test("The tool option bar comes and goes: R shows it, V takes it away", async ({ board }) => {
  await board.press("r");
  await expect(board.toolRow("Shapes")).toBeVisible();
  await board.press("v");
  for (const name of ROWS) await expect(board.toolRow(name)).toHaveCount(0);
});

test("The arrow opens the tool option bar: the arrow beside the connector picks it and shows Line, Arrow, the routes and the words", async ({ board }) => {
  await board.press("v");
  await board.button("Choose the connector").click();
  expect(await board.tool()).toBe("Connector");
  const names = await board.toolRow("Connector choices").getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.textContent));
  expect(names).toEqual(["Line", "Arrow", "Straight", "Elbow", "Curved", ...ARROW_WORDS.map((w) => w.word), "Own…"]);
  await expect(board.toolRow("Connector choices").getByRole("button", { name: "Arrow", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(board.toolRow("Connector choices").getByRole("button", { name: "Straight", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("the arrow beside the pen picks the pen and shows its row", { tag: "@regression" }, async ({ board }) => {
  await board.press("v");
  await board.button("Choose the pen").click();
  expect(await board.tool()).toBe("Pen");
  await expect(board.toolRow("Pen choices")).toBeVisible();
});

test("The tool option bar under the toolbar: centred below it, without touching it", async ({ board, page }) => {
  await board.press("r");
  const bar = (await toolbar(page).boundingBox())!;
  const row = (await board.toolRow("Shapes").boundingBox())!;
  expect(row.y).toBeGreaterThan(bar.y + bar.height);
  expect(row.y - (bar.y + bar.height)).toBeLessThan(12);
  expect(Math.abs(row.x + row.width / 2 - (bar.x + bar.width / 2))).toBeLessThan(2);
});

test("The quick bar keeps clear of the tool option bar: P hides the quick bar and shows the pen's tool option bar", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 200], [500, 300]]);
  await board.press("v");
  await board.click(300, 250);
  await expect(board.quickBar()).toBeVisible();
  for (const name of ROWS) await expect(board.toolRow(name)).toHaveCount(0);
  await board.press("p");
  await expect(board.quickBar()).toHaveCount(0);
  await expect(board.toolRow("Pen choices")).toBeVisible();
});

test("Click the pen's tool option bar: red is picked and nothing is drawn", async ({ board }) => {
  await board.toolRow("Pen choices").getByRole("button", { name: "Red", exact: true }).click();
  await board.frame();
  expect(await board.objects()).toEqual([]);
  expect(await board.tool()).toBe("Pen");
  await expect(await board.style("Red")).toHaveAttribute("aria-pressed", "true");
});

test("A colour from the pen's tool option bar: blue shows in the row and the inspector, and the stroke is blue", async ({ board }) => {
  await board.toolRow("Pen choices").getByRole("button", { name: "Blue", exact: true }).click();
  await expect(board.toolRow("Pen choices").getByRole("button", { name: "Blue", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Blue")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[200, 400], [500, 400]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", color: "#1971c2" });
});

test("A width from the pen's tool option bar: a stroke 1.5 wide, and 1.5 in the inspector", async ({ board, page }) => {
  await board.toolRow("Pen choices").getByRole("button", { name: "Width", exact: true }).click();
  const field = page.getByRole("dialog", { name: "Line width" }).getByRole("spinbutton", { name: "Exact width" });
  await field.fill("1.5");
  await field.press("Enter");
  await board.press("Escape");
  await expect(await board.widthField()).toHaveValue("1.5");
  await board.drag([[200, 400], [500, 400]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", width: 1.5 });
});

test("a pick in the inspector shows in the pen's tool option bar", { tag: "@regression" }, async ({ board }) => {
  await (await board.style("Green")).click();
  await board.width(6);
  await expect(board.toolRow("Pen choices").getByRole("button", { name: "Green", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await board.tip(board.toolRow("Pen choices").getByRole("button", { name: "Width", exact: true }))).toBe("Width 6");
});

test("An elbow from the tool option bar: the connector is an elbow and the inspector shows Elbow", async ({ board }) => {
  await board.press("a");
  await board.toolRow("Connector choices").getByRole("button", { name: "Elbow", exact: true }).click();
  await expect(await board.style("Elbow")).toHaveAttribute("aria-pressed", "true");
  await board.drag([[200, 300], [500, 500]]);
  expect((await board.objects())[0]).toMatchObject({ type: "connector", route: "elbow" });
});

test("One switch in two places: the switch in the pen's tool option bar turns the toolbar's on too", async ({ board }) => {
  const inRow = board.toolRow("Pen choices").getByRole("button", { name: "Recognise shapes", exact: true });
  await inRow.click();
  await expect(inRow).toHaveAttribute("aria-pressed", "true");
  await expect(board.button("Recognise shapes")).toHaveAttribute("aria-pressed", "true");
  expect(await board.tool()).toBe("Pen");
});

// --- the diagram types ----------------------------------------------------------------------

test("Open the diagram types: the Mermaid button shows the six types in place of the pen's tool option bar, and the pen stays active", async ({ board }) => {
  await expect(board.toolRow("Pen choices")).toBeVisible();
  await board.button("Mermaid diagram").click();
  const types = board.toolRow("Diagram types");
  expect(await types.getByRole("button").allTextContents()).toEqual(["Flowchart", "Mind map", "Sequence", "State", "Class", "Entity relationship"]);
  await expect(board.toolRow("Pen choices")).toHaveCount(0);
  await expect(board.button("Pen")).toHaveAttribute("aria-pressed", "true");
  await expect(board.button("Mermaid diagram")).toHaveAttribute("aria-pressed", "true");
  expect(await board.objects()).toEqual([]);
});

test("Close the diagram types with Escape: the pen's tool option bar is back and no diagram was added", async ({ board }) => {
  await board.button("Choose the diagram type").click();
  await expect(board.toolRow("Diagram types")).toBeVisible();
  await board.press("Escape");
  await expect(board.toolRow("Diagram types")).toHaveCount(0);
  await expect(board.toolRow("Pen choices")).toBeVisible();
  expect(await board.objects()).toEqual([]);
});

test("the diagram types close with a second click, a press on the board, a tool's button and a tool's key", { tag: "@regression" }, async ({ board }) => {
  const types = board.toolRow("Diagram types");
  for (const close of [() => board.button("Mermaid diagram").click(), () => board.click(300, 500), () => board.button("Pen").click(), () => board.press("v")]) {
    await board.button("Mermaid diagram").click();
    await expect(types).toBeVisible();
    await close();
    await expect(types).toHaveCount(0);
  }
  expect((await board.objects()).filter((o) => o.type === "mermaid")).toEqual([]);
});
