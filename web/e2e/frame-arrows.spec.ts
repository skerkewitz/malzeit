// Connectors at frames (connectors spec, "Ends stick to a frame's edge" and "Connectors come to a
// frame from either side"), the cross as a head, and both in a file.
import { FORMAT_VERSION } from "../src/engine/format";
import { readFile } from "node:fs/promises";
import { openFile } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";

type Connector = BoardObject & { x1: number; y1: number; x2: number; y2: number; start?: { id: string; fx: number; fy: number }; end?: { id: string; fx: number; fy: number } };
type Boxed = BoardObject & { x: number; y: number; w: number; h: number };

/** Draws with the tool of `key`, with `held` keys down, and returns the new object. */
async function draw(board: Board, key: string, way: [number, number][], held?: "Control" | "Shift"): Promise<BoardObject> {
  const before = await board.ids();
  await board.press(key);
  if (held) await board.page.keyboard.down(held);
  await board.drag(way);
  if (held) await board.page.keyboard.up(held);
  const added = (await board.objects()).filter((o) => !before.includes(o.id));
  await board.press("Escape");
  return added[0];
}

const box = (board: Board, key: "r" | "f", x1: number, y1: number, x2: number, y2: number) => draw(board, key, [[x1, y1], [x2, y2]], "Control") as Promise<Boxed>;
const arrow = (board: Board, way: [number, number][], held?: "Control" | "Shift") => draw(board, "a", way, held) as Promise<Connector>;

/** A frame from (400, 200) to (800, 500). */
const frame = (board: Board) => box(board, "f", 400, 200, 800, 500);

async function get<T extends BoardObject = Connector>(board: Board, id: string): Promise<T> {
  return (await board.objects()).find((o) => o.id === id) as T;
}

/** Drags with the Select tool, with nothing snapping. */
async function dragFreely(board: Board, way: [number, number][]): Promise<void> {
  await board.press("v");
  await board.page.keyboard.down("Control");
  await board.drag(way);
  await board.page.keyboard.up("Control");
}

test("Arrow to a frame: let go 4 pixels inside its left edge, it ends on the edge and sticks", async ({ board }) => {
  const r = await box(board, "r", 100, 250, 220, 330);
  const f = await frame(board);
  const a = await arrow(board, [[160, 290], [300, 285], [404, 280]]);
  expect(a).toMatchObject({ x2: 400, y2: 280, start: { id: r.id }, end: { id: f.id, fx: 0 } });
});

test("Arrow to a frame's name: it ends on the upper edge below the name", async ({ board }) => {
  const f = await frame(board);
  const a = await arrow(board, [[200, 400], [300, 300], [420, 190]]);
  expect(a).toMatchObject({ x2: 420, y2: 200, end: { id: f.id, fy: 0 } });
});

test("Inside a frame: an arrow between two empty places sticks to nothing", async ({ board }) => {
  await frame(board);
  const a = await arrow(board, [[460, 260], [600, 350], [740, 440]]);
  expect(a.start).toBeUndefined();
  expect(a.end).toBeUndefined();
});

test("A box at the edge of its frame: the arrow sticks to the box", async ({ board }) => {
  await frame(board);
  const r = await box(board, "r", 403, 300, 500, 400);
  const a = await arrow(board, [[200, 320], [300, 320], [401, 320]]);
  expect(a.end).toMatchObject({ id: r.id });
});

