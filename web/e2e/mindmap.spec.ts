// mindmap-editor, and the mind map scenarios of selection, quick-bar, page-layout,
// mermaid-diagrams and undo-history. The colours in the inspector are in mindmap-colours.spec.ts.
import { test as base, expect, type Board } from "./fixtures";
import { openFile } from "./files";
import { BY_DEPTH, front, MindmapPage, TRIP } from "./mindmaps";

const test = base.extend<{ map: MindmapPage }>({
  map: async ({ board }, use) => use(new MindmapPage(board)),
});

// --- opening and closing -----------------------------------------------------------------------

test("Insert a mind map: the row adds one with only the root, coloured by depth, in the middle of the board, open for editing", async ({ board, map }) => {
  await board.button("Mermaid diagram").click();
  await board.toolRow("Diagram types").getByRole("button", { name: "Mind map" }).click();
  await map.selected("Topic");
  await expect(map.editor().locator(".node")).toHaveCount(1);
  expect(await map.source()).toBe(front(BY_DEPTH, "mindmap\n  root((Topic))"));
  const root = await map.box("Topic");
  expect(root.cx).toBeCloseTo(480, 0);
  expect(root.cy).toBeCloseTo(400, 0);
  expect(await map.fill("Topic")).toBe("#ffc078");
  await expect(map.sourceEditor()).toHaveCount(0);
});

test("Edit a mind map from Select; Open on a node and close: a double-click on a node opens the editor there, and Escape leaves the map selected", async ({ board, map, page }) => {
  await map.open();
  const [food, travel] = [await map.box("Food"), await map.box("Travel")];
  await board.press("Escape");
  await expect(map.editor()).toHaveCount(0);
  for (const [label, at] of [["Food", food], ["Travel", travel]] as const) {
    await page.mouse.dblclick(at.cx, at.cy);
    await map.selected(label);
    await expect(map.sourceEditor()).toHaveCount(0);
    await board.press("Escape");
    await expect(map.editor()).toHaveCount(0);
    expect(await board.selection()).toHaveLength(1);
  }
  await map.expectSource(TRIP);
});

test("A mind map with an error: a double-click opens the source editor, which shows the error", async ({ map, page }) => {
  await map.insert(TRIP);
  const { x, y, w, h } = map.placed;
  await map.board.inspector().getByRole("textbox", { name: "Mermaid source" }).fill(`${TRIP}\n  Second root`);
  await expect(map.board.inspector().getByRole("status")).toContainText("root");
  await map.board.click(900, 700);
  await page.mouse.dblclick(x + w / 2, y + h / 2);
  await expect(map.sourceEditor()).toBeVisible();
  await expect(map.sourceEditor().getByRole("status")).toContainText("root");
  await expect(map.editor()).toHaveCount(0);
});

test("a locked mind map does not open", { tag: "@regression" }, async ({ board, map, page }) => {
  await map.insert(TRIP);
  const { x, y, w, h } = map.placed;
  await board.press("Control+Shift+L");
  await page.mouse.dblclick(x + w / 2, y + h / 2);
  await board.frame();
  await expect(map.editor()).toHaveCount(0);
  await expect(map.sourceEditor()).toHaveCount(0);
});

test("Click the empty board: the editor closes and nothing is selected", async ({ board, map }) => {
  await map.open();
  await board.click(900, 650);
  await expect(map.editor()).toHaveCount(0);
  expect(await board.selection()).toEqual([]);
});

test("Done and a picked tool close the editor", { tag: "@regression" }, async ({ board, map }) => {
  await map.open();
  await board.quickBar().getByRole("button", { name: "Done" }).click();
  await expect(map.editor()).toHaveCount(0);
  expect(await board.selection()).toHaveLength(1);
  for (const tool of ["Select", "Pen"]) {
    await board.quickBar().getByRole("button", { name: "Edit mind map" }).click();
    await expect(map.editor()).toBeVisible();
    await board.button(tool).click();
    await expect(map.editor()).toHaveCount(0);
  }
});

// --- selecting -----------------------------------------------------------------------------------

test("Arrow keys: the right arrow goes from the root to the node on its right, the left arrow back and on", async ({ board, map }) => {
  await map.open();
  await map.selected("Trip");
  for (const [key, label] of [["ArrowRight", "Food"], ["ArrowRight", "Lunch"], ["ArrowRight", "Lunch"], ["ArrowLeft", "Food"], ["ArrowLeft", "Trip"], ["ArrowLeft", "Travel"]]) {
    await board.press(key);
    await map.selected(label);
  }
});

