// The width of a text: text-tool, move-and-resize, selection, inspector, copy-style, board-files, board-export.
import { readFile } from "node:fs/promises";
import { expect, test, type Board, type BoardObject } from "./fixtures";
import { describe, openFile, save } from "./files";

const LONG = "The quick brown fox jumps over the lazy dog and runs away";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

async function write(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("t");
  await board.click(x, y);
  await board.textField().fill(text);
  await board.press("Escape");
  await board.press("v");
}

const texts = async (board: Board) => (await board.objects()).filter((o) => o.type === "text");
const widthOf = async (board: Board, i = 0) => (await texts(board))[i].w as number | undefined;

/** The box of the only selected object: its frame is 4 pixels off it and half a handle, 4 pixels, wider. Above that is
 * the rotate handle, whose top is 21.5 pixels higher than that of the handles at the corners. */
async function frameBox(board: Board): Promise<Box> {
  const f = (await board.selectionBox())!;
  const y1 = f.y1 + 21.5;
  return { x: f.x1 + 8, y: y1 + 8, w: f.x2 - f.x1 - 16, h: f.y2 - y1 - 16 };
}

/** The middles of the left and right side of the selected text's frame. */
async function sides(board: Board): Promise<{ left: [number, number]; right: [number, number]; box: Box }> {
  const box = await frameBox(board);
  const y = box.y + box.h / 2;
  return { left: [box.x - 4, y], right: [box.x + box.w + 4, y], box };
}

const field = (board: Board) => board.setting("spinbutton", "Text width");
const noWidth = (board: Board) => board.inspector().getByRole("button", { name: "No width" });

async function setWidth(board: Board, w: number): Promise<void> {
  await (await field(board)).fill(String(w));
  await (await field(board)).press("Enter");
  await board.frame();
}

/** The board as an exported SVG: the lines of its text from top to bottom, and its width. */
async function svgOf(board: Board): Promise<{ lines: string[]; width: number }> {
  await board.menu("Export");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [download] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile(await download.path(), "utf8");
  return board.page.evaluate((svg) => {
    const root = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
    const lines = [...root.querySelectorAll("text")].map((t) => ({ y: Number(t.getAttribute("y")), text: t.textContent!.trim() }));
    return { lines: lines.sort((a, b) => a.y - b.y).map((l) => l.text), width: Number(root.getAttribute("width")) };
  }, svg);
}

test("Make a caption narrower; One text selected: the right side wraps the text at its size, a click changes nothing, and undo gives one line", async ({ board, page }) => {
  await write(board, 100, 200, LONG);
  await board.click(150, 215);
  const before = await sides(board);
  expect(before.box.h).toBeCloseTo(30, -0.5);
  // The handles at both sides, and none in the middle of the top.
  expect(await board.selectionPixels(...before.right, 5)).toBeGreaterThan(12);
  expect(await board.selectionPixels(...before.left, 5)).toBeGreaterThan(12);
  await page.mouse.move(...before.right);
  await board.frame();
  expect(await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => getComputedStyle(c).cursor))).toContain("ew-resize");
  await board.click(...before.right);
  expect(await widthOf(board)).toBeUndefined();

  await board.drag([before.right, [before.right[0] - before.box.w / 2, before.right[1] + 3]]);
  const [text] = await texts(board);
  expect(text).toMatchObject({ x: 100, y: 200, size: 24, text: LONG });
  expect(Math.abs((text.w as number) - before.box.w / 2)).toBeLessThan(3);
  const after = await frameBox(board);
  // The handle under the pointer reaches 2 pixels further out.
  expect(Math.abs(after.w - (text.w as number))).toBeLessThan(4);
  expect(after.h).toBeGreaterThan(55);
  expect(await board.selection()).toEqual([text.id]);
  await board.press("Control+z");
  expect(await widthOf(board)).toBeUndefined();
});

