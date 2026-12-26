// The opacity of objects and groups as a whole (object-opacity spec), and what the inspector, styles, files, exports
// and the overview map do with it.
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { FORMAT_VERSION, storedObject } from "../src/engine/format";
import type { BoardEntry } from "../src/engine/types";
import { openFile, save } from "./files";
import { type Board, expect, test } from "./fixtures";
import { pastePicture } from "./pictures";
import { colours, expectNear, seen } from "./seen";

test.use({ permissions: ["clipboard-read", "clipboard-write"], keepTool: false });

const WHITE = "#ffffff";
/** The board where nothing is. */
const BOARD = "#ececec";
/** `share` of `color` over `below`. */
function over(color: string, share: number, below = BOARD): string {
  const at = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(share * at(color, i) + (1 - share) * at(below, i)).toString(16).padStart(2, "0")).join("");
}
type Props = Record<string, unknown>;
/** A black area without an outline. */
const area = (id: string, x: number, y: number, w: number, h: number, props: Props = {}) => ({ id, type: "shape", shape: "rect", x, y, w, h, color: "#000000", width: 2, fill: "#000000", outline: "none", ...props });
const group = (opacity?: number) => ({ groups: ["g"], ...(opacity !== undefined && { groupOpacity: { g: opacity } }) });
/** A white button on a black panel, as one group. */
const panel = (opacity?: number) => [area("panel", 300, 200, 300, 200, group(opacity)), area("button", 350, 250, 100, 60, { fill: WHITE, ...group(opacity) })];
const ON_PANEL: [number, number] = [550, 350];
const ON_BUTTON: [number, number] = [400, 280];

/** Opens `objects` and gives where a place of the board is on the page. */
async function open(board: Board, objects: Props[]): Promise<(...at: [number, number]) => [number, number]> {
  await openFile(board, "faded.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, objects: objects.map((o) => storedObject(o as unknown as BoardEntry)) }));
  await board.press("v");
  const view = await board.view();
  expect(view.zoom).toBe(1);
  return (x, y) => [x - view.x, y - view.y];
}

const field = (board: Board) => board.setting("spinbutton", "Opacity in percent");
const slider = (board: Board) => board.setting("slider", "Opacity");
async function setOpacity(board: Board, percent: number): Promise<void> {
  await (await field(board)).fill(String(percent));
  await (await field(board)).press("Enter");
}
const find = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id)!;
const opacities = async (board: Board) => Object.fromEntries((await board.objects()).map((o) => [o.id, [o.opacity ?? 1, Object.values((o.groupOpacity as Record<string, number> | undefined) ?? {})[0] ?? 1]]));
async function expectSeen(page: Page, places: [number, number][], wanted: string[]): Promise<void> {
  await expect(async () => expectNear(await seen(page, places), wanted)).toPass({ timeout: 5000 });
}

test("Fade a shape as one picture: no fill shows through the outline", async ({ board, page }) => {
  const at = await open(board, [area("a", 300, 200, 300, 200, { fill: "#ff0000", outline: "solid", width: 30 })]);
  await board.click(...at(450, 300));
  await setOpacity(board, 50);
  expect(await find(board, "a")).toMatchObject({ opacity: 0.5, fill: "#ff0000", color: "#000000" });
  await board.press("Escape");
  // The inner half of the outline lies on the fill, the outer one does not.
  await expectSeen(page, [at(450, 300), at(308, 300), at(292, 300)], [over("#ff0000", 0.5), over("#000000", 0.5), over("#000000", 0.5)]);
});