test("A point behind a frame: an arrow into the frame does not go onto it", async ({ board }) => {
  const objects = [
    { id: "r", type: "shape", shape: "rect", x: 300, y: 300, w: 200, h: 100, color: "#1e1e1e", width: 3 },
    { id: "f", type: "frame", x: 400, y: 200, w: 400, h: 300, name: "Front", layer: true },
  ];
  await openFile(board, "front.malzeit", JSON.stringify({ malzeit: FORMAT_VERSION, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(2);
  const { x, y } = await board.view();
  const a = await arrow(board, [[700 - x, 450 - y], [600 - x, 400 - y], [508 - x, 350 - y]]);
  expect(a.x2).toBeCloseTo(508, 5);
  expect(a.end).toBeUndefined();
});

test("Shift at a frame: at 45 degrees it goes on to the edge, beside the edge it does not stick", async ({ board }) => {
  const f = await frame(board);
  const a = await arrow(board, [[250, 150], [300, 200], [397, 297]], "Shift");
  expect(a).toMatchObject({ x2: 400, y2: 300, end: { id: f.id } });
  const beside = await arrow(board, [[396, 560], [396, 540], [396, 420]], "Shift");
  expect(beside.x2).toBe(396);
  expect(beside.end).toBeUndefined();
});

test("Move a connected frame: the end stays at the middle of the right edge, also when the frame gets taller", async ({ board }) => {
  const r = await box(board, "r", 880, 250, 960, 330);
  const f = await frame(board);
  const a = await arrow(board, [[920, 290], [860, 340], [806, 352]]);
  expect(a.end).toMatchObject({ id: f.id, fx: 1, fy: 0.5 });
  await dragFreely(board, [[420, 190], [400, 170], [380, 140]]);
  expect(await get(board, a.id)).toMatchObject({ x1: a.x1, y1: a.y1, x2: 760, y2: 300, start: { id: r.id } });
  // The frame is selected now, its handles 4 pixels outside it.
  await dragFreely(board, [[764, 454], [764, 600], [764, 754]]);
  expect(await get<Boxed>(board, f.id)).toMatchObject({ y: 150, h: 600 });
  expect(await get(board, a.id)).toMatchObject({ x1: a.x1, y1: a.y1, x2: 760, y2: 450 });
});

test("Delete a connected frame: the arrow stays and no longer sticks", async ({ board }) => {
  await frame(board);
  const a = await arrow(board, [[150, 280], [300, 280], [400, 280]]);
  expect(a.end).toBeDefined();
  await board.press("v");
  await board.click(420, 190);
  await board.press("Delete");
  const after = await get(board, a.id);
  expect(after).toMatchObject({ x2: 400, y2: 280 });
  expect(after.end).toBeUndefined();
});

/** Picks the elbow for new connectors. */
async function elbows(board: Board): Promise<void> {
  await board.press("a");
  await (await board.style("Elbow")).click();
}

test("From a box to its own frame: an elbow reaches the edge from inside and moves along", async ({ board }) => {
  const f = await frame(board);
  const r = await box(board, "r", 450, 250, 550, 310);
  await elbows(board);
  const a = await arrow(board, [[548, 280], [700, 400], [797, 420]]);
  expect(a).toMatchObject({ x2: 800, y2: 420, start: { id: r.id }, end: { id: f.id, fx: 1 } });
  await board.press("Escape");
  // Away from the frame, which is highlighted under the pointer.
  await board.page.mouse.move(1000, 650);
  await board.frame();
  expect(await board.seenAt(790, 420, 0)).toBe("#1e1e1e");
  for (const x of [802, 806, 812, 824]) expect(await board.ink(x, 420, 1), `at ${x}`).toBe(0);
  await dragFreely(board, [[420, 190], [440, 210], [460, 220]]);
  expect(await get(board, a.id)).toMatchObject({ x1: a.x1 + 40, y1: a.y1 + 30, x2: 840, y2: 450, start: { id: r.id }, end: { id: f.id } });
});

test("Elbow to a frame from outside: it reaches the left edge from the left", async ({ board }) => {
  const f = await frame(board);
  await box(board, "r", 100, 160, 220, 220);
  await elbows(board);
  const a = await arrow(board, [[218, 190], [300, 240], [400, 300]]);
  expect(a.end).toMatchObject({ id: f.id, fx: 0 });
  await board.press("Escape");
  await board.frame();
  expect(await board.seenAt(390, 300, 0)).toBe("#1e1e1e");
  for (const x of [403, 408, 424]) expect(await board.seenAt(x, 300, 0), `at ${x}`).toBe("#ffffff");
});

test("Across a frame: an arrow from the right is drawn up to the left edge", async ({ board }) => {
  const f = await frame(board);
  await box(board, "r", 950, 250, 1050, 330);
  const a = await arrow(board, [[952, 290], [700, 290], [402, 290]]);
  expect(a.end).toMatchObject({ id: f.id, fx: 0 });
  await board.frame();
  for (const x of [410, 600, 790, 900]) expect(await board.seenAt(x, 290, 1), `at ${x}`).toBe("#1e1e1e");
});

test("A cross: two strokes cross on the line's end, with nothing of the line beyond", async ({ board }) => {
  const a = await arrow(board, [[200, 300], [350, 300], [500, 300]]);
  await board.press("v");
  await board.click(350, 300);
  await (await board.style("End: Cross")).click();
  expect(await get(board, a.id)).toMatchObject({ endHead: "cross" });
  await board.deselect();
  await board.frame();
  const at = async (x: number, y: number) => (await board.ink(x, y, 0)) > 100;
  const tips = [];
  for (let y = 290; y <= 310; y++) if (await at(499, y)) tips.push(y);
  // Two tips, above and below the line, and nothing on it.
  expect(tips.some((y) => y < 298)).toBe(true);
  expect(tips.some((y) => y > 302)).toBe(true);
  expect(tips).not.toContain(300);
  expect(await at(480, 300)).toBe(true);
});

test("An arrow at a frame comes back: saved with a cross and opened again, it follows the frame", async ({ board, page }) => {
  const f = await frame(board);
  const a = await arrow(board, [[150, 280], [300, 280], [400, 280]]);
  await board.press("v");
  await board.click(250, 280);
  await (await board.style("End: Cross")).click();
  const download = page.waitForEvent("download");
  await board.press("Control+s");
  const text = await readFile(await (await download).path(), "utf8");
  expect(JSON.parse(text)).toMatchObject({ malzeit: FORMAT_VERSION });
  await openFile(board, "again.malzeit", text);
  const opened = await get(board, a.id);
  expect(opened).toMatchObject({ endHead: "cross", end: { id: f.id } });
  const { x, y } = await get<Boxed>(board, f.id);
  const v = await board.view();
  const from: [number, number] = [(x - v.x) * v.zoom + 20, (y - v.y) * v.zoom - 9];
  await dragFreely(board, [from, [from[0] + 20, from[1] + 20], [from[0] + 50 * v.zoom, from[1] + 40 * v.zoom]]);
  const moved = await get(board, a.id);
  expect(moved.x2 - opened.x2).toBeCloseTo(50, 3);
  expect(moved.y2 - opened.y2).toBeCloseTo(40, 3);
});

test("Copy a frame with an arrow to it: the pasted arrow sticks to the pasted box and frame", async ({ board, page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await frame(board);
  await box(board, "r", 450, 250, 550, 310);
  await arrow(board, [[548, 280], [700, 300], [798, 280]]);
  const before = await board.ids();
  await board.press("v");
  await board.click(420, 190);
  await page.keyboard.press("Control+c");
  await page.mouse.move(700, 600);
  await page.keyboard.press("Control+v");
  await expect.poll(async () => (await board.ids()).length).toBe(6);
  const pasted = (await board.objects()).filter((o) => !before.includes(o.id));
  const of = (type: string) => pasted.find((o) => o.type === type) as Connector;
  expect(of("connector")).toMatchObject({ start: { id: of("shape").id }, end: { id: of("frame").id } });
});
