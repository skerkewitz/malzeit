// sticky-notes, and notes in tool-selection, drawing-style, eraser and undo-history.
import { openFile } from "./files";
import { expect, test, type Board } from "./fixtures";

const YELLOW = "#ffec99";
const FORTY_WORDS = Array.from({ length: 40 }, (_, i) => ["idea", "note", "call", "plan", "draft"][i % 5] + i).join(" ");

/** Places a note centred on (x, y) with `text`, and finishes it. */
async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

test("Place a note: a click places a yellow note centred on the pointer and opens it", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await expect(board.noteField()).toBeFocused();
  await page.keyboard.type("API");
  await board.press("Escape");
  await expect(board.noteField()).toHaveCount(0);
  expect(await board.objects()).toEqual([
    expect.objectContaining({ type: "note", x: 300, y: 300, w: 200, h: 200, text: "API", color: YELLOW }),
  ]);
  expect(await board.colorAt(310, 310, 0)).toBe(YELLOW);
  expect(await board.darkPixels(400, 400, 40)).toBeGreaterThan(20);
});

test("One name everywhere: the toolbar, the inspector and the menu at an arrow's end say Note", async ({ board, page }) => {
  const heading = board.inspector().getByRole("heading", { level: 3 }).first();
  await expect(board.button("Note")).toBeVisible();
  await board.press("n");
  await expect(heading).toHaveText("Note New objects");
  await board.click(400, 400);
  await board.press("Escape");
  await board.press("v");
  await board.click(330, 330);
  await expect(heading).toHaveText("Note");
  await board.drag([[518, 400], [700, 400]]);
  await expect(page.getByRole("menu", { name: "Add at the end" }).getByRole("menuitem", { name: "Note", exact: true })).toBeVisible();
  await expect(page.getByText(/sticky/i)).toHaveCount(0);
});

test("Two lines: Enter starts a new line in a note", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ text: "one\ntwo" });
  // Two lines of 32, aligned left in a new note, which reads Markdown: one above the middle,
  // one below.
  expect(await board.darkPixels(335, 380, 12)).toBeGreaterThan(10);
  expect(await board.darkPixels(335, 420, 12)).toBeGreaterThan(10);
});

test("Click outside: the note is finished and no new one placed", async ({ board, page }) => {
  await board.press("n");
  await board.click(300, 300);
  await page.keyboard.type("API");
  await board.click(700, 500);
  await expect(board.noteField()).toHaveCount(0);
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "API" })]);
  expect(await board.tool()).toBe("Note");
});

test("Empty note: it stays", async ({ board }) => {
  await board.press("n");
  await board.click(400, 400);
  await board.press("Escape");
  expect(await board.objects()).toEqual([expect.objectContaining({ type: "note", text: "" })]);
  expect(await board.colorAt(400, 400, 0)).toBe(YELLOW);
});

test("Fix a typo: a click on a note opens it with the caret at the end", async ({ board, page }) => {
  await note(board, 400, 400, "APi");
  await board.click(450, 350);
  await expect(board.noteField()).toHaveValue("APi");
  expect(await board.noteField().evaluate((f: HTMLTextAreaElement) => f.selectionStart)).toBe(3);
  await page.keyboard.press("Backspace");
  await page.keyboard.type("I");
  await board.press("Escape");
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "API" })]);
});

test("Letter in a note: tool letters, space and Ctrl+Z go into the note", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("a b r");
  expect(await board.tool()).toBe("Note");
  expect(await board.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ text: "a b r" });
  // Ctrl+Z in the open note is the field's own undo: the note stays on the board.
  await board.click(450, 450);
  await page.keyboard.press("Control+z");
  await expect(board.noteField()).toBeVisible();
  await board.press("Escape");
  expect(await board.objects()).toHaveLength(1);
});