test("A turned shape and a turned arc fade as one picture, alone and in a group, to their farthest corners", { tag: "@regression" }, async ({ board, page }) => {
  const turned = { fill: "#ff0000", outline: "solid", width: 20, angle: 90 };
  const at = await open(board, [
    area("a", 200, 300, 300, 60, { ...turned, opacity: 0.5 }),
    area("b", 500, 300, 300, 60, { ...turned, ...group(0.5) }),
    { ...area("c", 700, 280, 100, 100, { ...turned, ...group(0.5) }), shape: "arc", arcStart: 0, arcEnd: 180 },
  ]);
  // Upright on end, about (350, 330) and (650, 330): the fill in the upper end, and the outline at the very top on the fill's half.
  await expectSeen(page, [at(350, 200), at(350, 184), at(650, 200), at(650, 184)], [over("#ff0000", 0.5), over("#000000", 0.5), over("#ff0000", 0.5), over("#000000", 0.5)]);
  // The turned box is what a click finds, and its angle stays.
  await board.click(...at(350, 200));
  await setOpacity(board, 80);
  expect(await find(board, "a")).toMatchObject({ opacity: 0.8, angle: 90, x: 200, y: 300, w: 300, h: 60 });
});

test("The opacity of a colour stays: it multiplies with the object's", async ({ board, page }) => {
  const at = await open(board, [area("a", 300, 200, 300, 200, { fill: "#00000080" })]);
  await board.click(...at(450, 300));
  await setOpacity(board, 50);
  expect(await find(board, "a")).toMatchObject({ opacity: 0.5, fill: "#00000080" });
  await expectSeen(page, [at(450, 280)], [over("#000000", 0.25)]);
});

test("Fade a group as one picture; Fade a group in the inspector: the button does not show the panel, and undo brings it back", async ({ board, page }) => {
  const at = await open(board, panel());
  await board.click(...at(...ON_PANEL));
  await expect(await field(board)).toHaveValue("100");
  await setOpacity(board, 40);
  expect(await opacities(board)).toEqual({ panel: [1, 0.4], button: [1, 0.4] });
  await expectSeen(page, [at(...ON_PANEL), at(...ON_BUTTON)], [over("#000000", 0.4), over(WHITE, 0.4)]);
  await board.press("Escape");
  await board.press("Control+z");
  expect(await opacities(board)).toEqual({ panel: [1, 1], button: [1, 1] });
  await expectSeen(page, [at(...ON_PANEL)], ["#000000"]);
});

test("A group in a faded group: both opacities multiply", async ({ board, page }) => {
  const inner = { groups: ["in", "out"], groupOpacity: { in: 0.5, out: 0.5 } };
  const at = await open(board, [area("a", 200, 200, 100, 100, inner), area("b", 250, 200, 100, 100, inner), area("c", 500, 200, 100, 100, { groups: ["out"], groupOpacity: { out: 0.5 } })]);
  await expectSeen(page, [at(225, 250), at(275, 250), at(550, 250)], [over("#000000", 0.25), over("#000000", 0.25), over("#000000", 0.5)]);
});

test("Something between: the note is in full on the lower part of the group and shows through the upper one", async ({ board, page }) => {
  const note = { id: "n", type: "note", x: 350, y: 200, w: 200, h: 200, text: "", color: "#a5d8ff" };
  const at = await open(board, [area("low", 200, 200, 250, 200, group(0.4)), note, area("top", 500, 200, 200, 200, group(0.4))]);
  await expectSeen(page, [at(250, 300), at(400, 300), at(525, 300), at(650, 300)], [over("#000000", 0.4), "#a5d8ff", over("#000000", 0.4, "#a5d8ff"), over("#000000", 0.4)]);
});

test("A faded mark over a text: what is dark under it stays dark", async ({ board, page }) => {
  const mark = { id: "m", type: "stroke", points: [250, 250, 650, 250], color: "#ffeb3b", width: 30, highlight: true, ...group(0.5) };
  const at = await open(board, [area("dark", 300, 200, 100, 100, { fill: "#1e1e1e" }), area("other", 300, 400, 100, 60, group(0.5)), mark]);
  await expectSeen(page, [at(350, 250), at(550, 250), at(350, 430)], ["#1e1d13", over("#ffeb3b", 0.5), over("#000000", 0.5)]);
});

