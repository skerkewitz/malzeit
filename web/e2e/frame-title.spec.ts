// The tab with a frame's title (issue #340): on the board, under the pointer, hidden from the inspector, in a file and in an
// export. The rules without a browser are in tests/frame-title.test.ts, and people in a room and the coding agent in
// frame-title-room.spec.ts.
import { readFile } from "node:fs/promises";
import { openFile, save } from "./files";
import { find } from "./find";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { open } from "./inspectorRows";

const [BLACK, WHITE, LIGHT_BLUE, ORANGE, GREY] = ["#1e1e1e", "#ffffff", "#d0ebff", "#e8590c", "#e9ecef"];
/** A frame from (300, 300) to (700, 550). */
const frame = (more: object = {}) => ({ id: "f", type: "frame", x: 300, y: 300, w: 400, h: 250, name: "Plan", ...more });

/** Where the board's (x, y) is on the page. */
async function at(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

const get = async (board: Board, id = "f") => (await board.objects()).find((o) => o.id === id) as BoardObject & Record<string, number>;
/** The colour `dy` pixels above the board's (x, y), `dx` to the right. */
const above = async (board: Board, x: number, y: number, dx: number, dy: number) => {
  const [px, py] = await at(board, x, y);
  return board.colorAt(px + dx, py - dy, 0);
};
/** The colour of the tab of a frame whose upper left corner is at (x, y), beside its name. */
const tab = (board: Board, x = 300, y = 300) => above(board, x, y, 4, 11);

/** The lightest and the darkest place on the first letters of the name, as a sum of red, green and blue. */
async function shades(board: Board, x = 300, y = 300): Promise<[number, number]> {
  const [px, py] = await at(board, x, y);
  return board.page.evaluate(
    ([x, y]) => {
      const c = document.querySelector("canvas")!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(Math.round((x + 8) * dpr), Math.round((y - 17) * dpr), Math.round(18 * dpr), Math.round(12 * dpr)).data;
      const sums = Array.from({ length: d.length / 4 }, (_, i) => d[4 * i] + d[4 * i + 1] + d[4 * i + 2]);
      return [Math.max(...sums), Math.min(...sums)];
    },
    [px, py] as const,
  );
}
const whiteName = async (board: Board, x?: number, y?: number) => (await shades(board, x, y))[0] > 3 * 230;
const blackName = async (board: Board, x?: number, y?: number) => (await shades(board, x, y))[1] < 3 * 70;

/** Puts the selection and the pointer away. */
async function away(board: Board): Promise<void> {
  await board.deselect();
  await board.page.mouse.move(950, 720);
  await board.frame();
}

const toggle = (board: Board, name: "Hide title" | "Show title") => board.inspector().getByRole("button", { name, exact: true });
const nameField = (board: Board) => board.page.getByRole("textbox", { name: "Frame name" });
const click = async (board: Board, x: number, y: number) => board.click(...(await at(board, x, y)));

async function zoomOut(board: Board, to: number): Promise<void> {
  await board.page.mouse.move(...(await at(board, 300, 300)));
  while ((await board.view()).zoom > to) {
    await board.page.mouse.wheel(0, 200);
    await board.frame();
  }
}

async function svg(board: Board): Promise<string> {
  await board.press("Control+Shift+E");
  const dialog = board.page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  return readFile((await file.path())!, "utf8");
}

test("The tab takes the outline's colour: light blue as the fill, and then orange right on the outline", async ({ board }) => {
  await open(board, frame({ fill: LIGHT_BLUE }));
  await away(board);
  expect(await tab(board)).toBe(LIGHT_BLUE);
  expect(await blackName(board)).toBe(true);
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 22, objects: [frame({ fill: LIGHT_BLUE, color: ORANGE, width: 24 })] }));
  await expect.poll(() => get(board)).toMatchObject({ color: ORANGE });
  await away(board);
  // The outline reaches 12 further out, where the tab begins; at its round corner no gap is left.
  for (const [dx, dy] of [[-8, 23], [-11, 13], [-11.5, 11.5], [-8, 5]]) expect(await above(board, 300, 300, dx, dy)).toBe(ORANGE);
  expect(await whiteName(board, 288, 288)).toBe(true);
});