test("One text selected: together with a rectangle the frame has no handles at its sides", async ({ board }) => {
  await write(board, 100, 200, LONG);
  await board.press("r");
  await board.drag([[100, 300], [300, 400]]);
  await board.press("v");
  await board.press("Control+a");
  const { right } = await sides(board);
  // Only the line of the frame, no handle.
  expect(await board.selectionPixels(...right, 5)).toBeLessThan(14);
  await board.drag([right, [right[0] - 100, right[1]]]);
  expect(await widthOf(board)).toBeUndefined();
});

test("Drag the left side; Take the width away at a side: the right side stays, and a double-click makes one line", async ({ board, page }) => {
  await write(board, 200, 200, LONG);
  await board.click(250, 215);
  await setWidth(board, 300);
  expect(await widthOf(board)).toBe(300);
  const { left } = await sides(board);
  await board.drag([left, [left[0] - 40, left[1]]]);
  const [wider] = await texts(board);
  expect(wider.w as number).toBeCloseTo(340, 0);
  expect((wider.x as number) + (wider.w as number)).toBeCloseTo(500, 5);

  const { right } = await sides(board);
  await page.mouse.dblclick(...right);
  await board.frame();
  expect(await widthOf(board)).toBeUndefined();
  await expect(board.textField()).toHaveCount(0);
  expect((await frameBox(board)).h).toBeLessThan(35);
  // Again it has nothing to take away, and still does not open the text.
  await page.mouse.dblclick(...(await sides(board)).right);
  await expect(board.textField()).toHaveCount(0);
  await board.press("Control+z");
  expect(await widthOf(board)).toBeCloseTo(340, 0);
});

test("The text width follows a dragged side: and the size a dragged corner, before the release", async ({ board, page }) => {
  await write(board, 200, 200, LONG);
  await board.click(250, 215);
  await setWidth(board, 300);
  const { right, box } = await sides(board);
  await page.mouse.move(...right);
  await page.mouse.down();
  await page.mouse.move(right[0] + 60, right[1], { steps: 4 });
  await expect(board.inspectorRow("Layout")).toHaveAttribute("aria-label", "Layout: 360 wide");
  await page.mouse.up();

  const size = await board.setting("spinbutton", "Exact text size");
  await expect(size).toHaveValue("24");
  const [x, y] = [box.x + 360 + 4, box.y + (await frameBox(board)).h + 4];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 180, y + 60, { steps: 4 });
  const row = async (name: string, pattern: RegExp) => Number((await board.inspectorRow(name).getAttribute("aria-label"))!.match(pattern)![1]);
  await expect.poll(() => row("Font", /Sans ([\d.]+)/)).toBeGreaterThan(30);
  expect(await row("Layout", /([\d.]+) wide/)).toBeGreaterThan(450);
  await page.mouse.up();
});

test("A side snaps: the right side of a text lines up with the edge of a rectangle", async ({ board }) => {
  await board.press("r");
  await board.drag([[100, 400], [400, 500]]);
  await write(board, 100, 200, LONG);
  await board.click(150, 215);
  const { right, box } = await sides(board);
  // From the text's edge to 4 pixels short of the rectangle's.
  await board.drag([right, [right[0] + (396 - (box.x + box.w)), right[1]]]);
  expect(await widthOf(board)).toBeCloseTo(300, 5);
});

test("A corner scales the width: twice the size and twice the width, on as many lines", async ({ board }) => {
  await write(board, 100, 200, LONG);
  await board.click(150, 215);
  await setWidth(board, 200);
  const box = await frameBox(board);
  const corner: [number, number] = [box.x + box.w + 4, box.y + box.h + 4];
  await board.drag([corner, [corner[0] + 200, corner[1] + 10]]);
  const [text] = await texts(board);
  expect((text.w as number) / (text.size as number)).toBeCloseTo(200 / 24, 5);
  expect(text.w as number).toBeCloseTo(400, -1);
  const after = await frameBox(board);
  expect(Math.abs(after.h - (box.h * (text.w as number)) / 200)).toBeLessThan(4);
});