// --- adding and naming ---------------------------------------------------------------------------

test("Add a sub-node: Tab, a name and Enter add it below the selected node, selected", async ({ board, map, page }) => {
  await map.open(TRIP.replace("\n      Train", ""));
  await map.pick("Travel");
  await board.press("Tab");
  await page.keyboard.type("Train");
  await board.press("Enter");
  await map.expectSource(TRIP);
  await map.selected("Train");
});

test("Add a sibling: Enter adds it after the node and its branch", async ({ board, map, page }) => {
  await map.open("mindmap\n  root((Trip))\n    Food\n      Lunch\n    Money");
  await map.pick("Food");
  await board.press("Enter");
  await page.keyboard.type("Travel");
  await board.press("Enter");
  await map.expectSource("mindmap\n  root((Trip))\n    Food\n      Lunch\n    Travel\n    Money");
  await map.selected("Travel");
});

test("Add with the plus button: it adds a main branch at the root", async ({ board, map, page }) => {
  await map.open();
  await map.editor().getByRole("button", { name: "Add a sub-node" }).click();
  await page.keyboard.type("Money");
  await board.press("Enter");
  await map.expectSource(`${TRIP}\n    Money`);
});

test("A sibling takes the shape: a node after a cloud is a cloud", async ({ board, map, page }) => {
  await map.open(TRIP.replace("Food", ")Food(").replace("    Travel\n      Train", "    Money"));
  await map.pick("Food");
  await board.press("Enter");
  await page.keyboard.type("Travel");
  await board.press("Enter");
  await map.expectSource("mindmap\n  root((Trip))\n    )Food(\n      Lunch\n    )Travel(\n    Money");
  await expect(board.quickBar().getByRole("button", { name: "Cloud" })).toHaveAttribute("aria-pressed", "true");
});

test("Type over a name: typing replaces it and keeps the sub-nodes", async ({ board, map, page }) => {
  await map.open();
  await map.pick("Food");
  await page.keyboard.type("Meals");
  // The map follows while the user types.
  await map.expectSource(TRIP.replace("Food", "Meals"));
  await expect(map.field()).toBeFocused();
  await board.press("Enter");
  await map.selected("Meals");
  await map.expectSource(TRIP.replace("Food", "Meals"));
});

test("Tab goes on: Tab confirms a name and adds a sub-node", async ({ board, map, page }) => {
  await map.open("mindmap\n  root((Trip))");
  await board.press("Tab");
  await page.keyboard.type("Travel");
  await board.press("Tab");
  await page.keyboard.type("Train");
  await board.press("Enter");
  await map.expectSource("mindmap\n  root((Trip))\n    Travel\n      Train");
});

test("Take back a new node; A node taken back: Escape takes it away and leaves no change to undo", async ({ board, map, page }) => {
  await board.press("r");
  await board.drag([[700, 600], [800, 700]]);
  await map.insert(TRIP, 350, 300);
  await board.press("v");
  await board.drag([[700, 650], [750, 650]]);
  const rectangle = async () => (await board.objects()).find((o) => o.type === "shape")!.x;
  expect(await rectangle()).toBe(750);
  const { x, y, w, h } = map.placed;
  await page.mouse.dblclick(x + w / 2, y + h / 2);
  await map.pick("Food");
  await board.press("Tab");
  await expect(map.field()).toBeFocused();
  await board.press("Escape");
  await map.expectSource(TRIP);
  await map.selected("Food");
  await board.press("Control+z");
  await expect.poll(rectangle).toBe(700);
  await map.expectSource(TRIP);
});

test("Escape keeps a name: the node has it, and the editor stays open until the next Escape", async ({ board, map, page }) => {
  await map.open();
  await map.pick("Food");
  await page.keyboard.type("Meals");
  await board.press("Escape");
  await map.selected("Meals");
  await map.expectSource(TRIP.replace("Food", "Meals"));
  // A new node keeps its name too, as one change.
  await board.press("Tab");
  await page.keyboard.type("Soup");
  await board.press("Escape");
  await map.selected("Soup");
  await board.press("Control+z");
  await map.expectSource(TRIP.replace("Food", "Meals"));
  await expect(map.editor()).toBeVisible();
  await board.press("Escape");
  await expect(map.editor()).toHaveCount(0);
});

