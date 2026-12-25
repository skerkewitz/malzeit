// What is selected once writing ends, and Enter on everything that can be selected (selection spec, "What is
// selected after writing" and "Enter to write").
import { type Board, expect, test as base } from "./fixtures";
import { MindmapPage, TRIP } from "./mindmaps";
import { images, pastePicture } from "./pictures";
import { addDiagram, sourceEditor, sourceText } from "./sources";

const test = base.extend<{ map: MindmapPage }>({ map: async ({ board }, use) => use(new MindmapPage(board)) });

type Spot = [number, number];
const EMPTY: Spot = [880, 640];
/** On the edge of the rectangle that `other` draws. */
const OTHER: Spot = [700, 560];

async function draw(board: Board, key: string, from: Spot, to: Spot): Promise<string> {
  await board.press(key);
  await board.drag([from, to]);
  return (await board.ids()).at(-1)!;
}

async function other(board: Board): Promise<string> {
  return draw(board, "r", [700, 520], [800, 600]);
}

/** Puts a note or a text at (300, 300). */
async function written(board: Board, key: "n" | "t"): Promise<string> {
  await board.press(key);
  await board.click(300, 300);
  await board.page.keyboard.type("API");
  await board.press("Escape");
  return (await board.ids()).at(-1)!;
}

const field = (board: Board) => board.page.locator(".board textarea");

/** Each kind of object that is written in on the board: how it is made, and where a double-click opens it. */
const KINDS: [string, (board: Board) => Promise<string>, Spot][] = [
  ["note", (board) => written(board, "n"), [300, 300]],
  ["text", (board) => written(board, "t"), [310, 310]],
  ["shape", (board) => draw(board, "r", [250, 260], [400, 360]), [320, 310]],
  ["connector", (board) => draw(board, "a", [250, 300], [450, 300]), [350, 300]],
  ["frame", (board) => draw(board, "f", [250, 300], [450, 450]), [262, 290]],
];

for (const [kind, make, at] of KINDS) {
  test(`Escape, then Delete: a ${kind} is selected after Escape, opened by a double-click or Enter`, async ({ board, page }) => {
    const id = await make(board);
    await board.press("v");
    await page.mouse.dblclick(...at);
    await expect(field(board)).toBeFocused();
    await page.keyboard.type("a");
    await board.press("Escape");
    expect(await board.selection()).toEqual([id]);
    expect(await board.tool()).toBe("Select");
    await board.press("Enter");
    await expect(field(board)).toBeFocused();
    await board.press("Escape");
    expect(await board.selection()).toEqual([id]);
    await board.press("Delete");
    expect(await board.ids()).toEqual([]);
  });

  test(`A press on the empty board; A press on another object: after writing in a ${kind}`, async ({ board, page }) => {
    const id = await make(board);
    const rect = await other(board);
    await board.press("v");
    await page.mouse.dblclick(...at);
    await expect(field(board)).toBeFocused();
    await board.click(...EMPTY);
    await expect(field(board)).toHaveCount(0);
    expect(await board.selection()).toEqual([]);
    await page.mouse.dblclick(...at);
    await expect(field(board)).toBeFocused();
    await board.click(...OTHER);
    await expect(field(board)).toHaveCount(0);
    expect(await board.selection()).toEqual([rect]);
    expect(await board.ids()).toEqual([id, rect]);
  });
}

test("An emptied text: it is gone, and nothing is selected", async ({ board, page }) => {
  await written(board, "t");
  await board.press("v");
  await page.mouse.dblclick(310, 310);
  await board.press("Control+a");
  await board.press("Delete");
  await board.press("Escape");
  expect(await board.ids()).toEqual([]);
  expect(await board.selection()).toEqual([]);
});

test("a press on the object itself, beside its text, selects it", { tag: "@regression" }, async ({ board, page }) => {
  // On a larger note, which must not take the press.
  await board.press("n");
  await board.click(260, 260);
  await board.press("Escape");
  const id = await written(board, "n");
  await board.press("v");
  await page.mouse.dblclick(300, 300);
  await expect(board.noteField()).toBeFocused();
  await board.click(212, 212);
  expect(await board.selection()).toEqual([id]);
});