test("the open note's text is not drawn twice", { tag: "@regression" }, async ({ board }) => {
  await note(board, 400, 400, "API");
  await board.click(450, 450);
  expect(await board.darkPixels(400, 400, 40)).toBe(0);
  await board.press("Escape");
  expect(await board.darkPixels(400, 400, 40)).toBeGreaterThan(20);
});

test("Short text; Long text: a short text is at the largest size and a long one smaller, inside the note", async ({ board, page }) => {
  await board.press("n");
  await board.click(300, 400);
  await page.keyboard.type("API");
  const short = await board.noteField().evaluate((f) => parseFloat(getComputedStyle(f).fontSize));
  await board.press("Escape");
  await board.click(700, 400);
  await page.keyboard.type(FORTY_WORDS);
  const long = await board.noteField().evaluate((f) => parseFloat(getComputedStyle(f).fontSize));
  await board.press("Escape");
  expect(short).toBe(32);
  expect(long).toBeLessThan(short);
  // Nothing dark outside the note (600..800, 300..500): the text stays inside.
  expect(await board.darkPixels(700, 520, 15)).toBe(0);
  expect(await board.darkPixels(580, 400, 15)).toBe(0);
  expect(await board.darkPixels(820, 400, 15)).toBe(0);
  // Text near the top and the bottom of the inner area: the whole note is used.
  expect(await board.darkPixels(700, 340, 20)).toBeGreaterThan(5);
  expect(await board.darkPixels(700, 460, 20)).toBeGreaterThan(5);
});

test("the field wraps a long text into as many lines as the drawn note", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type(FORTY_WORDS);
  const lines = await board.noteField().evaluate((f: HTMLTextAreaElement) => {
    const lineHeight = parseFloat(getComputedStyle(f).fontSize) * 1.25;
    const laidOut = Math.round((f.clientHeight - 1) / lineHeight);
    // The height of the browser's own wrapping, measured with the field collapsed.
    const height = f.style.height;
    f.style.height = "0px";
    const wrapped = Math.round(f.scrollHeight / lineHeight);
    f.style.height = height;
    return { laidOut, wrapped };
  });
  expect(lines.laidOut).toBeGreaterThan(3);
  expect(lines.wrapped).toBe(lines.laidOut);
  await board.press("Escape");
});

test("Pick a note colour: note colours replace the line colours while the note tool is active", async ({ board }) => {
  await board.press("n");
  await expect(board.style("Yellow")).toHaveAttribute("aria-pressed", "true");
  await expect(board.style("Black")).toHaveCount(0);
  // No widths for notes (sticky-notes spec, "Note colours").
  await expect(board.inspector().getByRole("slider", { name: "Width" })).toHaveCount(0);
  await board.style("Pink").click();
  await board.click(400, 400);
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ color: "#fcc2d7" });
});

