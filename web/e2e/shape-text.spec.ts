// shape-text, "Write in an outlined rectangle" in selection, "A shape grows with its text" in
// connectors, "A shape's text takes the colour" in drawing-style and "Undo the text in a shape"
// in undo-history.
import { Board, expect, test } from "./fixtures";

const FORTY_WORDS =
  "the quick brown fox jumps over the lazy dog while the cat sleeps on the warm mat and the bird sings a song about the long winter that is now over at last so we can all go out and play";

/** Draws a rectangle from (x1, y1) to (x2, y2) with the shape tool and returns its id. */
async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<string> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
  const ids = await board.ids();
  return ids[ids.length - 1];
}

/** Writes `text` into the shape at (x, y) through a double-click with the Select tool. */
async function write(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("v");
  await board.page.mouse.dblclick(x, y);
  await expect(field(board)).toBeFocused();
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

function field(board: Board) {
  return board.page.getByRole("textbox", { name: "Shape text" });
}

/** The box around the dark pixels (text and outlines in black) inside a region, or null. */
async function dark(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<{ top: number; bottom: number; left: number; right: number } | null> {
  return board.page.evaluate(
    ([x1, y1, x2, y2]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const left = Math.round(x1 * dpr);
      const top = Math.round(y1 * dpr);
      const w = Math.round((x2 - x1) * dpr);
      const h = Math.round((y2 - y1) * dpr);
      const d = c.getContext("2d")!.getImageData(left, top, w, h).data;
      let box: { top: number; bottom: number; left: number; right: number } | null = null;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 200 || d[i] > 100 || d[i + 1] > 100 || d[i + 2] > 100) continue;
        const x = (left + ((i / 4) % w)) / dpr;
        const y = (top + Math.floor(i / 4 / w)) / dpr;
        if (!box) box = { top: y, bottom: y, left: x, right: x };
        else box = { top: Math.min(box.top, y), bottom: Math.max(box.bottom, y), left: Math.min(box.left, x), right: Math.max(box.right, x) };
      }
      return box;
    },
    [x1, y1, x2, y2],
  );
}

test.describe("Write in a shape", () => {
  test("Label a rectangle: a double-click, API and Escape; Select stays", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "API");
    expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "rect", text: "API" });
    expect(await board.tool()).toBe("Select");
    await expect(field(board)).toHaveCount(0);
    expect(await board.darkPixels(400, 350, 30)).toBeGreaterThan(30);
  });

  test("Write in an outlined rectangle: a double-click in its middle opens it", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await board.press("v");
    await board.page.mouse.dblclick(400, 350);
    await expect(field(board)).toBeFocused();
  });

  test("Enter on a selected shape: Enter on a selected diamond opens it", async ({ board, page }) => {
    await board.press("r");
    await board.toolRow("Shapes").getByRole("button", { name: "Diamond", exact: true }).click();
    await board.drag([[300, 300], [500, 400]]);
    await board.press("v");
    await board.click(300, 350);
    await board.press("Enter");
    await expect(field(board)).toBeFocused();
    await page.keyboard.type("ok?");
    await board.press("Escape");
    expect((await board.objects())[0]).toMatchObject({ shape: "diamond", text: "ok?" });
  });

  test("Undo the text in a shape: the rectangle is empty again and still there", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "API");
    await board.press("Control+z");
    const objects = await board.objects();
    expect(objects).toHaveLength(1);
    expect(objects[0].text).toBeUndefined();
    await board.press("Control+y");
    expect((await board.objects())[0].text).toBe("API");
  });

  test("undo still works on a shape that was opened and closed without a change @regression", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "API");
    await write(board, 400, 350, "");
    await board.press("Control+z");
    expect((await board.objects())[0].text).toBeUndefined();
  });

  test("Letters and Delete; Two lines in a shape: they edit the text, not the board", async ({ board, page }) => {
    await rect(board, 300, 300, 500, 400);
    await board.press("v");
    await page.mouse.dblclick(400, 350);
    await page.keyboard.type("API");
    await board.press("Enter");
    await page.keyboard.type("r");
    await board.press("Delete");
    await expect(field(board)).toBeFocused();
    await expect(field(board)).toHaveValue("API\nr");
    expect(await board.tool()).toBe("Select");
    // Ctrl+Z undoes typing in the field, not the drawing of the rectangle.
    await board.press("Control+z");
    await expect(field(board)).toBeFocused();
    expect(await board.objects()).toHaveLength(1);
    await board.press("Escape");
    expect(await board.objects()).toHaveLength(1);
  });

  test("Only spaces: the rectangle has no text", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "   ");
    const [shape] = await board.objects();
    expect(shape.text).toBeUndefined();
  });
});