test("Escape in the inspector gives the keys to the open mind map, not to the board", { tag: "@regression" }, async ({ board, map }) => {
  await map.open();
  await map.pick("Travel");
  await board.inspector().getByRole("textbox", { name: "Mermaid source" }).click();
  await board.press("Escape");
  await expect(map.editor()).toBeFocused();
});

// Mermaid refuses a blank between the closing quote and the bracket, but such a source reaches the open editor.
test("a node with a blank behind its quotes becomes underlined with its name alone, whatever its brackets", { tag: "@regression" }, async ({ board, map }) => {
  await map.open();
  const source = board.inspector().getByRole("textbox", { name: "Mermaid source" });
  for (const [open, close] of [["[", "]"], ["(", ")"], ["((", "))"], ["{{", "}}"], [")", "("], ["))", "(("]]) {
    const node = (blank: string) => TRIP.replace("Travel", `b${open}"Travel"${blank}${close}`);
    await source.fill(node(""));
    await map.expectSource(node(""));
    await map.pick("Travel");
    await source.fill(node(" "));
    await map.expectSource(node(" "));
    await expect(board.inspector().getByRole("status")).toContainText("got blanks");
    await board.quickBar().getByRole("button", { name: "Underlined" }).click();
    await map.expectSource(TRIP);
  }
});

test("undo to a source with a blank behind the quotes: the node still becomes underlined with its name alone", { tag: "@regression" }, async ({ board, map }) => {
  await map.open();
  const source = board.inspector().getByRole("textbox", { name: "Mermaid source" });
  const broken = TRIP.replace("Travel", 'b["Travel" ]');
  await source.fill(broken);
  await map.expectSource(broken);
  await source.press("Escape");
  await expect(map.editor()).toBeFocused();
  await source.fill(TRIP);
  await map.expectSource(TRIP);
  await source.press("Escape");
  await map.pick("Travel");
  await board.press("Control+z");
  await map.expectSource(broken);
  await board.quickBar().getByRole("button", { name: "Underlined" }).click();
  await map.expectSource(TRIP);
});

test("an empty name confirmed brings the old one back, F2 opens the name as it is, and a press elsewhere confirms", { tag: "@regression" }, async ({ board, map, page }) => {
  await map.open();
  await map.pick("Food");
  await board.press("F2");
  await expect(map.field()).toHaveValue("Food");
  await map.field().fill("");
  await board.press("Enter");
  await map.expectSource(TRIP);
  await map.node("Lunch").dblclick();
  await expect(map.field()).toHaveValue("Lunch");
  await map.field().fill("Dinner");
  await map.node("Travel").click();
  await map.selected("Travel");
  await map.expectSource(TRIP.replace("Lunch", "Dinner"));
  // A new node without a name is gone after a press elsewhere, also on the empty board.
  await board.press("Tab");
  await board.click(900, 650);
  await expect(map.editor()).toHaveCount(0);
  await map.expectSource(TRIP.replace("Lunch", "Dinner"));
  await page.keyboard.press("Escape");
});

test("Brackets in a name: a name with brackets shows exactly that text in the shape the node had", async ({ board, map, page }) => {
  await map.open(TRIP.replace("Food", "[Food]"));
  await map.pick("Food");
  await page.keyboard.type("Food (all) [new]");
  await board.press("Enter");
  await map.selected("Food (all) [new]");
  await expect(board.quickBar().getByRole("button", { name: "Box", exact: true })).toHaveAttribute("aria-pressed", "true");
  await map.pick("Travel");
  await page.keyboard.type("~~a~~ [b](c) <i>d</i>");
  await board.press("Enter");
  await map.selected("~~a~~ [b](c) <i>d</i>");
  await board.press("Escape");
  // What Mermaid drew, as an exported SVG holds it.
  expect(await map.drawnTexts()).toEqual(expect.arrayContaining(["Food (all) [new]", "~~a~~ [b](c) <i>d</i>"]));
});

