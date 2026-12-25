// The sections of the inspector: "Sections in the inspector", "Collapse a section" and "Collapse all
// groups" in the inspector spec.
import { Board, expect, test, toolbar } from "./fixtures";
import { openFile } from "./files";
import { pastePicture } from "./pictures";

const RED = "#e03131";
const BLACK = "#1e1e1e";
const shape = (id: string, x: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y: 200, w: 200, h: 100, color: BLACK, width: 3, ...more });
const ARROW = { id: "arrow", type: "connector", x1: 100, y1: 450, x2: 300, y2: 450, endHead: "arrow", color: BLACK, width: 3 };
const NOTE = { id: "note", type: "note", x: 100, y: 200, w: 200, h: 200, text: "", color: "#ffec99" };
const TEXT = { id: "text", type: "text", x: 400, y: 450, text: "API", size: 24, color: BLACK };

/** Opens a board with `objects` and selects them all. */
async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 17, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
  await board.press("Control+a");
}

/** Selects the object `id` alone, by a click on its left edge. */
async function pick(board: Board, id: string): Promise<void> {
  const o = (await board.objects()).find((o) => o.id === id)! as unknown as Record<string, number>;
  const view = await board.view();
  await board.click(((o.x ?? o.x1) - view.x) * view.zoom, ((o.y ?? o.y1) + (o.h ? 20 : 0) - view.y) * view.zoom);
  expect(await board.selection()).toEqual([id]);
}

/** Each group in sight: its name, then the labels of its rows; a group of one row has none. */
const groups = (board: Board) =>
  board.inspector().locator(".group").evaluateAll((els) => els.map((el) => [el.querySelector("h4 .ui-title, h4")!.textContent!.trim(), ...[...el.querySelectorAll(".ui-row > .ui-key")].map((k) => k.textContent)]));

const heading = (board: Board, name: string) => board.inspector().getByRole("heading", { level: 4 }).getByRole("button", { name, exact: true });
const all = (board: Board, what: "Collapse" | "Expand") => board.inspector().getByRole("button", { name: `${what} all`, exact: true });

const textSize = (board: Board) => board.inspector().getByRole("group", { name: "Text size" });

const SHAPE = ["Shape", "Happens", "Exists", "Plain", "More"];

const FILL = ["Fill", "Colour", "Kind"];

test("A shape's settings in sections: every row under its heading, and in the inspector's width", async ({ board }) => {
  await open(board, shape("a", 100, { text: "API" }));
  expect(await groups(board)).toEqual([[...SHAPE, "Corners"], FILL, ["Outline", "Colour", "Width", "Style"], ["Shadow"], ["Text", "Colour", "Size", "Font", "Weight", "Spacing", "Align", "Fit", "Format"]]);
  const rows = await board.inspector().locator(".ui-row").evaluateAll((els) =>
    els.map((row) => {
      const control = row.children[1] as HTMLElement;
      return { key: row.children[0].textContent, over: control.scrollWidth - control.clientWidth, right: control.getBoundingClientRect().right - row.getBoundingClientRect().right };
    }),
  );
  expect(rows).toHaveLength(19);
  for (const row of rows) expect(row, row.key ?? "").toMatchObject({ over: 0, right: 0 });
});

test("the settings of a gradient keep to the inspector's width, and a collapsed Fill says them", { tag: "@regression" }, async ({ board }) => {
  const gradient = { kind: "radial", from: [0.5, 0.5], to: [1, 0.5], stops: [[1, "#1971c2"]] };
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 20, objects: [shape("a", 100, { fill: "#d0ebff", gradient })] }));
  await expect.poll(async () => (await board.objects()).length).toBe(1);
  await board.press("v");
  await board.press("Control+a");
  expect((await groups(board))[1]).toEqual(["Fill", "Colour", "Kind", "Second", "Centre", "Reach"]);
  const over = await board.inspector().locator(".ui-row").evaluateAll((els) => els.map((row) => (row.children[1] as HTMLElement).scrollWidth - (row.children[1] as HTMLElement).clientWidth));
  expect(over.every((o) => o <= 0)).toBe(true);
  await heading(board, "Fill").click();
  expect(await board.tip(heading(board, "Fill"))).toBe("Expand Fill Light blue, radial, to blue, centre 50, 50, reach 50%");
});