test("Find an invisible object: a click selects it, its border shows, and the eraser removes it", async ({ board, page }) => {
  const at = await open(board, [area("a", 300, 200, 300, 200)]);
  await board.click(...at(450, 300));
  await setOpacity(board, 0);
  await board.deselect();
  expect(await board.selection()).toEqual([]);
  await expectSeen(page, [at(450, 280)], [BOARD]);
  expect(await board.selectionBox()).toBeNull();
  await board.click(...at(450, 300));
  expect(await board.selection()).toEqual(["a"]);
  await expect.poll(() => board.selectionBox()).not.toBeNull();
  await board.press("e");
  await board.click(...at(450, 300));
  expect(await board.objects()).toEqual([]);
});

test("Duplicate a faded group: the copy keeps its opacity when the original gets another", async ({ board }) => {
  const at = await open(board, panel(0.4));
  await board.click(...at(...ON_PANEL));
  await board.press("Control+d");
  const copies = await board.selection();
  expect(copies).toHaveLength(2);
  await board.press("Escape");
  // Its upper left corner, where the copy does not lie.
  await board.click(...at(303, 203));
  expect((await board.selection()).sort()).toEqual(["button", "panel"]);
  await setOpacity(board, 100);
  const now = await opacities(board);
  expect(now).toMatchObject({ panel: [1, 1], button: [1, 1] });
  for (const id of copies) expect(now[id]).toEqual([1, 0.4]);
});

test("Fade an object inside a group: it has its own, and the group keeps its", async ({ board, page }) => {
  const at = await open(board, panel(0.4));
  await board.click(...at(...ON_PANEL));
  await expect(await field(board)).toHaveValue("40");
  await page.mouse.dblclick(...at(...ON_PANEL));
  await expect.poll(() => board.selection()).toEqual(["panel"]);
  await expect(await field(board)).toHaveValue("100");
  await setOpacity(board, 50);
  expect(await opacities(board)).toEqual({ panel: [0.5, 0.4], button: [1, 0.4] });
  await expectSeen(page, [at(550, 370)], [over("#000000", 0.2)]);
});

test("Several opacities: the field says Mixed, and a number is for each", async ({ board }) => {
  await open(board, [area("a", 200, 200, 100, 100), area("b", 400, 200, 100, 100, { opacity: 0.4 })]);
  await board.press("Control+a");
  await expect(await field(board)).toHaveValue("");
  await expect(await field(board)).toHaveAttribute("placeholder", "Mixed");
  await expect(await slider(board)).toHaveAttribute("aria-valuetext", "Mixed");
  await setOpacity(board, 70);
  expect(await opacities(board)).toEqual({ a: [0.7, 1], b: [0.7, 1] });
});

test("Drag the opacity: the board shows it on the way, Escape gives it up, and letting go is one change", async ({ board, page }) => {
  const at = await open(board, [area("a", 300, 200, 300, 200)]);
  await board.click(...at(450, 300));
  const track = (await (await slider(board)).boundingBox())!;
  const on = (share: number): [number, number] => [track.x + 6 + share * (track.width - 12), track.y + track.height / 2];
  const pull = async () => {
    await page.mouse.move(...on(0.9));
    await page.mouse.down();
    await page.mouse.move(...on(0.7));
    await page.mouse.move(...on(0.5), { steps: 3 });
  };
  const before = await find(board, "a");
  await pull();
  await expectSeen(page, [at(450, 280)], [over("#000000", 0.5)]);
  expect(await find(board, "a")).toEqual(before);
  await page.keyboard.press("Escape");
  await expectSeen(page, [at(450, 280)], ["#000000"]);
  await page.mouse.up();
  expect(await find(board, "a")).toEqual(before);
  expect(await board.selection()).toEqual(["a"]);
  await pull();
  await page.mouse.up();
  expect((await find(board, "a")).opacity).toBeCloseTo(0.5, 1);
  await board.press("Control+z");
  expect(await find(board, "a")).toEqual(before);
});