/** Adds a sub-node of the root for each name, with the root selected before and after. */
async function addNames(board: Board, map: MindmapPage, names: string[]): Promise<void> {
  for (const name of names) {
    await board.press("Tab");
    await board.page.keyboard.insertText(name);
    await board.press("Enter");
    await map.selected(name);
    await board.press("Escape");
    await board.quickBar().getByRole("button", { name: "Edit mind map" }).click();
    await map.selected("T");
  }
}

/** Opens the selected node's name with F2, which shows `opened`, and writes `more` after it. */
async function writeOn(board: Board, map: MindmapPage, opened: string, more: string): Promise<void> {
  await board.press("F2");
  await expect(map.field()).toHaveValue(opened);
  await board.press("End");
  await board.page.keyboard.type(more);
  await board.press("Enter");
  await map.selected(opened + more);
}

test("Names that only look like Markdown: they and other signs show as they were typed", async ({ board, map }) => {
  await map.open("mindmap\n  root((T))");
  const names = ["2*3*4", "snake_case_x", "- dash", "1. one", "* star", "+ plus", "# head", "~~x~~", "a**b**c", "C:\\temp\\", "http://x.y/z_a_", "%% x", ":::x", "&amp; &#40;", "ünï 😀", "a: b; c", "-- x --"];
  await addNames(board, map, names);
  await board.press("Escape");
  const drawn = (await map.drawnRuns()).slice(1);
  expect(drawn.map((runs) => runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim()).sort()).toEqual([...names].sort());
  expect(drawn.flat().every((r) => r.style === "")).toBe(true);
});

test("Bold and italic in a name: the node shows them, and the source keeps the marks", async ({ board, map }) => {
  await map.open("mindmap\n  root((T))");
  await addNames(board, map, ["**Food** and _drink_"]);
  await map.expectSource("mindmap\n  root((T))\n    **Food** and _drink_");
  await board.press("Escape");
  expect((await map.drawnRuns())[1]).toEqual([{ text: "Food", style: "bold" }, { text: " and ", style: "" }, { text: "drink", style: "italic" }]);
});

test("Code in a name: it shows as code, and with its backticks when it has brackets", async ({ board, map }) => {
  await map.open("mindmap\n  root((T))");
  await addNames(board, map, ["`npm ci`", "`f(x)`"]);
  await board.press("Escape");
  const drawn = await map.drawnRuns();
  expect(drawn).toContainEqual([{ text: "npm ci", style: "code" }]);
  expect(drawn).toContainEqual([{ text: "`f(x)`", style: "" }]);
});

test("A star that stays a star: a backslash before it keeps it plain", async ({ board, map }) => {
  await map.open("mindmap\n  root((T))");
  await addNames(board, map, ["\\*new\\*"]);
  await board.press("Escape");
  expect((await map.drawnRuns())[1]).toEqual([{ text: "*new*", style: "" }]);
});

test("Open a bold name: F2 and a double-click show its marks, and the bold stays", async ({ board, map }) => {
  await map.open("mindmap\n  root((T))\n    **Food**");
  await map.pick("**Food**");
  await writeOn(board, map, "**Food**", " now");
  await map.expectSource("mindmap\n  root((T))\n    **Food** now");
  await map.node("**Food** now").dblclick();
  await expect(map.field()).toHaveValue("**Food** now");
  await board.press("Enter");
  await board.press("Escape");
  expect((await map.drawnRuns())[1]).toEqual([{ text: "Food", style: "bold" }, { text: " now", style: "" }]);
});

test("A name saved with stars: it opens with backslashes and goes on showing its stars", async ({ board, map }) => {
  await map.open("mindmap\n  #42;#42;d#42;#42;");
  await writeOn(board, map, "\\*\\*d\\*\\*", "!");
  await map.expectSource("mindmap\n  #42;#42;d#42;#42;!");
  await board.press("Escape");
  expect(await map.drawnRuns()).toEqual([[{ text: "**d**!", style: "" }]]);
});

test("keys pressed without waiting for the drawing all count, and closing at once loses nothing", { tag: "@regression" }, async ({ map, page }) => {
  await map.open("mindmap\n  root((Trip))");
  for (const key of ["Tab", "A", "Tab", "B", "Enter", "Enter", "C", "Enter", "F2", "End", "D", "Enter", "Escape"]) await page.keyboard.press(key);
  await map.expectSource("mindmap\n  root((Trip))\n    A\n      B\n      CD");
  await expect(map.editor()).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await map.expectSource("mindmap\n  root((Trip))\n    A\n      B\n      C");
});