test("Back to the pen: the line colour is kept through the note tool", async ({ board }) => {
  await board.style("Red").click();
  await board.press("n");
  await board.style("Pink").click();
  await board.press("p");
  await expect(board.style("Red")).toHaveAttribute("aria-pressed", "true");
  await expect(board.widthField()).toHaveValue("3");
  await board.drag([[200, 300], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", color: "#e03131" });
});

test("Recolour a note: picking a colour recolours the open note", async ({ board }) => {
  await note(board, 400, 400, "x");
  await board.click(450, 450);
  await board.style("Blue").click();
  await board.frame();
  expect(await board.colorAt(310, 310, 0)).toBe("#a5d8ff");
  await board.press("Escape");
  expect((await board.objects())[0]).toMatchObject({ color: "#a5d8ff", text: "x" });
});

/** Opens a board with the note `look` around (400, 400), and that note with the note tool. */
async function openNote(board: Board, look: object): Promise<void> {
  const written = { id: "n", type: "note", x: 300, y: 300, w: 200, h: 200, text: "x", ...look };
  await openFile(board, "note.malzeit", JSON.stringify({ malzeit: 19, objects: [written] }));
  await expect.poll(() => board.ids()).toEqual(["n"]);
  await board.press("n");
  const v = await board.view();
  await board.click(400 - v.x, 400 - v.y);
  await expect(board.noteField()).toBeFocused();
}

test("another format and font leave the colour of an open note", { tag: "@regression" }, async ({ board }) => {
  await openNote(board, { color: "#a5d8ff", markdown: true });
  await board.style("Plain").click();
  await board.inspector().getByRole("group", { name: "Font", exact: true }).getByRole("button", { name: "Mono font", exact: true }).click();
  await board.press("Escape");
  const [note] = await board.objects();
  expect(note).toMatchObject({ color: "#a5d8ff", font: "mono" });
  expect(note.markdown).toBeUndefined();
});

test("another colour leaves the format of an open note, also the colour that new notes have", { tag: "@regression" }, async ({ board }) => {
  await openNote(board, { color: "#a5d8ff" });
  await board.style("Yellow").click();
  await board.press("Escape");
  const [note] = await board.objects();
  expect(note).toMatchObject({ color: YELLOW });
  expect(note.markdown).toBeUndefined();
  expect(note.font).toBeUndefined();
});

test("Stroke across a note; Note over a stroke: a note covers what is under it, and what is drawn later shows on it", async ({ board }) => {
  await board.drag([[380, 400], [420, 400]]);
  await note(board, 400, 400, "");
  expect(await board.colorAt(400, 400, 0)).toBe(YELLOW);
  await board.press("p");
  await board.drag([[250, 350], [550, 350]]);
  expect(await board.colorAt(400, 350, 1)).toBe("#1e1e1e");
});

test("Zoom while writing in a note: the open note follows the zoom", async ({ board, page }) => {
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("API");
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, -200);
  await board.frame();
  const { x, y, zoom } = await board.view();
  expect(zoom).toBeGreaterThan(1);
  const box = (await board.noteField().boundingBox())!;
  expect(box.x).toBeCloseTo((316 - x) * zoom, 0);
  expect(box.width).toBeCloseTo(168 * zoom, 0);
  // The field is a pixel taller than the lines, for the caret.
  expect(Math.abs(box.y + box.height / 2 - (400 - y) * zoom)).toBeLessThan(1.5);
  expect(await board.colorAt((310 - x) * zoom, (310 - y) * zoom, 0)).toBe(YELLOW);
  await board.press("Escape");
});

test("Click in the middle of a note: the eraser removes it", async ({ board }) => {
  await note(board, 400, 400, "API");
  await board.press("e");
  await board.click(420, 380);
  expect(await board.objects()).toEqual([]);
});

test("undo removes a new note with its text in one step, and redo brings it back", { tag: "@regression" }, async ({ board }) => {
  await note(board, 400, 400, "one");
  await board.press("Control+z");
  expect(await board.objects()).toEqual([]);
  await board.press("Control+y");
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "one", color: YELLOW })]);
});

test("Undo a note change: text and colour come back in one step", async ({ board, page }) => {
  await note(board, 400, 400, "one");
  await board.click(450, 450);
  await page.keyboard.press("Control+a");
  await page.keyboard.type("two");
  await board.style("Blue").click();
  await board.press("Escape");
  await board.press("Control+z");
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "one", color: YELLOW })]);
  await board.press("Control+y");
  expect(await board.objects()).toEqual([expect.objectContaining({ text: "two", color: "#a5d8ff" })]);
  await board.press("Control+z");
  await board.press("Control+z");
  expect(await board.objects()).toEqual([]);
});

test("the undo button closes an open note first and takes it back", { tag: "@regression" }, async ({ board, page }) => {
  await board.drag([[100, 600], [200, 600]]);
  await board.press("n");
  await board.click(400, 400);
  await page.keyboard.type("draft");
  await board.history("Undo").click();
  await expect(board.noteField()).toHaveCount(0);
  expect(await board.objects()).toEqual([expect.objectContaining({ type: "stroke" })]);
});