test("A tab without a colour to take: grey without a fill, and light blue without an outline", async ({ board }) => {
  await open(board, frame({ fill: "none" }), frame({ id: "g", y: 600, h: 100, fill: LIGHT_BLUE, outline: "none", color: ORANGE, width: 8 }));
  await away(board);
  expect(await tab(board)).toBe(GREY);
  expect(await tab(board, 300, 600)).toBe(LIGHT_BLUE);
  for (const y of [300, 600]) expect(await blackName(board, 300, y)).toBe(true);
});

test("A tab with a see-through colour: over a black rectangle it is as on white", async ({ board }) => {
  const gradient = { kind: "linear", from: [0, 0.5], to: [1, 0.5], stops: [[1, WHITE]] };
  const black = { id: "r", type: "shape", shape: "rect", x: 250, y: 200, w: 300, h: 200, color: BLACK, fill: BLACK, width: 2, order: "a1" };
  await open(board, black, frame({ fill: "#1b3a5c80", gradient, layer: true, order: "a2" }));
  await away(board);
  expect(await above(board, 300, 300, -20, 11)).toBe(BLACK);
  expect(await tab(board)).toBe("#8d9cad");
  expect(await blackName(board)).toBe(true);
});

test("A narrow frame: the tab is no wider than the frame, and gone when no letter fits", async ({ board }) => {
  await open(board, frame({ w: 60, name: "Archive" }));
  await away(board);
  expect(await tab(board)).toBe(GREY);
  expect(await blackName(board)).toBe(true);
  const [x, y] = await at(board, 362, 289);
  expect(await board.ink(x, y, 0)).toBe(0);
  await zoomOut(board, 0.3);
  const [left, top] = await at(board, 300, 300);
  await away(board);
  expect(await board.ink(left + 5, top - 10, 4)).toBe(0);
});

test("A press beside the name: a click on the tab picks the frame, and a drag moves it with what it holds", async ({ board }) => {
  const note = { id: "n", type: "note", x: 400, y: 380, w: 80, h: 80, text: "", color: "#ffec99", font: "sans", frame: "f" };
  await open(board, frame(), note);
  await away(board);
  const [x, y] = await at(board, 303, 281);
  await board.click(x, y);
  expect(await board.selection()).toEqual(["f"]);
  await board.page.keyboard.down("Control");
  await board.drag([[x, y], [x + 40, y + 30]]);
  await board.page.keyboard.up("Control");
  expect(await get(board)).toMatchObject({ x: 340, y: 330 });
  expect(await get(board, "n")).toMatchObject({ x: 440, y: 410 });
});

test("A note behind a tab: a click picks the frame, and the eraser leaves the note", async ({ board }) => {
  const note = { id: "n", type: "note", x: 304, y: 282, w: 12, h: 12, text: "", color: "#ffec99", font: "sans", order: "a1" };
  await open(board, note, frame({ layer: true, order: "a2" }));
  await away(board);
  await click(board, 310, 288);
  expect(await board.selection()).toEqual(["f"]);
  await board.deselect();
  await board.press("e");
  await click(board, 310, 288);
  expect(await board.ids()).toEqual(["n", "f"]);
  // Without the tab, the note is there to be erased.
  await board.press("v");
  await click(board, 300, 500);
  await toggle(board, "Hide title").click();
  await board.deselect();
  await board.press("e");
  await click(board, 310, 288);
  await expect.poll(() => board.ids()).toEqual(["f"]);
});

test("the name is written in a field that looks like the tab", { tag: "@regression" }, async ({ board }) => {
  await open(board, frame({ color: ORANGE, width: 24 }));
  await board.press("Enter");
  const field = nameField(board);
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS("background-color", "rgb(232, 89, 12)");
  await expect(field).toHaveCSS("color", "rgb(255, 255, 255)");
  const box = (await field.boundingBox())!;
  const [x, y] = await at(board, 288, 288);
  expect([box.x, box.y + box.height]).toEqual([x, y]);
});