// --- removing, moving, ordering, shapes -----------------------------------------------------------

test("Remove a branch: Delete takes the node with its sub-nodes and leaves the map", async ({ board, map }) => {
  await map.open();
  await map.pick("Travel");
  await board.press("Delete");
  await map.expectSource("mindmap\n  root((Trip))\n    Food\n      Lunch");
  await map.selected("Food");
  await expect(map.node("Train")).toHaveCount(0);
});

test("Delete on the root: nothing changes", async ({ board, map }) => {
  await map.open();
  const changes = await board.boardChanges();
  await board.press("Delete");
  await board.press("Backspace");
  await map.selected("Trip");
  expect(await map.source()).toBe(TRIP);
  expect(await board.boardChanges()).toBe(changes);
});

test("Drag onto another node: the node becomes the last sub-node there, and stays selected", async ({ board, map, page }) => {
  await map.open();
  const [train, food] = [await map.box("Train"), await map.box("Food")];
  await page.mouse.move(train.cx, train.cy);
  await page.mouse.down();
  await page.mouse.move(food.cx, food.cy, { steps: 5 });
  // While dragging, the node it would go to is marked, and the bar is out of the way.
  await expect(map.node("Food")).toHaveClass(/target/);
  await expect(board.quickBar()).toHaveCount(0);
  await page.mouse.up();
  await map.expectSource("mindmap\n  root((Trip))\n    Food\n      Lunch\n      Train\n    Travel");
  await map.selected("Train");
});

test("The key while a node is dragged: Escape leaves the node where it is", async ({ board, map, page }) => {
  await map.open();
  const [train, food] = [await map.box("Train"), await map.box("Food")];
  const keys = page.getByRole("note", { name: "Mind map keys" });
  await page.mouse.move(train.cx, train.cy);
  await page.mouse.down();
  await page.mouse.move(food.cx, food.cy, { steps: 5 });
  await expect(keys).toHaveText("Esc leave the node where it is");
  await board.press("Escape");
  await expect(keys).toContainText("sub-node");
  await page.mouse.up();
  expect(await map.source()).toBe(TRIP);
});

test("Drop into its own branch: a node dropped on its sub-node, on itself or on the board stays", async ({ board, map }) => {
  await map.open();
  const changes = await board.boardChanges();
  await map.dragNode("Travel", "Train");
  await map.dragNode("Trip", "Food");
  const food = await map.box("Food");
  await board.drag([[food.cx, food.cy], [food.cx + 20, food.cy + 200]]);
  await board.drag([[food.cx, food.cy], [food.cx + 7, food.cy]]);
  expect(await map.source()).toBe(TRIP);
  expect(await board.boardChanges()).toBe(changes);
});

test("Move up: Alt+Up swaps a node and its branch with the sibling before it, Alt+Down back", async ({ board, map }) => {
  await map.open();
  await map.pick("Travel");
  await board.press("Alt+ArrowUp");
  await map.expectSource("mindmap\n  root((Trip))\n    Travel\n      Train\n    Food\n      Lunch");
  await map.selected("Travel");
  await board.press("Alt+ArrowDown");
  await map.expectSource(TRIP);
});

test("Make a node a cloud; The bar of the mind map editor: the bar has the seven shapes, Edit source and Done, and gives a node its shape", async ({ board, map }) => {
  await map.open();
  const bar = board.quickBar();
  expect(await bar.getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.textContent!.trim()))).toEqual([
    "Underlined", "Box", "Rounded box", "Circle", "Hexagon", "Cloud", "Bang", "Edit source", "Done",
  ]);
  await expect(bar.locator("[aria-pressed='true']")).toHaveAttribute("aria-label", "Circle");
  await map.pick("Food");
  for (const [shape, written] of [["Cloud", ")Food("], ["Bang", "))Food(("], ["Hexagon", "{{Food}}"], ["Rounded box", "(Food)"], ["Box", "[Food]"], ["Underlined", "Food"]]) {
    await bar.getByRole("button", { name: shape, exact: true }).click();
    await map.expectSource(TRIP.replace("Food", written));
    await expect(bar.locator("[aria-pressed='true']")).toHaveAttribute("aria-label", shape);
    await map.selected("Food");
  }
});