test("A caption wraps; Export a wrapped caption: a connector ends at the new box, and the SVG has the board's lines", async ({ board }) => {
  await write(board, 100, 200, "one two three four five six");
  await board.click(110, 215);
  const line = (await frameBox(board)).w;
  await setWidth(board, Math.ceil(line / 2));
  const { w, h } = await frameBox(board);
  expect(Math.abs(w - Math.ceil(line / 2))).toBeLessThan(2);
  const count = Math.round(h / 30);
  expect(count).toBeGreaterThan(1);
  const svg = await svgOf(board);
  expect(svg.lines).toHaveLength(count);
  expect(svg.lines.join(" ")).toBe("one two three four five six");
  expect(svg.width).toBeGreaterThanOrEqual(Math.ceil(line / 2));

  // The right side of the box holds the end of an arrow, though no line reaches it.
  await setWidth(board, 500);
  await board.press("a");
  await board.drag([[800, 400], [595, 215]]);
  const arrow = (await board.objects()).find((o) => o.type === "connector")!;
  expect(arrow.end).toMatchObject({ id: (await texts(board))[0].id });
});

test("A long word breaks: it goes on over several lines and stays inside the width", async ({ board }) => {
  await write(board, 100, 200, "Donaudampfschifffahrtsgesellschaft");
  await board.click(110, 215);
  const line = (await frameBox(board)).w;
  await setWidth(board, Math.round(line / 3));
  expect(Math.round((await frameBox(board)).h / 30)).toBeGreaterThanOrEqual(3);
  // Nothing sticks out to the right.
  await board.press("Escape");
  expect(await board.ink(100 + line / 3 + 20, 215, 10)).toBe(0);
});

/** How the formatted text of an object is laid out. */
interface Formatted {
  layout: { lines: { runs: { text: string; x: number }[]; marker?: unknown; cut?: true }[]; panels: { w: number }[] };
}
const formatted = (board: Board, id: string) => board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Formatted } }).malzeit.formattedText(id), id);

test("Formatted text wraps: a list item goes on below, lined up behind its bullet", async ({ board }) => {
  await write(board, 100, 200, `- ${LONG}`);
  await board.click(150, 215);
  await setWidth(board, 200);
  const { lines } = (await formatted(board, (await texts(board))[0].id)).layout;
  expect(lines.length).toBeGreaterThan(2);
  expect(lines.filter((l) => l.marker)).toHaveLength(1);
  expect(new Set(lines.map((l) => l.runs[0].x)).size).toBe(1);
});

test("Code in a text with a width: a long line wraps, and Cut off ends it at the edge", async ({ board }) => {
  await write(board, 100, 200, "```\nselect name, address, birthday from people\n```");
  await board.click(150, 215);
  const { id } = (await texts(board))[0];
  // Without a width there is nothing to be too long for.
  await expect(await board.style("Cut off")).toHaveCount(0);
  await setWidth(board, 200);
  expect((await formatted(board, id)).layout.lines.length).toBeGreaterThan(1);
  await (await board.style("Cut off")).click();
  await board.frame();
  const { lines, panels } = (await formatted(board, id)).layout;
  expect(lines).toHaveLength(1);
  expect(lines[0].cut).toBe(true);
  expect(panels[0].w).toBe(200);
  await board.deselect();
  expect(await board.ink(315, 220, 10)).toBe(0);
});