test("An arrow's settings in sections: Line, and Text that has the line's colour", async ({ board }) => {
  await open(board, ARROW);
  expect(await groups(board)).toEqual([["Line", "Colour", "Width", "Style", "Ends", "Route", "Start", "", "End"], ["Text", "Colour", "Size", "Font", "Format"]]);
  await expect(board.inspector().getByText("As the line", { exact: true })).toBeVisible();
});

test("A shape and an arrow together: one colour for outline and line, a style for each", async ({ board }) => {
  await open(board, shape("a", 100), ARROW);
  expect(await groups(board)).toEqual([[...SHAPE, "Corners"], FILL, ["Outline and line", "Colour", "Width", "Outline", "Line", "Ends", "Route", "Start", "End"], ["Shadow"], ["Text", "Colour", "Size", "Font", "Weight", "Spacing", "Align", "Fit", "Format"]]);
  await board.style("Red").click();
  expect((await board.objects()).map((o) => o.color)).toEqual([RED, RED]);
  await board.inspector().getByRole("group", { name: "Line style", exact: true }).getByRole("button", { name: "Dashed", exact: true }).click();
  const [rect, arrow] = await board.objects();
  expect(arrow).toMatchObject({ dash: "dashed" });
  expect(rect).not.toHaveProperty("outline");
});

test("The sections of a tool: the shape tool's in the order of a shape's", async ({ board }) => {
  await board.press("r");
  expect(await groups(board)).toEqual([SHAPE, FILL, ["Outline", "Colour", "Width", "Style"], ["Shadow"], ["Text", "Size", "Font", "Weight", "Spacing", "Format"]]);
  await board.press("p");
  expect(await groups(board)).toEqual([["Line", "Colour", "Width"]]);
  await board.press("t");
  expect(await groups(board)).toEqual([["Text", "Colour", "Size", "Font", "Weight", "Spacing", "Format"]]);
});

test("the colour of a text beside a shape is with the outline, and Text says so", { tag: "@regression" }, async ({ board }) => {
  await open(board, shape("a", 100), TEXT);
  expect((await groups(board)).map((g) => g[0])).toEqual(["Shape", "Fill", "Outline", "Shadow", "Text"]);
  await expect(board.inspector().getByText("As the outline", { exact: true })).toBeVisible();
  await board.style("Red").click();
  expect((await board.objects()).map((o) => o.color)).toEqual([RED, RED]);
});

test("A loose text beside a shape with text: the shape's text colour, and a line for the loose text", async ({ board }) => {
  await open(board, shape("a", 100, { text: "API" }), TEXT);
  expect((await groups(board)).at(-1)).toEqual(["Text", "Colour", "", "Size", "Font", "Weight", "Spacing", "Width", "Align", "Fit", "Format"]);
  await expect(board.inspector().getByText("Other texts as the outline", { exact: true })).toBeVisible();
  await board.style("White text").click();
  expect(await board.objects()).toMatchObject([{ textColor: "#ffffff" }, { color: BLACK }]);
});

test("A note and a shape together; Plain for a note and a shape: all but the line colour and the width, for the objects that have it", async ({ board }) => {
  await open(board, { ...NOTE, font: "sans", markdown: true }, shape("a", 400, { text: "API", font: "serif" }));
  expect(await groups(board)).toEqual([[...SHAPE, "Corners"], FILL, ["Outline"], ["Shadow"], ["Text", "Colour", "Size", "Font", "Weight", "Spacing", "Align", "Fit", "Format"]]);
  const pressed = (name: string) => board.inspector().getByRole("group", { name, exact: true }).locator('[aria-pressed="true"]');
  await expect(pressed("Font")).toHaveCount(0);
  await expect(pressed("Text format")).toHaveCount(0);
  await expect(board.widthField()).toHaveCount(0);
  await board.style("Mono font").click();
  await board.style("Plain").click();
  await board.style("Light blue").click();
  const [note, rect] = await board.objects();
  expect(note).toMatchObject({ font: "mono", color: "#ffec99" });
  expect(rect).toMatchObject({ font: "mono", color: BLACK, fill: "#d0ebff" });
  for (const o of [note, rect]) expect(o.markdown ?? false).toBe(false);
  await expect(pressed("Font")).toHaveAccessibleName("Mono font");
  // Plain is now for new notes and for new shapes.
  for (const key of ["n", "r"]) {
    await board.press(key);
    await expect(board.style("Plain")).toHaveAttribute("aria-pressed", "true");
  }
});