test("a shape picked for a new node is part of adding it", { tag: "@regression" }, async ({ board, map, page }) => {
  await map.open();
  await board.press("Tab");
  await board.quickBar().getByRole("button", { name: "Cloud" }).click();
  await expect(map.field()).toBeFocused();
  await page.keyboard.type("Money");
  await board.press("Enter");
  await map.expectSource(`${TRIP}\n    )Money(`);
  await board.press("Control+z");
  await map.expectSource(TRIP);
});

// --- the source and the place ----------------------------------------------------------------------

test("A comment stays: renaming, adding and moving other nodes keeps comments, classes and settings", async ({ board, map, page }) => {
  const source = "---\ntitle: Trip # ours\n---\nmindmap\n  root((Trip))\n    Food\n    :::urgent\n    %% ask Anna\n    Travel\n      Train";
  await map.open(source);
  await map.pick("Food");
  await page.keyboard.type("Meals");
  await board.press("Enter");
  await board.press("Tab");
  await page.keyboard.type("Lunch");
  await board.press("Enter");
  await map.selected("Lunch");
  await map.dragNode("Train", "Meals");
  await map.expectSource("---\ntitle: Trip # ours\n---\nmindmap\n  root((Trip))\n    Meals\n    :::urgent\n      Lunch\n      Train\n    %% ask Anna\n    Travel");
});

test("The root stays in place: a map that grows to the left keeps its root where it is", async ({ board, map, page }) => {
  await map.open();
  const root = await map.box("Trip");
  const train = await map.box("Train");
  expect(train.cx).toBeLessThan(root.cx);
  await map.pick("Train");
  await board.press("Tab");
  await page.keyboard.type("A long name for a seat");
  await board.press("Enter");
  await expect(map.node("A long name for a seat")).toBeVisible();
  await expect.poll(async () => (await map.box("A long name for a seat")).x).toBeLessThan(train.x - 50);
  const after = await map.box("Trip");
  expect(Math.abs(after.x - root.x)).toBeLessThan(1);
  expect(Math.abs(after.y - root.y)).toBeLessThan(1);
});

test("the wheel zooms and the middle button pans over a node", { tag: "@regression" }, async ({ board, map, page }) => {
  await map.open();
  const root = await map.box("Trip");
  await board.drag([[root.cx, root.cy], [root.cx + 60, root.cy + 40]], { button: "middle" });
  await expect.poll(async () => (await map.box("Trip")).cx).toBeCloseTo(root.cx + 60, 0);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await board.view()).zoom).toBeGreaterThan(1);
  await expect.poll(async () => (await map.box("Trip")).width).toBeGreaterThan(root.width * 1.05);
  await map.selected("Trip");
});

// --- the page around it ------------------------------------------------------------------------------

test("Open the mind map editor from the quick bar: Edit mind map stands before Edit source there and in More", async ({ board, map, page }) => {
  await map.insert(TRIP);
  const bar = board.quickBar();
  const texts = await bar.getByRole("button").evaluateAll((els) => els.map((el) => el.textContent!.trim()));
  expect(texts.indexOf("Edit mind map")).toBeGreaterThanOrEqual(0);
  expect(texts.indexOf("Edit source")).toBe(texts.indexOf("Edit mind map") + 1);
  await bar.getByRole("button", { name: "Edit mind map" }).click();
  await map.selected("Trip");
  await board.press("Escape");
  await bar.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit mind map" }).click();
  await map.selected("Trip");
});

test("From the mind map editor to the source: Edit source closes it and opens the source editor with the last change", async ({ board, map, page }) => {
  await map.open();
  await map.pick("Food");
  await page.keyboard.type("Meals");
  await board.quickBar().getByRole("button", { name: "Edit source" }).click();
  await expect(map.editor()).toHaveCount(0);
  const text = map.sourceEditor().getByRole("textbox", { name: "Mermaid source" });
  await expect(text).toHaveValue(TRIP.replace("Food", "Meals"));
  // It is an edit of its own.
  await text.fill(TRIP);
  await board.press("Escape");
  await map.expectSource(TRIP);
  await board.press("Control+z");
  await map.expectSource(TRIP.replace("Food", "Meals"));
});