test("Write on in a caption: the field wraps where the board does, also after hyphens, and the width stays", async ({ board }) => {
  const words = "drag-and-drop of well-known half-open things, twenty-one (x-ray) e-mails and follow-ups before—after what?";
  await write(board, 100, 100, "Start");
  await board.click(110, 115);
  for (const w of [150, 183, 240]) {
    await setWidth(board, w);
    await board.press("Enter");
    await board.textField().fill(words);
    // The lines of the field, read from a block with the same style.
    const inField = await board.textField().evaluate((area: HTMLTextAreaElement) => {
      const twin = document.createElement("div");
      const style = getComputedStyle(area);
      for (const key of ["font", "lineHeight", "whiteSpace", "overflowWrap", "width", "letterSpacing", "fontKerning"] as const) twin.style[key] = style[key];
      twin.style.position = "absolute";
      twin.textContent = area.value;
      document.body.append(twin);
      const node = twin.firstChild!;
      const lines: string[] = [];
      let top: number | undefined;
      for (let i = 0; i < area.value.length; i++) {
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = [...range.getClientRects()].pop();
        if (rect && rect.top !== top && area.value[i] !== " ") {
          lines.push("");
          top = rect.top;
        }
        lines[lines.length - 1] += area.value[i];
      }
      twin.remove();
      return { lines: lines.map((l) => l.trim()), hidden: area.scrollHeight - area.clientHeight };
    });
    // All of it shows in the field.
    expect(inField.hidden, `at ${w}`).toBeLessThanOrEqual(0);
    await board.press("Escape");
    expect((await svgOf(board)).lines, `at ${w}`).toEqual(inField.lines);
    expect(await widthOf(board)).toBe(w);
    await board.click(110, 115);
  }
});

test("Type a width; Take the width away in the inspector: both texts get it as one change, and the button takes it from both", async ({ board, page }) => {
  await write(board, 100, 100, LONG);
  await write(board, 100, 200, "Label");
  await board.press("r");
  await board.drag([[100, 300], [300, 400]]);
  await board.press("v");
  await board.press("Control+a");
  await expect(await field(board)).toHaveAttribute("placeholder", "Auto");
  await expect(noWidth(board)).toBeDisabled();
  await setWidth(board, 200);
  expect((await texts(board)).map((o) => o.w)).toEqual([200, 200]);
  expect((await board.objects()).find((o) => o.type === "shape")).toMatchObject({ w: 200, h: 100 });
  await expect(await field(board)).toHaveValue("200");
  await board.press("Control+z");
  expect((await texts(board)).map((o) => o.w)).toEqual([undefined, undefined]);

  // A press on another text takes what was typed for the first one only.
  await board.click(150, 115);
  await (await field(board)).fill("250");
  await board.click(120, 215);
  expect((await texts(board)).map((o) => o.w)).toEqual([250, undefined]);
  await page.keyboard.down("Shift");
  await board.click(120, 115);
  await page.keyboard.up("Shift");
  await expect(await field(board)).toHaveAttribute("placeholder", "Mixed");
  await setWidth(board, 3);
  expect((await texts(board)).map((o) => o.w)).toEqual([24, 24]);
  await noWidth(board).click();
  expect((await texts(board)).map((o) => "w" in o)).toEqual([false, false]);
  await expect(await field(board)).toHaveAttribute("placeholder", "Auto");
  await expect(await field(board)).toHaveValue("");
  await expect(noWidth(board)).toBeDisabled();
});

test("The width of a text goes along: a copied style gives it only to a text that has one", async ({ board }) => {
  await write(board, 100, 100, LONG);
  await write(board, 100, 300, LONG);
  await write(board, 100, 500, "Label");
  await board.click(120, 115);
  await setWidth(board, 200);
  await board.press("Control+Shift+c");
  await board.click(120, 315);
  await setWidth(board, 300);
  await board.press("Control+Shift+v");
  await board.click(120, 515);
  await board.press("Control+Shift+v");
  expect((await texts(board)).map((o) => o.w)).toEqual([200, 200, undefined]);
});

test("A width comes back: saved, opened and on the same lines", async ({ board }) => {
  await describe(board);
  await write(board, 100, 100, LONG);
  await board.click(120, 115);
  await setWidth(board, 200);
  const before: BoardObject[] = await board.objects();
  const { h } = await frameBox(board);
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(19);
  await noWidth(board).click();
  await openFile(board, "caption.malzeit", JSON.stringify(data), { answer: "Replace" });
  await expect.poll(() => board.objects()).toEqual(before);
  await board.press("v");
  await board.press("Control+a");
  expect(Math.abs((await frameBox(board)).h - h)).toBeLessThan(2);
});