test("The arrow keys on the slider go 1% at a time, with Shift 10%, a burst of them as one change", { tag: "@regression" }, async ({ board, page }) => {
  const at = await open(board, [area("a", 300, 200, 300, 200)]);
  await board.click(...at(450, 300));
  await (await slider(board)).focus();
  for (const key of ["Shift+ArrowLeft", "Shift+ArrowLeft", "ArrowLeft"]) await page.keyboard.press(key);
  await expect.poll(async () => (await find(board, "a")).opacity).toBe(0.79);
  // One that is still waiting when others are selected goes to what it was for.
  await page.keyboard.press("ArrowLeft");
  await board.click(...at(700, 600));
  await expect.poll(async () => (await find(board, "a")).opacity).toBe(0.78);
  await board.press("Control+z");
  await board.press("Control+z");
  expect(await find(board, "a")).not.toHaveProperty("opacity");
});

test("No opacity for a frame: its row is missing, and with a shape beside it is the shape's", async ({ board }) => {
  await open(board, [{ id: "f", type: "frame", x: 200, y: 200, w: 200, h: 200, name: "Login" }, area("a", 500, 200, 100, 100, { opacity: 0.4 })]);
  await board.press("Control+a");
  await expect(await field(board)).toHaveValue("40");
  await setOpacity(board, 60);
  expect(await opacities(board)).toEqual({ f: [1, 1], a: [0.6, 1] });
  await board.press("Escape");
  const view = await board.view();
  await board.click(200 - view.x, 300 - view.y);
  expect(await board.selection()).toEqual(["f"]);
  await expect(await board.placeField("X")).toBeVisible();
  await expect(await field(board)).toHaveCount(0);
});

test("The opacity goes along: from a faded group onto an image", async ({ board }) => {
  const at = await open(board, panel(0.4));
  await pastePicture(board, "screenshot", 100, 60, ...at(750, 500));
  await expect.poll(() => board.selection()).toHaveLength(1);
  const [id] = await board.selection();
  await board.press("Escape");
  await board.click(...at(...ON_PANEL));
  await board.press("Control+Shift+c");
  await board.click(...at(750, 500));
  expect(await board.selection()).toEqual([id]);
  await board.press("Control+Shift+v");
  expect((await opacities(board))[id!]).toEqual([0.4, 1]);
});

test("Leave the opacity out: the line takes the colour alone", async ({ board, page }) => {
  const line = (id: string, y: number, props: Props) => ({ id, type: "connector", x1: 300, y1: y, x2: 600, y2: y, width: 6, color: "#1e1e1e", ...props });
  const at = await open(board, [line("red", 200, { color: "#e03131", opacity: 0.4 }), line("black", 300, {})]);
  await board.click(...at(450, 200));
  await board.press("Control+Shift+c");
  await board.click(...at(450, 300));
  await board.press("Control+Shift+Alt+v");
  const list = page.getByRole("dialog", { name: "Paste parts of style" });
  await expect(list).toContainText("100%");
  await expect(list).toContainText("40%");
  await list.getByRole("checkbox", { name: /Opacity/ }).uncheck();
  await page.keyboard.press("Enter");
  const now = await find(board, "black");
  expect(now).toMatchObject({ color: "#e03131" });
  expect(now).not.toHaveProperty("opacity");
});

test("The next object shows in full: a picked opacity is for the selected one alone", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 200], [500, 300]]);
  await setOpacity(board, 40);
  await board.press("r");
  await board.drag([[300, 400], [500, 500]]);
  const [first, second] = await board.objects();
  expect(first).toMatchObject({ opacity: 0.4 });
  expect(second).not.toHaveProperty("opacity");
});

test("Nested groups fade on: Ungroup multiplies the opacity into what the group held", async ({ board }) => {
  const inner = { groups: ["in", "out"], groupOpacity: { out: 0.5 } };
  const note = { id: "n", type: "note", x: 300, y: 400, w: 200, h: 100, text: "", color: "#a5d8ff", opacity: 0.5, groups: ["out"], groupOpacity: { out: 0.5 } };
  await open(board, [area("a", 300, 200, 100, 100, inner), area("b", 450, 200, 100, 100, inner), note]);
  await board.press("Control+a");
  await board.press("Control+Shift+g");
  expect(await opacities(board)).toEqual({ n: [0.25, 1], a: [1, 0.5], b: [1, 0.5] });
  expect((await find(board, "a")).groupOpacity).toEqual({ in: 0.5 });
});

