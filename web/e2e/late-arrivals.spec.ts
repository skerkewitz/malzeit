// What is pasted or inserted and is ready only later: it is added without touching what the user does
// by then (clipboard spec, "What is ready late"; mermaid-diagrams and undo-history specs).
import { type Board, type BoardObject, expect, kindOf, test } from "./fixtures";
import { openFile, save } from "./files";
import { holdPictures, holdScripts, pasteText, waitForDragEnd } from "./late";
import { dropPictures, images, pastePicture } from "./pictures";

const editor = (board: Board) => board.page.getByRole("dialog", { name: "Mermaid source" });
const kinds = async (board: Board) => (await board.objects()).map(kindOf).sort();
const ofType = async (board: Board, type: string) => (await board.objects()).filter((o) => o.type === type) as (BoardObject & { x: number; y: number; w: number; h: number })[];

/** The middle of the text on the board, in whole units. */
async function middleOfText(board: Board): Promise<[number, number]> {
  const [{ id, x, y }] = await ofType(board, "text");
  const { w, h } = (await board.textSize(id))!;
  return [Math.round(x + w / 2), Math.round(y + h / 2)];
}

/** Waits until the board has `count` objects of `type`. */
const arrived = (board: Board, type: string, count = 1) => expect.poll(async () => (await ofType(board, type)).length).toBe(count);

async function rectangle(board: Board, x: number, y: number): Promise<BoardObject & { x: number; y: number }> {
  await board.press("r");
  await board.drag([[x, y], [x + 100, y + 80]]);
  return (await ofType(board, "shape")).at(-1)!;
}

test("Write a note while pasted text is on its way: the field stays open and the note keeps its text", async ({ board, page }) => {
  const come = await holdScripts(page);
  await pasteText(board, "two words", 300, 300);
  await board.press("n");
  await board.click(600, 500);
  await page.keyboard.type("abcd");
  come();
  await arrived(board, "text");
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type("efgh");
  await board.press("Escape");
  expect((await ofType(board, "note"))[0]).toMatchObject({ text: "abcdefgh" });
  expect((await ofType(board, "text"))[0]).toMatchObject({ text: "two words" });
  expect(await middleOfText(board)).toEqual([300, 300]);
  expect(await board.tool()).toBe("Note");

  // The note is the later step, and undoing it leaves the pasted text.
  await board.press("Control+z");
  expect(await kinds(board)).toEqual(["text"]);
  await board.press("Control+z");
  expect(await kinds(board)).toEqual([]);
});

test("Drag while pasted text is on its way: the rectangle goes where it is dragged, and the text is added when the drag ends", async ({ board, page }) => {
  const { id, x, y } = await rectangle(board, 300, 300);
  await board.press("v");
  const come = await holdScripts(page);
  await pasteText(board, "two words", 600, 600);
  await page.mouse.move(300, 340);
  await page.mouse.down();
  await page.mouse.move(350, 370, { steps: 3 });
  come();
  await waitForDragEnd(board);
  expect(await kinds(board)).toEqual(["rect"]);
  await page.mouse.move(400, 400, { steps: 3 });
  await page.mouse.up();
  await arrived(board, "text");
  expect((await ofType(board, "shape"))[0]).toMatchObject({ x: x + 100, y: y + 60 });
  expect(await middleOfText(board)).toEqual([600, 600]);
  expect(await board.selection()).toEqual([id]);

  // Two steps: the text, then the move.
  await board.press("Control+z");
  expect(await kinds(board)).toEqual(["rect"]);
  expect((await ofType(board, "shape"))[0]).toMatchObject({ x: x + 100 });
  await board.press("Control+z");
  expect((await ofType(board, "shape"))[0]).toMatchObject({ x });
});

test("Draw a polygon while pasted text is on its way: its corners stay", async ({ board, page }) => {
  await board.chooseShape("Polygon");
  const come = await holdScripts(page);
  await pasteText(board, "two words", 200, 600);
  await board.click(400, 300);
  await board.click(600, 300);
  come();
  await arrived(board, "text");
  await board.click(600, 500);
  await board.press("Enter");
  expect((await ofType(board, "shape"))[0]).toMatchObject({ shape: "polygon", w: 200, h: 200 });
});

test("Start a stroke after pasting a picture: both are on the board", async ({ board, page }) => {
  await board.press("p");
  const come = await holdPictures(page);
  await pastePicture(board, "screenshot", 200, 100, 700, 200);
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(300, 420, { steps: 3 });
  await come();
  await waitForDragEnd(board);
  await page.mouse.move(400, 400, { steps: 3 });
  await page.mouse.up();
  const [image] = await images(board);
  expect(image).toMatchObject({ x: 650, y: 175, w: 100, h: 50 });
  expect(await kinds(board)).toEqual(["image", "stroke"]);
  expect(await board.tool()).toBe("Pen");
  expect(await board.selection()).toEqual([]);
  await board.press("Control+z");
  expect(await kinds(board)).toEqual(["stroke"]);
});

test("a picture is added too when the drag is given up", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("p");
  const come = await holdPictures(page);
  await pastePicture(board, "screenshot", 200, 100, 700, 200);
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(300, 420, { steps: 3 });
  await come();
  await waitForDragEnd(board);
  await page.evaluate(() => [...document.querySelectorAll("canvas")].at(-1)!.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, pointerType: "mouse", bubbles: true })));
  await arrived(board, "image");
  await page.mouse.up();
});