test("The keys change while naming: the line at the bottom shows the keys of the moment and does not draw", async ({ board, map, page }) => {
  await map.open();
  const line = page.getByRole("note", { name: "Mind map keys" });
  await expect(line).toContainText("sub-node");
  await expect(line).toContainText("remove");
  await line.click();
  await map.selected("Trip");
  await board.press("F2");
  await expect(line).toContainText("Enter Esc done");
  await expect(line).not.toContainText("remove");
  // It leaves the controls at the bottom left free.
  const [box, history] = [(await line.boundingBox())!, (await page.getByRole("group", { name: "History" }).boundingBox())!];
  expect(box.y + box.height).toBeLessThanOrEqual(history.y);
  await expect(board.quickBar()).toBeVisible();
});

// --- the history ---------------------------------------------------------------------------------------

test("Undo a new node: one undo takes the node and its name, and the editor stays open", async ({ board, map, page }) => {
  await map.open();
  await map.pick("Travel");
  await board.press("Tab");
  await page.keyboard.type("Bus");
  await board.press("Enter");
  await map.expectSource(`${TRIP}\n      Bus`);
  await board.press("Control+z");
  await map.expectSource(TRIP);
  await expect(map.node("Bus")).toHaveCount(0);
  await expect(map.editor()).toBeVisible();
  await board.press("Control+Shift+z");
  await map.expectSource(`${TRIP}\n      Bus`);
  await expect(map.node("Bus")).toBeVisible();
  // The button too, also while a name is written: the name is confirmed and then undone.
  await map.pick("Food");
  await page.keyboard.type("Meals");
  await board.history("Undo").click();
  await map.expectSource(`${TRIP}\n      Bus`);
  await map.selected("Food");
  await board.history("Undo").click();
  await map.expectSource(TRIP);
});

test("a connector stuck to the map follows while it is edited, in the same step", { tag: "@regression" }, async ({ board, map, page }) => {
  await map.insert(TRIP, 350, 300);
  const { x, y, w, h } = map.placed;
  await board.press("a");
  await board.drag([[x + w + 250, y + h / 2], [x + w - 1, y + h / 2]]);
  const end = async () => (await board.objects()).find((o) => o.type === "connector")!.x2 as number;
  const before = await end();
  await board.press("v");
  await page.mouse.dblclick(x + w / 2, y + h / 2);
  await map.pick("Lunch");
  await board.press("Tab");
  await page.keyboard.type("A very long lunch");
  await board.press("Enter");
  await expect.poll(end).toBeGreaterThan(before + 50);
  await board.press("Control+z");
  await expect.poll(end).toBe(before);
  await map.expectSource(TRIP);
});

// --- the look ------------------------------------------------------------------------------------------

const SHAPED = "mindmap\n  root((Trip))\n    [A box]\n    (Rounded)";

test("A mind map without colours: its nodes are grey", async ({ map }) => {
  await map.open(SHAPED);
  await map.plain();
  for (const label of ["Trip", "A box", "Rounded"]) {
    const [r, g, b] = [1, 3, 5].map(((c: string) => (i: number) => parseInt(c.slice(i, i + 2), 16))(await map.fill(label)));
    expect(Math.max(r, g, b) - Math.min(r, g, b), label).toBeLessThan(8);
  }
});

test("A mind map with its own colours: the root has the source's colour, and the levels malzeit's", async ({ map }) => {
  await map.open(front("config:\n  mindmap:\n    colorBy: depth\n  themeVariables:\n    git0: '#374151'\n    gitBranchLabel0: '#ffffff'", SHAPED));
  expect(await map.fill("Trip")).toBe("#374151");
  expect(await map.fill("A box")).toBe("#a5d8ff");
  const root = await map.box("Trip");
  await expect.poll(() => map.brightest(root.cx, root.cy, 15)).toBeGreaterThan(240);
});

test("Box and rounded box: the corner of a box is filled, that of a rounded box is not", async ({ map }) => {
  await map.open(front(BY_DEPTH, SHAPED));
  const board = async (label: string) => {
    const b = await map.box(label);
    return map.board.colorAt(b.x + 3, b.y + 3, 0);
  };
  await map.board.press("Escape");
  await map.board.press("Escape");
  await map.board.page.mouse.dblclick(map.placed.x + map.placed.w / 2, map.placed.y + map.placed.h / 2);
  await map.selected("Trip");
  expect(await board("A box")).toBe("#a5d8ff");
  expect(await board("Rounded")).not.toBe("#a5d8ff");
});

