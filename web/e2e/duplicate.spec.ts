// clipboard, "Duplicate": Ctrl+D adds copies of the selection to the right of it.
import { Board, expect, test } from "./fixtures";
import { save } from "./files";
import { images, pastePicture } from "./pictures";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

/** The positions and sizes of the objects, in drawing order. */
async function places(board: Board): Promise<number[][]> {
  return (await board.objects()).map((o) => [o.x as number, o.y as number, o.w as number, o.h as number]);
}

test("Duplicate a rectangle: the copy is 40 units to the right and alone selected", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("Control+a");
  await board.press("Control+d");
  expect(await places(board)).toEqual([
    [200, 200, 100, 100],
    [340, 200, 100, 100],
  ]);
  const [original, copy] = await board.objects();
  expect(copy.id).not.toBe(original.id);
  expect(await board.selection()).toEqual([copy.id]);
  expect(await board.tool()).toBe("Select");
});

test("Duplicate twice makes a row: three rectangles 40 units apart, the last selected", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("Control+a");
  await board.press("Control+d");
  await board.press("Control+d");
  expect((await places(board)).map(([x]) => x)).toEqual([200, 340, 480]);
  const objects = await board.objects();
  expect(await board.selection()).toEqual([objects[2].id]);
});

test("Duplicate a connected pair: the copied arrow is stuck to the copied rectangle", async ({ board }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("a");
  await board.drag([[250, 250], [500, 250]]);
  await board.press("Control+a");
  await board.press("Control+d");
  const [, , copyRect, copyArrow] = await board.objects();
  expect(copyRect).toMatchObject({ type: "shape", x: 540, y: 200 });
  expect(copyArrow).toMatchObject({ type: "connector", start: { id: copyRect.id } });
});

test("Undo a duplicate: one Ctrl+Z takes both copies away", async ({ board }) => {
  await note(board, 200, 300, "one");
  await note(board, 500, 300, "two");
  const before = await board.objects();
  await board.press("Control+a");
  await board.press("Control+d");
  expect(await board.objects()).toHaveLength(4);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
});

test("Duplicate leaves the clipboard: Ctrl+V afterwards pastes what was copied before", async ({ board, page }) => {
  await note(board, 200, 300, "copied");
  await board.press("Control+a");
  await board.press("Control+c");
  await board.press("Escape");
  await rect(board, 600, 200, 700, 300);
  await board.press("v");
  await board.click(600, 250);
  await board.press("Control+d");
  await page.mouse.move(400, 600);
  await board.press("Control+v");
  const objects = await board.objects();
  expect(objects.map((o) => o.type)).toEqual(["note", "shape", "shape", "note"]);
  expect(objects[3]).toMatchObject({ text: "copied" });
});

test("Duplicate an image: the copy shows the same picture, stored once in the file", async ({ board }) => {
  await pastePicture(board, "screenshot", 400, 300, 300, 400);
  await images(board);
  await board.press("Control+d");
  const [original, copy] = await images(board, 2);
  expect(copy.picture).toBe(original.picture);
  expect(copy.x).toBe(original.x + original.w + 40);
  const { data } = await save(board);
  expect(Object.keys(data.images ?? {})).toEqual([original.picture]);
});

test("Ctrl+D with nothing selected: the board does not change and the browser gets no key", async ({ board, page }) => {
  await rect(board, 200, 200, 300, 300);
  await board.press("Escape");
  await page.evaluate(() => {
    window.addEventListener("keydown", (e) => ((window as unknown as { taken: boolean }).taken = e.defaultPrevented));
  });
  await board.press("Control+d");
  expect(await board.objects()).toHaveLength(1);
  expect(await page.evaluate(() => (window as unknown as { taken: boolean }).taken)).toBe(true);
});

test("Ctrl+D while writing: no object is added and the note stays open", async ({ board }) => {
  await board.press("n");
  await board.click(300, 300);
  await board.page.keyboard.type("ab");
  await board.press("Control+d");
  await expect(board.noteField()).toBeVisible();
  await board.page.keyboard.type("c");
  await board.press("Escape");
  const objects = await board.objects();
  expect(objects).toHaveLength(1);
  expect(objects[0]).toMatchObject({ type: "note", text: "abc" });
});