test("Hide a title and show it again; The button for the title: without the tab only the edge picks the frame, and an inner frame has no button", async ({ board }) => {
  await open(board, frame(), frame({ id: "in", x: 400, y: 400, w: 100, h: 100, frame: "f" }));
  await board.deselect();
  await click(board, 300, 500);
  await toggle(board, "Hide title").click();
  expect(await get(board)).toEqual(frame({ hideTitle: true }));
  await board.deselect();
  await click(board, 310, 289);
  expect(await board.selection()).toEqual([]);
  expect(await above(board, 300, 300, 4, 11)).not.toBe(GREY);
  await click(board, 300, 500);
  expect(await board.selection()).toEqual(["f"]);
  await toggle(board, "Show title").click();
  expect(await get(board)).toEqual(frame());
  await expect(toggle(board, "Hide title")).toBeVisible();
  await board.press("Control+z");
  expect(await get(board)).toEqual(frame({ hideTitle: true }));
  await board.press("Control+z");
  await away(board);
  expect(await tab(board)).toBe(GREY);
  await click(board, 400, 450);
  expect(await board.selection()).toEqual(["in"]);
  await expect(board.inspector().getByRole("textbox", { name: "Name" })).toBeVisible();
  await expect(toggle(board, "Hide title")).toHaveCount(0);
});

test("the quick bar comes down to a frame without a tab", { tag: "@regression" }, async ({ board }) => {
  await open(board, frame());
  const bottom = async () => {
    const box = (await board.quickBar().boundingBox())!;
    return box.y + box.height;
  };
  const before = await bottom();
  await toggle(board, "Hide title").click();
  await expect.poll(bottom).toBe(before + 22);
});

test("Rename with a hidden title: only the inspector offers it", async ({ board }) => {
  await open(board, frame({ hideTitle: true }));
  await board.press("Enter");
  await expect(nameField(board)).toHaveCount(0);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  const menu = board.page.getByRole("menu", { name: "More", exact: true });
  await expect(menu.getByRole("menuitem", { name: "Remove frame" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Rename" })).toHaveCount(0);
  await board.press("Escape");
  const name = board.inspector().getByRole("textbox", { name: "Name" });
  await name.fill("Login");
  await name.press("Enter");
  await expect.poll(() => get(board)).toEqual(frame({ name: "Login", hideTitle: true }));
});

test("Out of the outer frame with a hidden title: it still has no tab", async ({ board }) => {
  await open(board, frame(), frame({ id: "in", x: 400, y: 400, w: 100, h: 100, frame: "f", hideTitle: true }));
  await board.deselect();
  await click(board, 400, 480);
  await board.page.keyboard.down("Control");
  await board.drag([await at(board, 400, 480), await at(board, 750, 480)]);
  await board.page.keyboard.up("Control");
  const inner = await get(board, "in");
  expect(inner).toMatchObject({ x: 750, hideTitle: true });
  expect(inner).not.toHaveProperty("frame");
  await away(board);
  expect(await board.ink(...(await at(board, 760, 390)), 2)).toBe(0);
});

test("Save and open a frame with a hidden title: both frames are as before", async ({ board }) => {
  const both = [frame({ hideTitle: true }), frame({ id: "g", y: 600, h: 100 })];
  await open(board, ...both);
  const { text, data } = await save(board);
  expect(data).toMatchObject({ malzeit: 22, objects: both });
  await board.press("Control+a");
  await board.press("Delete");
  await openFile(board, "again.malzeit", text, { answer: "Replace" });
  await expect.poll(() => board.objects()).toEqual(both);
});

test("Export a frame with a hidden title: first a dark tab with a white name, then neither", async ({ board }) => {
  await open(board, frame({ fill: BLACK }));
  const shown = await svg(board);
  expect(shown).toMatch(/fill="#ffffff"[^>]*>\s*<text[^>]*>Plan</);
  expect(shown).toContain('height="321" viewBox="275.5 253.5 449 321"');
  await toggle(board, "Hide title").click();
  const hidden = await svg(board);
  expect(hidden).not.toContain("Plan");
  expect(hidden).toContain('height="299" viewBox="275.5 275.5 449 299"');
});

test("the search marks a frame with its tab, and one whose title is hidden without", { tag: "@regression" }, async ({ board }) => {
  await open(board, frame({ name: "Shop" }), frame({ id: "g", x: 1000, name: "Till", hideTitle: true }));
  /** How opaque the line is that runs 6 pixels around the hit, `up` pixels above the frame at `x`. */
  const line = async (x: number, up: number) => {
    const [px, py] = await at(board, x, 300);
    return board.ink(px, py - up, 1);
  };
  await find(board, "shop");
  await expect.poll(() => line(500, 28)).toBeGreaterThan(100);
  await board.press("Escape");
  await find(board, "till");
  await expect.poll(() => line(1200, 6)).toBeGreaterThan(100);
  expect(await line(1200, 28)).toBe(0);
});