test("a copy from a dot: nothing is selected after a press on the empty board", { tag: "@regression" }, async ({ board, page }) => {
  await draw(board, "r", [200, 300], [300, 380]);
  await board.press("v");
  await board.click(200, 340);
  await board.click(318, 340);
  await page.keyboard.type("Two");
  await board.click(...EMPTY);
  expect(await board.selection()).toEqual([]);
  expect((await board.objects()).map((o) => o.text)).toContain("Two");
});

test("an object in a group is selected alone after Escape", { tag: "@regression" }, async ({ board, page }) => {
  const [a] = [await draw(board, "r", [250, 260], [400, 360]), await other(board)];
  await board.press("v");
  await board.press("Control+a");
  await board.press("Control+g");
  await page.mouse.dblclick(250, 310);
  await board.press("Enter");
  await expect(field(board)).toBeFocused();
  await board.press("Escape");
  expect(await board.selection()).toEqual([a]);
});

test.describe("with the tool selection lock off", () => {
  test.use({ keepTool: false });

  for (const [key, name] of [["n", "note"], ["t", "text"]] as const) {
    test(`A new note, then another object: a new ${name} and the press that ends it`, async ({ board, page }) => {
      const rect = await other(board);
      for (const [spot, selected] of [[EMPTY, []], [OTHER, [rect]]] as const) {
        await board.press(key);
        await board.click(300, 300);
        await page.keyboard.type("a");
        await board.click(...spot);
        expect(await board.tool()).toBe("Select");
        expect(await board.selection()).toEqual(selected);
        await board.press("Control+z");
      }
    });
  }
});

test("Escape after a mind map or cropping: it is selected, and Delete deletes it", async ({ board, map, page }) => {
  await map.open(TRIP, 420, 350);
  await board.press("Escape");
  await expect(map.editor()).toHaveCount(0);
  expect(await board.selection()).toEqual(await board.ids());
  await board.press("Enter");
  await expect(map.editor()).toBeFocused();
  await board.press("Escape");
  await expect(map.editor()).toHaveCount(0);
  await board.press("Delete");
  expect(await board.ids()).toEqual([]);

  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  const [{ id }] = await images(board);
  await page.mouse.dblclick(400, 350);
  await expect(board.quickBar().getByRole("button", { name: "Reset" })).toBeVisible();
  await board.press("Escape");
  expect(await board.selection()).toEqual([id]);
  await board.press("Delete");
  expect(await board.ids()).toEqual([]);
});

test("a press on another object ends a mind map and cropping, and selects it", { tag: "@regression" }, async ({ board, map }) => {
  await map.open(TRIP, 420, 300);
  await board.press("Escape");
  const rect = await draw(board, "r", [740, 560], [840, 640]);
  const [id] = await board.ids();
  await board.press("v");
  await board.click(map.placed.x + map.placed.w / 2, map.placed.y + map.placed.h / 2);
  expect(await board.selection()).toEqual([id]);
  await board.press("Enter");
  await expect(map.editor()).toBeFocused();
  await board.click(740, 600);
  await expect(map.editor()).toHaveCount(0);
  expect(await board.selection()).toEqual([rect]);
  await board.press("Control+a");
  await board.press("Delete");

  const box = await other(board);
  await pastePicture(board, "screenshot", 800, 600, 400, 300);
  await images(board);
  await board.press("Enter");
  await expect(board.quickBar().getByRole("button", { name: "Reset" })).toBeVisible();
  await board.click(...OTHER);
  expect(await board.selection()).toEqual([box]);
});

// --- Enter ---------------------------------------------------------------------------------------

test("Enter on a diagram: its source editor opens, and Enter does not reach the source", async ({ board, page }) => {
  const id = await addDiagram(board, 400, 400);
  expect(await board.selection()).toEqual([id]);
  const before = (await board.objects())[0].source;
  await page.keyboard.down("Enter");
  await expect(sourceText(page)).toBeFocused();
  // Held down, the key repeats.
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(sourceText(page)).toHaveValue(before as string);
  await board.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  expect((await board.objects())[0].source).toBe(before);
});