test("a mind map of an older board opens and keeps its place", { tag: "@regression" }, async ({ board, map, page }) => {
  await openFile(board, "old.malzeit", JSON.stringify({ malzeit: 1, objects: [{ id: "m", type: "mermaid", x: 0, y: 0, w: 600, h: 500, source: TRIP }] }));
  await expect.poll(() => map.source()).toBe(TRIP);
  await board.press("v");
  const { x, y, zoom } = await board.view();
  await page.mouse.dblclick((300 - x) * zoom, (250 - y) * zoom);
  await map.selected("Trip");
  const root = await map.box("Trip");
  await board.press("Tab");
  await page.keyboard.type("Money");
  await board.press("Enter");
  await expect(map.node("Money")).toBeVisible();
  expect(Math.abs((await map.box("Trip")).cx - root.cx)).toBeLessThan(1.5);
});

test("Signs written by name: © and a dash open as themselves, and the node still shows them after a change", async ({ board, map }) => {
  await map.open("mindmap\n  x #copy; y &mdash; z");
  await writeOn(board, map, "x © y — z", "!");
  await map.expectSource("mindmap\n  x #copy; y &mdash; z!");
  await board.press("Escape");
  expect(await map.drawnTexts()).toEqual(["x © y — z!"]);
});

test("A name on two lines: it opens on one and stays on two when it is changed", async ({ board, map, page }) => {
  await map.open("mindmap\n  root((T))\n    [one<br>two]");
  await map.pick("one two");
  await writeOn(board, map, "one two", " three");
  await map.expectSource("mindmap\n  root((T))\n    [one<br>two three]");
  // Deleted and typed again in the same edit, the blank is the line break again.
  await board.press("F2");
  await board.press("Home");
  for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "Delete", "Space"]) await page.keyboard.press(key);
  await board.press("End");
  await page.keyboard.type("!");
  await board.press("Enter");
  await map.expectSource("mindmap\n  root((T))\n    [one<br>two three!]");
  // A name typed over is a new one.
  await page.keyboard.type("one two");
  await board.press("Enter");
  await map.expectSource("mindmap\n  root((T))\n    [one two]");
});

test("No room for another node: a mind map that would be too long keeps what fits, and a message says why", async ({ board, map, page }) => {
  // Most of it is a comment, so that it is drawn at once.
  const head = "mindmap\n  root((T))\n    Food\n    %% ";
  const full = head + "x".repeat(50_000 - head.length - 3);
  await map.open(full);
  await map.pick("Food");
  await board.press("Tab");
  await expect(page.getByRole("alert")).toContainText("This mind map is too long: it has 50,005 characters, and 50,000 is the most.");
  await expect(map.field()).not.toBeFocused();
  await map.selected("Food");
  await page.getByRole("button", { name: "Dismiss" }).click();
  await board.press("F2");
  await board.press("End");
  await page.keyboard.type("1234");
  await expect(page.getByRole("alert")).toContainText("it has 50,001 characters");
  await expect(map.field()).toHaveValue("Food1234");
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(map.editor()).toBeVisible();
  await map.expectSource(full.replace("Food", "Food123"));
  await board.press("Enter");
  await expect(page.getByRole("alert")).toContainText("It keeps the last change that fits.");
  await page.getByRole("button", { name: "Dismiss" }).click();
  await map.colourBy("By depth").click();
  await expect(page.getByRole("alert")).toContainText("This mind map is too long");
  await map.expectSource(full.replace("Food", "Food123"));
});

test("a name with signs and a line break left with Escape keeps what was typed, and unchanged it stays as written", { tag: "@regression" }, async ({ board, map, page }) => {
  const source = "mindmap\n  root((T))\n    [one #copy;<br>two &mdash; 3]";
  await map.open(source);
  await map.pick("one © two — 3");
  await board.press("F2");
  await expect(map.field()).toHaveValue("one © two — 3");
  await board.press("Escape");
  await expect(map.field()).not.toBeFocused();
  await map.expectSource(source);
  await board.press("F2");
  await board.press("End");
  await page.keyboard.type("4");
  await board.press("Escape");
  await map.selected("one © two — 34");
  await map.expectSource(source.replace("3]", "34]"));
  // The changed name was the only step: one undo brings the source back as it was written.
  await board.press("Control+z");
  await map.expectSource(source);
});