test.describe("Text sits in the middle of the shape", () => {
  test("Centred: API in the middle of a 200 by 100 rectangle, in its colour", async ({ board }) => {
    await board.press("r");
    await (await board.style("Blue")).click();
    await board.drag([[300, 300], [500, 400]]);
    await write(board, 400, 350, "API");
    expect(await board.colorAt(400, 350, 10)).toBe("#1971c2");
    await board.press("v");
    await board.click(300, 350);
    await (await board.style("Black")).click();
    await board.press("Escape");
    const box = (await dark(board, 304, 304, 496, 396))!;
    expect(Math.abs((box.left + box.right) / 2 - 400)).toBeLessThan(4);
    expect(Math.abs((box.top + box.bottom) / 2 - 350)).toBeLessThan(5);
  });

  test("A shape's text takes the colour: outline and text turn blue", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "API");
    await board.click(300, 350);
    await (await board.style("Blue")).click();
    await board.press("Escape");
    expect(await board.colorAt(300, 350, 1)).toBe("#1971c2");
    expect(await board.colorAt(400, 350, 10)).toBe("#1971c2");
    expect(await dark(board, 340, 320, 460, 380)).toBeNull();
  });

  test("Inside a diamond: ten words wrap and stay inside the outline", async ({ board }) => {
    await board.press("r");
    await board.toolRow("Shapes").getByRole("button", { name: "Diamond", exact: true }).click();
    await board.drag([[200, 200], [600, 400]]);
    await write(board, 400, 300, "one two three four five six seven eight nine ten");
    // The text area of the diamond is its middle half, from (300, 250) to (500, 350): the text
    // fills it, and between it and the outline, above, below and to the sides, nothing is dark.
    const box = (await dark(board, 300, 250, 500, 350))!;
    expect(box.bottom - box.top).toBeGreaterThan(40);
    expect(await dark(board, 360, 235, 440, 248)).toBeNull();
    expect(await dark(board, 360, 352, 440, 365)).toBeNull();
    expect(await dark(board, 240, 290, 298, 310)).toBeNull();
    expect(await dark(board, 502, 290, 560, 310)).toBeNull();
  });

  test("Large text: API is drawn larger", async ({ board }) => {
    await rect(board, 200, 200, 600, 400);
    await write(board, 400, 300, "API");
    const medium = (await dark(board, 210, 210, 590, 390))!;
    await board.click(200, 300);
    await (await board.style("Text size 36")).click();
    expect((await board.objects())[0]).toMatchObject({ textSize: 36 });
    await board.press("Escape");
    const large = (await dark(board, 210, 210, 590, 390))!;
    expect((large.bottom - large.top) / (medium.bottom - medium.top)).toBeCloseTo(1.5, 0);
  });
});

test.describe("How the text fits", () => {
  test("Shrink: forty words stay inside a small rectangle", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, FORTY_WORDS);
    expect((await board.objects())[0]).toMatchObject({ h: 100 });
    expect(await dark(board, 304, 304, 496, 396)).not.toBeNull();
    expect(await dark(board, 300, 220, 500, 297)).toBeNull();
    expect(await dark(board, 300, 403, 500, 480)).toBeNull();
  });

  test("Grow: the rectangle grows downwards until forty words fit", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "API");
    await board.click(300, 350);
    await (await board.style("Grow")).click();
    await board.page.mouse.dblclick(400, 350);
    await board.page.keyboard.press("End");
    await board.page.keyboard.type(" " + FORTY_WORDS);
    await board.press("Escape");
    const [shape] = await board.objects();
    expect(shape).toMatchObject({ y: 300, fit: "grow" });
    expect(shape.h as number).toBeGreaterThan(250);
    expect(shape.textSize).toBeUndefined();
    const bottom = 300 + (shape.h as number);
    expect(await dark(board, 300, 220, 500, 297)).toBeNull();
    expect(await dark(board, 300, bottom + 3, 500, bottom + 60)).toBeNull();
    // Undo takes the text and the height back in one step.
    await board.press("Control+z");
    expect((await board.objects())[0]).toMatchObject({ h: 100, text: "API" });
  });

  test("Change the text fit; Overflow: the text keeps its size and runs out above and below", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, FORTY_WORDS);
    await board.click(300, 350);
    await (await board.style("Overflow")).click();
    await board.press("Escape");
    expect((await board.objects())[0]).toMatchObject({ h: 100, fit: "overflow" });
    expect(await dark(board, 310, 150, 490, 297)).not.toBeNull();
    expect(await dark(board, 310, 403, 490, 550)).not.toBeNull();
  });
});

test.describe("Shape text and resizing", () => {
  test("Wider rectangle: the text takes fewer lines", async ({ board }) => {
    await rect(board, 200, 300, 350, 400);
    await write(board, 275, 350, "alpha beta gamma");
    const before = (await dark(board, 204, 304, 346, 396))!;
    await board.click(200, 350);
    await board.drag([[354, 404], [504, 404]]);
    await board.press("Escape");
    expect((await board.objects())[0]).toMatchObject({ w: 300 });
    const after = (await dark(board, 204, 304, 496, 396))!;
    expect(after.bottom - after.top).toBeLessThan(before.bottom - before.top);
  });

  test("Grow keeps the text inside: a resize up past four lines stops at their height", async ({ board }) => {
    await rect(board, 300, 300, 500, 400);
    await write(board, 400, 350, "one");
    await board.click(300, 350);
    await (await board.style("Grow")).click();
    await board.page.mouse.dblclick(400, 350);
    await board.page.keyboard.press("End");
    await board.page.keyboard.type("\ntwo\nthree\nfour");
    await board.press("Escape");
    const grown = (await board.objects())[0].h as number;
    expect(grown).toBeGreaterThan(100);
    await board.click(300, 350);
    await board.drag([[504, 300 + grown + 4], [504, 320]]);
    const [shape] = await board.objects();
    expect(shape.h).toBe(grown);
    expect(shape.textSize).toBeUndefined();
  });

  test("A shape grows with its text: an arrow at its bottom follows", async ({ board }) => {
    await rect(board, 300, 300, 500, 350);
    await write(board, 400, 325, "one");
    await board.click(300, 325);
    await (await board.style("Grow")).click();
    await board.press("a");
    await board.drag([[400, 600], [400, 350]]);
    const [shape, arrow] = await board.objects();
    expect(arrow).toMatchObject({ end: { id: shape.id }, y2: 350 });
    await board.press("v");
    await board.page.mouse.dblclick(400, 325);
    await board.page.keyboard.press("End");
    await board.page.keyboard.type("\ntwo\nthree");
    await board.press("Escape");
    const [grown, moved] = await board.objects();
    expect(grown.h as number).toBeGreaterThan(50);
    expect(moved.y2).toBeCloseTo(300 + (grown.h as number));
  });
});
