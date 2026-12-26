// The quick bar at the selection: where it shows, what it holds, the Details popover, moving and
// pinning (quick-bar spec), and where the source editor opens (mermaid-diagrams spec, "Where the
// source editor opens").
import type { Locator } from "@playwright/test";
import { Board, expect, test } from "./fixtures";
import { images, pastePicture } from "./pictures";

const BLACK = "#1e1e1e";
const RED = "#e03131";
const BLUE = "#1971c2";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function ellipse(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("o");
  await board.drag([[x1, y1], [x2, y2]]);
}

/** Selects what is at (x, y) with the Select tool. */
async function select(board: Board, x: number, y: number): Promise<void> {
  await board.press("v");
  await board.click(x, y);
}

function pinnedBar(board: Board) {
  return board.page.getByRole("toolbar", { name: "Pinned quick bar" });
}

function details(board: Board) {
  return board.page.getByRole("dialog", { name: "Image details" });
}

function linkLines(board: Board) {
  return board.page.locator(".link-line line");
}

async function box(locator: Locator) {
  return (await locator.boundingBox())!;
}

/** The names of a bar's buttons, in order. */
async function buttons(bar: Locator): Promise<string[]> {
  return bar.getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.textContent!.trim()));
}

/** Pastes a 200 x 150 image with its middle at (x, y); it is selected afterwards. */
async function image(board: Board, x = 300, y = 400): Promise<string> {
  await pastePicture(board, "screenshot", 400, 300, x, y);
  return (await images(board))[0].id;
}

test.describe("The quick bar at the selection", () => {
  test("Select a rectangle: the bar shows just above it", async ({ board }) => {
    await rect(board, 400, 300, 560, 400);
    await select(board, 400, 350);
    const b = await box(board.quickBar());
    expect(b.y + b.height).toBeLessThanOrEqual(300);
    // With room for the connect dot and the rotate handle.
    expect(b.y + b.height).toBeGreaterThan(235);
    expect(Math.abs(b.x + b.width / 2 - 480)).toBeLessThan(2);
  });

  test("No room above: the bar shows below a rectangle at the top edge", async ({ board }) => {
    // Drawn from the bottom corner up: the tool option bar of the shape tool covers the top corner.
    await rect(board, 560, 170, 400, 70);
    await select(board, 400, 120);
    const b = await box(board.quickBar());
    expect(b.y).toBeGreaterThanOrEqual(170);
    expect(b.y).toBeLessThan(235);
  });

  test("Hidden while moving: no bar during the drag, then above the new place", async ({ board, page }) => {
    await rect(board, 400, 300, 560, 400);
    await select(board, 400, 350);
    await expect(board.quickBar()).toBeVisible();
    await page.mouse.move(400, 350);
    await page.mouse.down();
    await page.mouse.move(400, 450, { steps: 5 });
    await board.frame();
    await expect(board.quickBar()).toHaveCount(0);
    await page.mouse.up();
    await board.frame();
    const b = await box(board.quickBar());
    expect(b.y + b.height).toBeLessThanOrEqual(400);
    expect(b.y + b.height).toBeGreaterThan(335);
  });

  test("the bar follows the view", { tag: "@regression" }, async ({ board, page }) => {
    await rect(board, 400, 300, 560, 400);
    await select(board, 400, 350);
    const before = await box(board.quickBar());
    await page.keyboard.down(" ");
    await board.drag([[700, 600], [600, 500]]);
    await page.keyboard.up(" ");
    await board.frame();
    const after = await box(board.quickBar());
    expect(after.x).toBeCloseTo(before.x - 100, 0);
    expect(after.y).toBeCloseTo(before.y - 100, 0);
  });
});