test("Enter on a mind map: its editor opens with the root selected and no new node", async ({ board, map, page }) => {
  await map.insert(TRIP);
  await page.keyboard.down("Enter");
  await expect(map.editor()).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await map.selected("Trip");
  await expect(map.sourceEditor()).toHaveCount(0);
  await map.expectSource(TRIP);
  await board.press("Escape");
  await expect(map.editor()).toHaveCount(0);
});

test("Enter on an image; Hold Enter on an image: cropping opens and goes on while the key is held, and Enter again ends it", async ({ board, page }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  const reset = board.quickBar().getByRole("button", { name: "Reset" });
  await page.keyboard.down("Enter");
  await expect(reset).toBeVisible();
  await page.keyboard.down("Enter");
  await board.frame();
  await expect(reset).toBeVisible();
  await page.keyboard.up("Enter");
  await board.press("Enter");
  await expect(reset).toHaveCount(0);
});

test("Hold Enter: a note and a frame's name open once and take no line, and a new press types one", async ({ board, page }) => {
  await written(board, "n");
  await board.press("v");
  await board.click(300, 300);
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(board.noteField()).toHaveValue("API");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(board.noteField()).toHaveValue("API\n\n");
  await board.press("Escape");

  await draw(board, "f", [500, 300], [700, 450]);
  // A new frame lies below what is there.
  const frame = (await board.objects()).find((o) => o.type === "frame")!.id;
  await board.press("v");
  await board.click(500, 400);
  expect(await board.selection()).toEqual([frame]);
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(field(board)).toBeFocused();
  // Ending the name and holding the key does not open it again.
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await board.frame();
  await expect(field(board)).toHaveCount(0);
});

test("Enter on a locked object: nothing opens", async ({ board }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  await addDiagram(board, 750, 600);
  const [image, diagram] = await board.ids();
  await board.press("v");
  await board.press("Control+a");
  await board.press("Control+Shift+l");
  await board.click(...EMPTY);
  for (const [id, at] of [[image, [250, 450]], [diagram, null]] as const) {
    const o = (await board.objects()).find((x) => x.id === id) as unknown as { x: number; y: number; w: number; h: number };
    await board.click(at?.[0] ?? o.x + o.w / 2, at?.[1] ?? o.y + o.h / 2);
    expect(await board.selection()).toEqual([id]);
    await board.press("Enter");
    await expect(sourceEditor(board.page)).toHaveCount(0);
    await expect(board.quickBar().getByRole("button", { name: "Reset" })).toHaveCount(0);
  }
});

test("The key of a mind map; The key of Crop: where they are shown", async ({ board, map, page }) => {
  const more = async () => {
    await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
    const menu = page.getByRole("menu", { name: "More", exact: true });
    const lines = (await menu.getByRole("menuitem").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    await board.press("Escape");
    return lines.filter((line) => line.startsWith("Edit"));
  };
  await addDiagram(board, 400, 400);
  expect(await more()).toEqual(["Edit source Enter"]);
  await board.press("Delete");
  await map.insert(TRIP);
  expect(await more()).toEqual(["Edit mind map Enter", "Edit source"]);
  await board.press("Delete");
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  await images(board);
  expect(await board.tip(board.quickBar().getByRole("button", { name: "Crop" }))).toContain("Crop [Enter]");
});

test("Enter on a focused button presses it and opens nothing", { tag: "@regression" }, async ({ board, page }) => {
  await addDiagram(board, 400, 400);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).focus();
  await board.press("Enter");
  await expect(page.getByRole("menu", { name: "More", exact: true })).toBeVisible();
  await expect(sourceEditor(page)).toHaveCount(0);
});

test("Enter that ends typing in the inspector does not open the object, also when held", { tag: "@regression" }, async ({ board, page }) => {
  await pastePicture(board, "screenshot", 800, 600, 400, 350);
  const [{ id }] = await images(board);
  const name = board.inspector().getByRole("textbox", { name: "Name", exact: true });
  await name.fill("Login");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await board.frame();
  await expect(name).not.toBeFocused();
  await expect(board.quickBar().getByRole("button", { name: "Crop" })).toBeVisible();
  expect(await board.objects()).toMatchObject([{ id, name: "Login" }]);
  await board.press("Enter");
  await expect(board.quickBar().getByRole("button", { name: "Reset" })).toBeVisible();
});