test("A note and an image together: the note colours change the note", async ({ board }) => {
  await pastePicture(board, "screenshot", 120, 80, 600, 300);
  await board.press("n");
  await board.click(200, 600);
  await board.press("Escape");
  await board.press("v");
  await board.press("Control+a");
  await board.style("Pink").click();
  expect((await board.objects()).find((o) => o.type === "note")).toMatchObject({ color: "#fcc2d7" });
  await expect(board.quickBar().getByRole("button", { name: "Pink", exact: true })).toHaveCount(0);
});

test("a grouped note and shape show no hint below their settings", { tag: "@regression" }, async ({ board }) => {
  await open(board, NOTE, shape("a", 400));
  await board.press("Control+g");
  await expect(board.style("Sans font")).toBeVisible();
  await expect(board.inspector().getByText("Select a Mermaid diagram to see")).toHaveCount(0);
});

test("A collapsed section stays collapsed: for the next object and after a reload", async ({ board, page }) => {
  await open(board, shape("a", 100), shape("b", 400));
  await pick(board, "a");
  await expect(heading(board, "Text")).toHaveAttribute("aria-expanded", "true");
  await heading(board, "Text").click();
  await expect(heading(board, "Text")).toHaveAttribute("aria-expanded", "false");
  await expect(textSize(board)).toHaveCount(0);
  await expect(board.style("Solid")).toBeVisible();
  expect(await board.selection()).toEqual(["a"]);
  await pick(board, "b");
  await expect(heading(board, "Text")).toHaveAttribute("aria-expanded", "false");
  await board.writesDone();
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await board.press("v");
  await board.press("Control+a");
  await expect(heading(board, "Text")).toHaveAttribute("aria-expanded", "false");
  await expect(heading(board, "Outline")).toHaveAttribute("aria-expanded", "true");
  await heading(board, "Text").click();
  await expect(textSize(board)).toBeVisible();
});

test("Read a collapsed section: the heading shows the values, and its tooltip says them", async ({ board }) => {
  await open(board, shape("a", 100, { color: RED, width: 6, outline: "dashed", text: "API" }));
  await all(board, "Collapse").click();
  await expect(heading(board, "Outline")).toHaveText(/Outline\s*6/);
  await expect(heading(board, "Outline").locator(".ring")).toHaveCSS("border-color", "rgb(224, 49, 49)");
  await expect(heading(board, "Text")).toContainText("24");
  expect(await board.tip(heading(board, "Outline"))).toBe("Expand Outline Red, width 6, Dashed");
  expect(await board.tip(heading(board, "Shape"))).toBe("Expand Shape Rectangle, corners 0");
  expect(await board.tip(heading(board, "Text"))).toBe("Expand Text As the outline, size 24, System font, Centre, Shrink, Plain");
});

test("A section of one setting: Fill has no button, and stays after Collapse all", async ({ board }) => {
  await open(board, NOTE);
  await expect(heading(board, "Text")).toBeVisible();
  await expect(heading(board, "Fill")).toHaveCount(0);
  await all(board, "Collapse").click();
  await expect(board.style("Pink")).toBeVisible();
  await expect(board.inspector().getByRole("group", { name: "Font", exact: true })).toHaveCount(0);
  // An image has one setting, so there is nothing to collapse.
  await board.press("Delete");
  await pastePicture(board, "screenshot", 400, 300);
  await expect(board.placeField("Width")).toHaveValue("200");
  expect(await groups(board)).toEqual([["Shadow"]]);
  await expect(all(board, "Expand")).toHaveCount(0);
});