test.describe("What the quick bar holds", () => {
  test("Shapes and a text: the line colour red, the widths, Delete and More", async ({ board }) => {
    await (await board.style("Red")).click();
    await rect(board, 200, 200, 300, 300);
    await board.press("t");
    await board.click(500, 300);
    await board.page.keyboard.type("API");
    await board.press("Escape");
    await board.press("Control+a");
    const bar = board.quickBar();
    expect(await board.tip(bar.getByRole("button", { name: "Line colour" }))).toBe("Line colour Red");
    await expect(bar.getByRole("button", { name: "Width" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Delete" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "More", exact: true })).toBeVisible();
  });

  test("A rectangle and an image: the line colour red, widths, Delete and More, no Details", async ({ board }) => {
    await (await board.style("Red")).click();
    await rect(board, 600, 200, 700, 300);
    await image(board);
    await board.press("Control+a");
    const bar = board.quickBar();
    expect(await board.tip(bar.getByRole("button", { name: "Line colour" }))).toBe("Line colour Red");
    await expect(bar.getByRole("button", { name: "Width" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Details" })).toHaveCount(0);
    await expect(bar.getByRole("button", { name: "More", exact: true })).toBeVisible();
    // Blue changes the rectangle and leaves the image as it is.
    await board.lineColour("Blue");
    const objects = await board.objects();
    expect(objects.find((o) => o.type === "shape")).toMatchObject({ color: BLUE });
    expect(objects.find((o) => o.type === "image")).not.toHaveProperty("color");
  });

  test("A note and a rectangle: only Align, Delete and More", async ({ board }) => {
    await rect(board, 200, 200, 300, 300);
    await board.press("n");
    await board.click(500, 300);
    await board.press("Escape");
    await board.press("Control+a");
    expect(await buttons(board.quickBar())).toEqual(["Align", "Delete", "More", "Pin the quick bar"]);
  });

  test("A text and an image: the line colour red, Text size, Font, Align, Delete and More, and no width", async ({ board }) => {
    await (await board.style("Red")).click();
    await board.press("t");
    await board.click(600, 300);
    await board.page.keyboard.type("API");
    await board.press("Escape");
    await image(board);
    await board.press("Control+a");
    expect((await board.objects()).map((o) => o.type)).toEqual(["text", "image"]);
    const bar = board.quickBar();
    expect(await buttons(bar)).toEqual(["Line colour", "Text size", "Font", "Align", "Delete", "More", "Pin the quick bar"]);
    expect(await board.tip(bar.getByRole("button", { name: "Line colour" }))).toBe("Line colour Red");
  });

  test("A frame and a shape: the line colour red, the width, Align, Delete and More", async ({ board }) => {
    await board.press("f");
    await board.drag([[200, 250], [400, 450]]);
    await board.press("r");
    await (await board.style("Red")).click();
    await board.drag([[500, 250], [600, 350]]);
    await board.press("Control+a");
    expect(await board.selection()).toHaveLength(2);
    const bar = board.quickBar();
    expect(await buttons(bar)).toEqual(["Line colour", "Width", "Align", "Delete", "More", "Pin the quick bar"]);
    expect(await board.tip(bar.getByRole("button", { name: "Line colour" }))).toBe("Line colour Red");
  });

  test("An image: Details, Crop, Delete and More", async ({ board }) => {
    await image(board);
    expect(await buttons(board.quickBar())).toEqual(["Details", "Crop", "Delete", "More", "Pin the quick bar"]);
  });
});

test.describe("Changes from the quick bar", () => {
  test("Recolour from the quick bar: the rectangle is blue, the menu closed, and so is the next object", async ({ board }) => {
    await rect(board, 200, 200, 300, 300);
    await select(board, 200, 250);
    await board.lineColour("Blue");
    expect((await board.objects())[0]).toMatchObject({ color: BLUE });
    await expect(board.colours("Line colour")).toHaveCount(0);
    await rect(board, 500, 200, 600, 300);
    expect((await board.objects())[1]).toMatchObject({ color: BLUE });
  });

  test("Delete from the quick bar: gone, then back with Ctrl+Z", async ({ board }) => {
    await rect(board, 200, 200, 300, 300);
    await select(board, 200, 250);
    await board.quickBar().getByRole("button", { name: "Delete" }).click();
    expect(await board.objects()).toEqual([]);
    await board.press("Control+z");
    expect(await board.objects()).toHaveLength(1);
  });

  test("Beside the diagram: Edit source opens the editor beside a diagram on the left half", async ({ board, page }) => {
    await page.mouse.move(200, 400);
    await board.press("m");
    const editor = page.getByRole("dialog", { name: "Mermaid source" });
    await expect(editor).toBeVisible();
    await board.press("Escape");
    await expect(editor).toBeHidden();
    await board.quickBar().getByRole("button", { name: "Edit source" }).click();
    await expect(editor).toBeVisible();
    const diagram = (await board.objects())[0] as unknown as { x: number; y: number; w: number; h: number };
    expect((await box(editor)).x).toBeGreaterThanOrEqual(diagram.x + diagram.w);
  });

  test("No room beside it: the editor of a diagram filling the board opens in the middle", async ({ board, page }) => {
    await page.mouse.move(480, 400);
    await board.press("m");
    const editor = page.getByRole("dialog", { name: "Mermaid source" });
    await expect(editor).toBeVisible();
    await board.press("Escape");
    await expect(editor).toBeHidden();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Zoom in" }).click();
    await board.frame();
    await page.mouse.dblclick(480, 400);
    await expect(editor).toBeVisible();
    const e = await box(editor);
    expect(Math.abs(e.x + e.width / 2 - 600)).toBeLessThan(2);
  });
});

test.describe("The Details popover", () => {
  test("Open the details: beside the image, with its size, format and name", async ({ board }) => {
    await image(board);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    const pop = details(board);
    await expect(pop).toContainText("Size");
    await expect(pop).toContainText("Format");
    await expect(pop.getByRole("textbox", { name: "Name" })).toBeVisible();
    // The image spans 200 to 400; the popover starts right of it.
    expect((await box(pop)).x).toBeGreaterThanOrEqual(400);
  });

  test("Name in the popover: Backspace edits the name, Delete leaves the image", async ({ board }) => {
    const id = await image(board);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    await details(board).getByRole("textbox", { name: "Name" }).click();
    await board.page.keyboard.type("Login error");
    await board.page.keyboard.press("Backspace");
    await board.page.keyboard.press("Delete");
    await expect(details(board).getByRole("textbox", { name: "Name" })).toHaveValue("Login erro");
    await board.press("Escape");
    expect((await board.objects()).find((o) => o.id === id)).toMatchObject({ name: "Login erro" });
  });
});

test.describe("Moving and pinning", () => {
  test("Move the bar away: it stays where it was dropped, with a dashed line", async ({ board }) => {
    await rect(board, 400, 300, 560, 400);
    await select(board, 400, 350);
    const before = await box(board.quickBar());
    const grip = await box(board.quickBar().locator(".ui-grip"));
    await board.drag([[grip.x + grip.width / 2, grip.y + grip.height / 2], [grip.x + grip.width / 2 + 200, grip.y + grip.height / 2]]);
    const after = await box(board.quickBar());
    expect(after.x).toBeCloseTo(before.x + 200, 0);
    expect(after.y).toBeCloseTo(before.y, 0);
    await expect(linkLines(board)).toHaveCount(1);
  });

  test("Back to following: a new selection brings the bar back above it", async ({ board }) => {
    await rect(board, 400, 300, 560, 400);
    // Away from the window's edge, so the bar of shapes, wider with kind and fill, fits above it.
    await ellipse(board, 300, 500, 400, 600);
    await select(board, 400, 350);
    const grip = await box(board.quickBar().locator(".ui-grip"));
    await board.drag([[grip.x + 5, grip.y + 5], [grip.x + 205, grip.y + 5]]);
    await select(board, 300, 550);
    const b = await box(board.quickBar());
    expect(b.y + b.height).toBeLessThanOrEqual(500);
    expect(Math.abs(b.x + b.width / 2 - 350)).toBeLessThan(2);
    await expect(linkLines(board)).toHaveCount(0);
  });

  test("Pinned details stay with the image: also when a rectangle is selected", async ({ board }) => {
    // The rectangle first: picking the rectangle tool would end the pin.
    await rect(board, 600, 600, 700, 700);
    await image(board);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    await details(board).getByRole("button", { name: "Pin the details" }).click();
    const pinnedAt = await box(details(board));
    await board.click(600, 650);
    await expect(details(board)).toBeVisible();
    expect(await box(details(board))).toEqual(pinnedAt);
    await expect(details(board).getByRole("textbox", { name: "Name" })).toBeVisible();
    await expect(board.quickBar()).toBeVisible();
    expect(await buttons(board.quickBar())).not.toContain("Details");
  });

  test("Change through a pinned bar: the rectangle turns red, the ellipse keeps its colour, and the next object is red", async ({ board }) => {
    await rect(board, 200, 300, 300, 400);
    await ellipse(board, 600, 300, 700, 400);
    await select(board, 200, 350);
    await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
    await select(board, 600, 350);
    await expect(board.quickBar()).toBeVisible();
    await board.lineColour("Red", pinnedBar(board));
    const [r, e] = await board.objects();
    expect(r).toMatchObject({ type: "shape", shape: "rect", color: RED });
    expect(e).toMatchObject({ type: "shape", shape: "ellipse", color: BLACK });
    // The pick is the style of new objects too.
    await rect(board, 200, 500, 300, 600);
    expect((await board.objects()).at(-1)).toMatchObject({ color: RED });
  });

  test("Unpin the bar: the bar and the popover pinned from it go away", async ({ board }) => {
    await image(board);
    await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
    await pinnedBar(board).getByRole("button", { name: "Details" }).click();
    await details(board).getByRole("button", { name: "Pin the details" }).click();
    await expect(details(board)).toBeVisible();
    await pinnedBar(board).getByRole("button", { name: "Pin the quick bar" }).click();
    await expect(pinnedBar(board)).toHaveCount(0);
    await expect(details(board)).toHaveCount(0);
  });

  test("Another tool: P ends the pinned popover and the pen is active", async ({ board }) => {
    await image(board);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    await details(board).getByRole("button", { name: "Pin the details" }).click();
    await board.press("p");
    await expect(details(board)).toHaveCount(0);
    expect(await board.tool()).toBe("Pen");
  });

  test("The object is deleted: the pinned popover is gone, and stays gone when the deletion is undone", async ({ board }) => {
    await image(board);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    await details(board).getByRole("button", { name: "Pin the details" }).click();
    await board.press("Delete");
    await expect(details(board)).toHaveCount(0);
    await board.press("Control+z");
    expect(await board.objects()).toHaveLength(1);
    await expect(details(board)).toHaveCount(0);
  });

  test("Details of an image whose details are pinned brings the popover to the front", { tag: "@regression" }, async ({ board }) => {
    await image(board);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    await details(board).getByRole("button", { name: "Pin the details" }).click();
    await expect(details(board)).not.toHaveClass(/flash/);
    await board.quickBar().getByRole("button", { name: "Details" }).click();
    await expect(details(board)).toHaveClass(/flash/);
    await expect(details(board)).toHaveCount(1);
  });

  test("a pinned bar hides while its objects are dragged", { tag: "@regression" }, async ({ board, page }) => {
    await rect(board, 400, 300, 560, 400);
    await select(board, 400, 350);
    await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
    await page.mouse.move(400, 350);
    await page.mouse.down();
    await page.mouse.move(400, 450, { steps: 5 });
    await board.frame();
    await expect(pinnedBar(board)).toHaveCount(0);
    await page.mouse.up();
    await board.frame();
    await expect(pinnedBar(board)).toBeVisible();
  });
});

test.describe("Shapes in the quick bar", () => {
  test("Two shapes: the kind shows no kind, the fill light blue, then colours, widths, Align and Delete", async ({ board, page }) => {
    await board.press("r");
    await (await board.style("Light blue")).click();
    await rect(board, 200, 300, 300, 400);
    await board.chooseShape("Diamond");
    await board.drag([[500, 300], [600, 400]]);
    await board.press("Control+a");
    const bar = board.quickBar();
    expect(await buttons(bar)).toEqual(["Shape", "Fill", "Line colour", "Width", "Align", "Delete", "More", "Pin the quick bar"]);
    expect(await board.tip(bar.getByRole("button", { name: "Shape" }))).toBe("Shape Mixed");
    expect(await board.tip(bar.getByRole("button", { name: "Fill" }))).toBe("Fill Light blue");
    await bar.getByRole("button", { name: "Shape" }).click();
    const kinds = page.getByRole("menu", { name: "Shape" }).getByRole("menuitemradio");
    await expect(kinds).toHaveCount(25);
    for (const checked of await kinds.evaluateAll((els) => els.map((el) => el.getAttribute("aria-checked")))) expect(checked).toBe("false");
    await board.press("Escape");
    await expect(kinds).toHaveCount(0);
    expect(await board.selection()).toHaveLength(2);
  });

  test("Fill from the quick bar: the rectangle and the next shape are light green", async ({ board }) => {
    await rect(board, 200, 300, 300, 400);
    await select(board, 200, 350);
    await board.quickBar().getByRole("button", { name: "Fill" }).click();
    await board.colours("Fill").getByRole("button", { name: "Light green" }).click();
    await expect(board.colours("Fill")).toHaveCount(0);
    expect((await board.objects())[0]).toMatchObject({ fill: "#d3f9d8" });
    await rect(board, 500, 300, 600, 400);
    expect((await board.objects())[1]).toMatchObject({ fill: "#d3f9d8" });
  });

  test("A shape and a stroke: no kind and no fill", async ({ board }) => {
    await rect(board, 200, 300, 300, 400);
    await board.press("p");
    await board.drag([[500, 300], [600, 350], [550, 400]]);
    await board.press("Control+a");
    expect(await buttons(board.quickBar())).toEqual(["Line colour", "Width", "Align", "Delete", "More", "Pin the quick bar"]);
  });

  test("Change through a pinned bar: a kind changes only its own shape", async ({ board, page }) => {
    await rect(board, 200, 300, 300, 400);
    await ellipse(board, 600, 300, 700, 400);
    await select(board, 200, 350);
    await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
    await select(board, 600, 350);
    await pinnedBar(board).getByRole("button", { name: "Shape" }).click();
    await page.getByRole("menuitemradio", { name: "Cylinder" }).click();
    const [r, e] = await board.objects();
    expect(r).toMatchObject({ shape: "cylinder" });
    expect(e).toMatchObject({ shape: "ellipse" });
  });
});

test.describe("The line colour in the quick bar", () => {
  test("Fill and line colour alike: a filled light blue square and a blue ring", async ({ board }) => {
    await board.press("r");
    await (await board.style("Blue")).click();
    await (await board.style("Light blue")).click();
    await rect(board, 200, 300, 300, 400);
    await select(board, 200, 350);
    const bar = board.quickBar();
    expect(await buttons(bar)).toEqual(["Shape", "Fill", "Line colour", "Corners", "Width", "Delete", "More", "Pin the quick bar"]);
    const look = (name: string, part: string) =>
      bar.getByRole("button", { name, exact: true }).locator(part).evaluate((el) => {
        const s = getComputedStyle(el);
        return { background: s.backgroundColor, border: s.borderTopColor, round: s.borderRadius };
      });
    const fill = await look("Fill", ".fill");
    const ring = await look("Line colour", ".ring");
    expect(fill.background).toBe("rgb(208, 235, 255)");
    expect(ring.border).toBe("rgb(25, 113, 194)");
    expect(ring.background).toBe("rgba(0, 0, 0, 0)");
    expect(ring.round).toBe("50%");
    expect(fill.round).not.toBe("50%");
  });

  test("Note colours in the bar: six side by side, no Line colour", async ({ board }) => {
    await board.press("n");
    await board.click(500, 300);
    await board.press("Escape");
    await board.press("Control+a");
    expect(await buttons(board.quickBar())).toEqual(["Yellow", "Orange", "Pink", "Purple", "Blue", "Green", "More colours", "Delete", "More", "Pin the quick bar"]);
  });

  test("The line colour menu: Mixed, three rows of six colours, none marked", async ({ board }) => {
    await (await board.style("Red")).click();
    await rect(board, 200, 300, 300, 400);
    await board.press("p");
    await (await board.style("Blue")).click();
    await board.drag([[500, 300], [600, 350], [550, 400]]);
    await board.press("v");
    await board.press("Control+a");
    const button = board.quickBar().getByRole("button", { name: "Line colour" });
    expect(await board.tip(button)).toBe("Line colour Mixed");
    await button.click();
    const items = board.colours("Line colour").getByRole("group").getByRole("button");
    expect(await items.evaluateAll((els) => els.map((el) => [el.getAttribute("aria-label"), el.getAttribute("aria-pressed")]))).toEqual(
      [
        ...["Black", "Red", "Blue", "Green", "Orange", "Grey"],
        ...["White", "Light grey", "Light red", "Light blue", "Light green", "Light orange"],
        ...["Note yellow", "Note orange", "Note pink", "Note purple", "Note blue", "Note green"],
      ].map((name) => [name, "false"]),
    );
    await board.press("Escape");
    await expect(items).toHaveCount(0);
    expect(await board.selection()).toHaveLength(2);
  });

  test("The menu at the bottom: it opens above the button, inside the window", async ({ board, page }) => {
    const height = page.viewportSize()!.height;
    await rect(board, 500, height - 90, 600, height - 30);
    await select(board, 500, height - 60);
    const button = board.quickBar().getByRole("button", { name: "Line colour" });
    await button.click();
    const menu = await box(board.colours("Line colour"));
    const at = await box(button);
    expect(menu.y + menu.height).toBeLessThanOrEqual(at.y);
    expect(menu.y).toBeGreaterThanOrEqual(0);
    await board.colours("Line colour").getByRole("button", { name: "Black", exact: true }).click();
  });
});

test.describe("Actions that reach further", () => {
  test.use({ keepTool: false });

  /** The names of the items in More, which is closed again. */
  async function more(board: Board): Promise<string[]> {
    await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
    const names = await board.page.getByRole("menu", { name: "More", exact: true }).getByRole("menuitem").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")!));
    await board.press("Escape");
    return names;
  }

  async function frame(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
    await board.press("f");
    await board.drag([[x1, y1], [x2, y2]]);
  }

  test("Delete a frame that holds something: the button says so in words, and an empty frame has the plain name", async ({ board }) => {
    await rect(board, 300, 300, 400, 380);
    await frame(board, 250, 250, 500, 450);
    const button = board.quickBar().getByRole("button", { name: "Delete frame and contents" });
    await expect(button).toHaveText("Delete frame and contents");
    expect(await more(board)).toContain("Delete frame and contents");
    await button.click();
    expect(await board.objects()).toEqual([]);
    await frame(board, 250, 250, 500, 450);
    expect(await buttons(board.quickBar())).toContain("Delete");
    expect((await more(board)).at(-1)).toBe("Delete");
  });

  test("Delete a frame and a note beside it", async ({ board }) => {
    await rect(board, 300, 300, 400, 380);
    await frame(board, 250, 250, 500, 450);
    await rect(board, 600, 300, 700, 380);
    await select(board, 600, 340);
    await board.page.keyboard.down("Shift");
    await board.click(250, 400);
    await board.page.keyboard.up("Shift");
    expect(await board.selection()).toHaveLength(2);
    expect(await buttons(board.quickBar())).toContain("Delete with frame contents");
    expect((await more(board)).at(-1)).toBe("Delete with frame contents");
  });

  test("Lock one of a group: Lock group for one member, Lock for the whole group, and Unlock group in a bar pinned to one", async ({ board, page }) => {
    await rect(board, 300, 300, 400, 380);
    await rect(board, 500, 300, 600, 380);
    await board.press("v");
    await board.press("Control+a");
    await board.press("Control+g");
    expect(await more(board)).toContain("Lock");
    await page.mouse.dblclick(300, 340);
    expect(await board.selection()).toHaveLength(1);
    expect(await more(board)).toContain("Lock group");
    await board.quickBar().getByRole("button", { name: "Pin the quick bar" }).click();
    await board.press("Control+Shift+l");
    expect((await board.objects()).every((o) => o.locked)).toBe(true);
    await pinnedBar(board).getByRole("button", { name: "Unlock group" }).click();
    expect((await board.objects()).some((o) => o.locked)).toBe(false);
  });
});