test("Pick a tool while a picture is on its way: the tool stays and the picture is not selected", async ({ board, page }) => {
  const come = await holdPictures(page);
  await dropPictures(board, [{ name: "a.png", type: "image/png", kind: "screenshot", width: 200, height: 100 }], 500, 300);
  await board.press("r");
  await come();
  await images(board);
  expect(await board.tool()).toBe("Shape");
  expect(await board.selection()).toEqual([]);
});

test("another selection made while pasted text is on its way stays", { tag: "@regression" }, async ({ board, page }) => {
  const { id } = await rectangle(board, 300, 300);
  await board.press("v");
  await board.click(800, 700);
  const come = await holdScripts(page);
  await pasteText(board, "two words", 600, 600);
  await board.click(300, 340);
  expect(await board.selection()).toEqual([id]);
  come();
  await arrived(board, "text");
  expect(await board.selection()).toEqual([id]);
});

test("Two pastes on their way: each is selected as it comes, the last one stays selected", async ({ board, page }) => {
  await board.press("p");
  const come = await holdScripts(page);
  await pasteText(board, "first text", 300, 300);
  await pasteText(board, "second text", 300, 500);
  come();
  await arrived(board, "text", 2);
  const second = (await ofType(board, "text")).find((o) => o.text === "second text")!;
  await expect.poll(() => board.selection()).toEqual([second.id]);
  expect(await board.tool()).toBe("Select");
});

test("a connector that waits for what comes at its end goes on waiting when pasted text arrives", { tag: "@regression" }, async ({ board, page }) => {
  await rectangle(board, 200, 300);
  await board.press("v");
  await board.click(200, 320);
  const come = await holdScripts(page);
  await pasteText(board, "two words", 700, 600);
  await board.drag([[318, 340], [500, 340]]);
  const menu = page.getByRole("menu", { name: "Add at the end" });
  await expect(menu).toBeVisible();
  come();
  await arrived(board, "text");
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitem", { name: "Note" }).click();
  await expect(board.noteField()).toBeFocused();
  expect(await kinds(board)).toEqual(["arrow", "note", "rect", "text"]);
});

test("cropping goes on when pasted text arrives", { tag: "@regression" }, async ({ board, page }) => {
  await pastePicture(board, "screenshot", 400, 300, 400, 300);
  const [image] = await images(board);
  const come = await holdScripts(page);
  await pasteText(board, "two words", 700, 600);
  await page.mouse.dblclick(400, 300);
  const hint = page.getByText("finish cropping");
  await expect(hint).toBeVisible();
  come();
  await arrived(board, "text");
  await expect(hint).toBeVisible();
  expect(await board.selection()).toEqual([image.id]);
});

test("the mind map editor stays open when a picture arrives", { tag: "@regression" }, async ({ board, page }) => {
  await board.button("Mermaid diagram").click();
  await board.toolRow("Diagram types").getByRole("button", { name: "Mind map", exact: true }).click();
  const map = page.getByRole("application", { name: "Mind map editor" });
  await expect(map).toBeFocused();
  const come = await holdPictures(page);
  await dropPictures(board, [{ name: "a.png", type: "image/png", kind: "screenshot", width: 200, height: 100 }], 200, 600);
  await come();
  await images(board);
  await expect(map).toBeFocused();
});

test("Write while a new diagram is on its way: the note keeps the letters and no editor opens", async ({ board, page }) => {
  const come = await holdScripts(page);
  await page.mouse.move(300, 300);
  await board.press("m");
  await board.press("n");
  await board.click(600, 500);
  await page.keyboard.type("abcd");
  come();
  await arrived(board, "mermaid");
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type("efgh");
  await board.press("Escape");
  expect((await ofType(board, "note"))[0]).toMatchObject({ text: "abcdefgh" });
  const [diagram] = await ofType(board, "mermaid");
  expect(diagram.source).toBe("flowchart LR\n  A[Start] --> B[End]");
  expect(diagram.x + diagram.w / 2).toBeCloseTo(300, 0);
  await expect(editor(board)).toHaveCount(0);
});

test("Draw while a new diagram is on its way: it is added when the stroke ends, without its editor", async ({ board, page }) => {
  await board.press("p");
  const come = await holdScripts(page);
  await page.mouse.move(600, 300);
  await board.press("m");
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(300, 420, { steps: 3 });
  come();
  await waitForDragEnd(board);
  await page.mouse.move(400, 400, { steps: 3 });
  await page.mouse.up();
  await arrived(board, "mermaid");
  await board.frame();
  expect(await kinds(board)).toEqual(["mermaid", "stroke"]);
  expect(await board.tool()).toBe("Pen");
  await expect(editor(board)).toHaveCount(0);
});

test("a flowchart made from shapes is added when a drag ends, and the view stays", { tag: "@regression" }, async ({ board, page }) => {
  await rectangle(board, 300, 300);
  await board.press("v");
  await board.click(300, 340);
  const come = await holdScripts(page);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Convert to Mermaid" }).click();
  await board.press("p");
  await page.mouse.move(200, 600);
  await page.mouse.down();
  await page.mouse.move(300, 620, { steps: 3 });
  come();
  await waitForDragEnd(board);
  await page.mouse.up();
  await arrived(board, "mermaid");
  expect(await board.tool()).toBe("Pen");
  expect(await board.selection()).toEqual([]);
});

test("Open a file while a picture is on its way: the picture does not land there, and a message says so", async ({ board, page }) => {
  await rectangle(board, 300, 300);
  const file = JSON.stringify((await save(board)).data);
  const come = await holdPictures(page);
  await pastePicture(board, "screenshot", 200, 100, 700, 200);
  await openFile(board, "other.malzeit", file);
  await come();
  await expect(page.getByText("another board was opened")).toBeVisible();
  expect(await kinds(board)).toEqual(["rect"]);
});