test("Collapse with the keyboard: Enter and Space press the heading, and the board stays as it is", async ({ board, page }) => {
  await open(board, shape("a", 100));
  await heading(board, "Outline").focus();
  await page.keyboard.press("Enter");
  await expect(heading(board, "Outline")).toHaveAttribute("aria-expanded", "false");
  await expect(heading(board, "Outline")).toBeFocused();
  // Enter on the board would open the shape's text.
  await expect(page.getByRole("textbox", { name: "Shape text" })).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(heading(board, "Outline")).toHaveAttribute("aria-expanded", "true");
  await all(board, "Collapse").focus();
  await page.keyboard.press("Space");
  await expect(all(board, "Expand")).toBeFocused();
  await expect(heading(board, "Shape")).toHaveAttribute("aria-expanded", "false");
});

test("Collapse all and expand all: also the groups that are not in sight", async ({ board }) => {
  await open(board, shape("a", 100), ARROW);
  await pick(board, "a");
  await all(board, "Collapse").click();
  for (const name of ["Shape", "Outline", "Text"]) await expect(heading(board, name)).toHaveAttribute("aria-expanded", "false");
  await pick(board, "arrow");
  await expect(heading(board, "Line")).toHaveAttribute("aria-expanded", "false");
  await expect(all(board, "Expand")).toBeVisible();
  await heading(board, "Line").click();
  await all(board, "Collapse").click();
  await all(board, "Expand").click();
  await expect(heading(board, "Line")).toHaveAttribute("aria-expanded", "true");
  await pick(board, "a");
  for (const name of ["Shape", "Outline", "Text"]) await expect(heading(board, name)).toHaveAttribute("aria-expanded", "true");
});

test("Collapse the last open section: the button offers Expand all", async ({ board }) => {
  await open(board, ARROW);
  await heading(board, "Line").click();
  await expect(all(board, "Collapse")).toBeVisible();
  await heading(board, "Text").click();
  await expect(all(board, "Expand")).toBeVisible();
});

test("the switch for long lines of code is in Text, also for a note", { tag: "@regression" }, async ({ board }) => {
  const code = "```\nlet a = 1\n```";
  await open(board, shape("a", 100, { text: code, markdown: true }));
  expect((await groups(board)).at(-1)).toEqual(["Text", "Colour", "Size", "Font", "Weight", "Spacing", "Align", "Fit", "Format", "Code"]);
  await openFile(board, "n.malzeit", JSON.stringify({ malzeit: 17, objects: [{ ...NOTE, text: code, markdown: true }] }));
  await expect.poll(async () => (await board.objects()).map((o) => o.id)).toEqual(["note"]);
  await board.press("Control+a");
  expect(await groups(board)).toEqual([["Fill"], ["Text", "Font", "Format", "Code"]]);
  await heading(board, "Text").click();
  await expect(heading(board, "Text")).toContainText("Markdown");
  expect(await board.tip(heading(board, "Text"))).toBe("Expand Text System font, Markdown, code wrap");
});

test("groups collapse in a browser that keeps nothing", { tag: "@regression" }, async ({ board, page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("denied", "SecurityError"); } });
  });
  await page.reload();
  await expect(toolbar(page)).toBeVisible();
  await board.press("r");
  await heading(board, "Outline").click();
  await expect(heading(board, "Outline")).toHaveAttribute("aria-expanded", "false");
  await board.press("p");
  await board.press("r");
  await expect(heading(board, "Outline")).toHaveAttribute("aria-expanded", "false");
});

test("a radius typed into a group is kept when the group is collapsed", { tag: "@regression" }, async ({ board }) => {
  await open(board, shape("a", 100));
  await board.inspector().getByRole("spinbutton", { name: "Corner radius" }).fill("12");
  await heading(board, "Shape").click();
  await expect.poll(async () => (await board.objects())[0]).toMatchObject({ radius: 12 });
  await expect(heading(board, "Shape")).toHaveAttribute("aria-expanded", "false");
});