test("Save and open a faded group: both opacities are in the file", async ({ board }) => {
  const [low, button] = panel(0.4);
  await open(board, [{ ...low, opacity: 0.5 }, button!]);
  const { data } = await save(board);
  expect(data.objects).toMatchObject([{ opacity: 0.5, groupOpacity: { g: 0.4 } }, { groupOpacity: { g: 0.4 } }]);
  expect(data.objects[1]).not.toHaveProperty("opacity");
  await board.press("Control+a");
  await board.press("Delete");
  await openFile(board, "again.malzeit", JSON.stringify(data), { answer: "Replace" });
  expect(await opacities(board)).toEqual({ panel: [0.5, 0.4], button: [1, 0.4] });
});

test("A faded group in both formats: PNG and SVG show what the board shows, a mark too", async ({ board, page }) => {
  const mark = { id: "m", type: "stroke", points: [320, 370, 580, 370], color: "#ffeb3b", width: 20, highlight: true, opacity: 0.5 };
  await open(board, [...panel(0.4), mark]);
  const wanted = ["#999999", WHITE, "#99935e"];
  for (const kind of ["PNG", "SVG"] as const) {
    await board.press("Control+Shift+e");
    const dialog = page.getByRole("dialog", { name: "Export" });
    await dialog.getByRole("radio", { name: "White" }).check();
    const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: `Download ${kind}` }).click()]);
    const bytes = await readFile((await download.path())!);
    // The panel from (300, 200) is the whole of it, with a margin all round. An SVG goes into a page without malzeit's policy.
    const other = await page.context().newPage();
    const type = kind === "PNG" ? "image/png" : "image/svg+xml";
    const url = `data:${type};base64,${bytes.toString("base64")}`;
    const width = await other.evaluate(async (url) => {
      const image = Object.assign(new Image(), { src: url });
      await image.decode();
      return image.naturalWidth;
    }, url);
    const scale = kind === "PNG" ? 2 : 1;
    const margin = (width / scale - 300) / 2;
    const place = ([x, y]: [number, number]): [number, number] => [x - 300 + margin, y - 200 + margin];
    expectNear(await colours(other, url, [place([550, 320]), place(ON_BUTTON), place([450, 370])], width / scale), wanted);
    await other.close();
  }
});

test("On the overview map a faded object is as pale as on the board", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, [area("a", 0, 0, 700, 400, { opacity: 0.4 })]);
  await board.press("w");
  const map = board.overviewMap().locator(".map");
  await expect(map).toBeVisible();
  await expect.poll(async () => (await board.overview())?.drawn ?? 0).toBeGreaterThan(0);
  const darkest = () =>
    page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>(".overview canvas")!;
      return c.getContext("2d")!.getImageData(Math.round(c.width / 2), Math.round(c.height / 2), 1, 1).data[3];
    });
  await expect.poll(darkest).toBe(102);
});

test("What the eraser points at gets fainter still, also in a faded group and with a frame", { tag: "@regression" }, async ({ board, page }) => {
  const at = await open(board, [{ id: "f", type: "frame", x: 200, y: 450, w: 200, h: 100, name: "Login" }, ...panel(0.4).map((o) => ({ ...o, groups: ["g"] })), area("alone", 700, 200, 100, 100, { opacity: 0.5 })]);
  await board.press("e");
  await page.mouse.move(...at(750, 250));
  await expect.poll(() => board.ink(...at(780, 280))).toBeLessThan(45);
  expect(await board.ink(...at(780, 280))).toBeGreaterThan(30);
  await page.mouse.move(...at(900, 600));
  await expect.poll(() => board.ink(...at(780, 280))).toBeGreaterThan(120);
});
