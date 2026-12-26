// Shapes and texts at an angle: turned by the handle, the keys and a typed angle, written in upright, resized, connected,
// saved and exported (issue #279; ADR-6J3VPXSA, ADR-6J41HDEM). Rotating as such is in rotate.spec.ts.
import { readFile } from "node:fs/promises";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { openFile, save } from "./files";

type Point = [number, number];
type Placed = BoardObject & { x: number; y: number; w: number; h: number; angle?: number };

const LOOK = { color: "#1e1e1e", width: 2 };
const FILL = "#a5d8ff";
/** 200 wide and 100 high; its middle is (400, 350) on the board. */
const rect = (more: object = {}) => ({ id: "r", type: "shape", shape: "rect", x: 300, y: 300, w: 200, h: 100, ...LOOK, ...more });
const text = (more: object = {}) => ({ id: "t", type: "text", x: 600, y: 300, text: "Accounts", size: 24, color: "#1e1e1e", font: "sans", ...more });
const get = async (board: Board, id = "r") => (await board.objects()).find((o) => o.id === id) as Placed;

/** An arc in the box from (300, 250) to (500, 450), with the range of a knob, and the same middle as `rect`. */
const arc = (more: object = {}) => rect({ shape: "arc", y: 250, h: 200, width: 12, ...more });

/** Opens a board with `objects` in the Select tool. */
async function open(board: Board, ...objects: object[]): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 20, objects }));
  await expect.poll(async () => (await board.objects()).length).toBe(objects.length);
  await board.press("v");
}

/** The place on the page of (x, y) of the board. */
async function onPage(board: Board, [x, y]: Point): Promise<Point> {
  const v = await board.view();
  return [(x - v.x) * v.zoom, (y - v.y) * v.zoom];
}

function turned([x, y]: Point, degrees: number, [cx, cy]: Point = [400, 350]): Point {
  const a = (degrees * Math.PI) / 180;
  return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
}

/** Selects what is at `p` of the board. */
async function select(board: Board, p: Point): Promise<void> {
  await board.click(...(await onPage(board, p)));
  await expect.poll(async () => (await board.selection()).length).toBe(1);
}

/** The middle of the text `t` on the board, about which it turns, and its size before the turn. */
async function textBox(board: Board, id = "t") {
  const [o, size] = [await get(board, id), (await board.textSize(id))!];
  return { o, w: size.w, h: size.h, middle: [o.x + size.w / 2, o.y + size.h / 2] as Point };
}

/** The upper left corner of the text or shape `id`, as seen in its own upright directions, on the board. */
async function ownCorner(board: Board, id: string): Promise<Point> {
  const o = await get(board, id);
  if (o.type === "shape") return turned([o.x, o.y], o.angle ?? 0, [o.x + o.w / 2, o.y + o.h / 2]);
  const { middle } = await textBox(board, id);
  return turned([o.x, o.y], o.angle ?? 0, middle);
}

function expectNear(a: Point, b: Point, digits = 1): void {
  expect(a[0]).toBeCloseTo(b[0], digits);
  expect(a[1]).toBeCloseTo(b[1], digits);
}

/** The middle of the field open for writing, on the page. */
async function fieldMiddle(board: Board, name: string): Promise<Point> {
  const box = (await board.page.getByRole("textbox", { name, exact: true }).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2];
}

async function type(board: Board, field: "Angle" | "Width" | "Height", value: number): Promise<void> {
  await (await board.placeField(field)).fill(String(value));
  await (await board.placeField(field)).press("Enter");
  await board.frame();
}

test.describe("Turning shapes and texts", () => {
  test("Rotate a shape with its text: Shift+L puts both on their side", async ({ board }) => {
    await open(board, rect({ text: "IIIIIIIII", textSize: 24 }));
    const before = await get(board);
    await select(board, [300, 330]);
    await board.press("Shift+L");
    expect(await get(board)).toEqual({ ...before, angle: 270 });
    await board.press("Escape");
    // The words run up and down now: there is ink above and below the middle, and none beside it.
    const [x, y] = await onPage(board, [400, 350]);
    await expect.poll(() => board.darkPixels(x, y - 25, 8)).toBeGreaterThan(5);
    expect(await board.darkPixels(x, y + 25, 8)).toBeGreaterThan(5);
    expect(await board.darkPixels(x - 30, y, 8)).toBe(0);
  });

  test("Shapes and texts turn as a whole: with the arrow between them", async ({ board }) => {
    await open(
      board,
      rect(),
      text({ y: 335 }),
      { id: "c", type: "connector", x1: 500, y1: 350, x2: 600, y2: 350, ...LOOK, endHead: "arrow", start: { id: "r", fx: 1, fy: 0.5 }, end: { id: "t", fx: 0, fy: 0.5 } },
    );
    await board.press("Control+a");
    await board.press("Shift+R");
    const [r, t] = [await get(board), await textBox(board)];
    expect([r.angle, t.o.angle]).toEqual([90, 90]);
    expect(t.middle[1]).toBeGreaterThan(r.y + r.h / 2 + 150);
    expect(t.middle[0]).toBeCloseTo(r.x + r.w / 2, 0);
    const c = (await get(board, "c")) as unknown as Record<string, number>;
    expectNear([c.x1, c.y1], [r.x + r.w / 2, r.y + r.h / 2 + 100]);
    expectNear([c.x2, c.y2], turned([t.o.x, t.o.y + t.h / 2], 90, t.middle));
  });

  test("Turn the pointer of a knob: the bar follows the pointer, and no connector starts", async ({ board, page }) => {
    await open(board, rect({ x: 380, y: 340, w: 40, h: 20, fill: "#1e1e1e" }));
    await select(board, [400, 350]);
    const handle = await onPage(board, [400, 298]);
    const [cx, cy] = await onPage(board, [400, 350]);
    await page.mouse.move(...handle);
    await page.mouse.down();
    await page.mouse.move(...turned(handle, 40, [cx, cy]), { steps: 6 });
    await page.mouse.up();
    await board.frame();
    expect((await get(board)).angle).toBeCloseTo(40, 0);
    expect(await board.objects()).toHaveLength(1);
  });

  test("Clear of the rotate handle of a shape: the quick bar is above it", async ({ board }) => {
    await open(board, rect());
    await select(board, [300, 330]);
    const bar = (await board.quickBar().boundingBox())!;
    // The handle's middle is 42 above the shape.
    expect(bar.y + bar.height).toBeLessThan((await onPage(board, [400, 258]))[1] - 7);
  });

  test("Draw a shape after rotating one: it is upright", async ({ board }) => {
    await open(board, rect());
    await select(board, [300, 330]);
    await type(board, "Angle", 30);
    await board.press("r");
    await board.drag([[700, 500], [800, 580]]);
    const [, fresh] = await board.objects();
    expect(fresh).toMatchObject({ type: "shape" });
    expect(fresh).not.toHaveProperty("angle");
  });

  test("Type the angle of a shape: about its middle, as one change", async ({ board }) => {
    await open(board, rect());
    const before = await get(board);
    await select(board, [300, 330]);
    await type(board, "Angle", 37.5);
    expect(await get(board)).toEqual({ ...before, angle: 37.5 });
    await board.history("Undo").click();
    expect(await get(board)).toEqual(before);
  });

  test("Click the words of a turned shape without an outline: at their turned place alone", async ({ board }) => {
    await open(board, rect({ outline: "none", text: "Some words", angle: 90 }));
    await board.click(...(await onPage(board, [450, 350])));
    expect(await board.selection()).toEqual([]);
    await board.click(...(await onPage(board, [400, 390])));
    expect(await board.selection()).toEqual(["r"]);
  });

  test("The style of a shape at an angle: pasted without the angle", async ({ board }) => {
    await open(board, rect({ angle: 30, color: "#e03131" }), rect({ id: "b", x: 700 }));
    await select(board, turned([300, 350], 30));
    await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
    await board.page.getByRole("menuitem", { name: "Copy style" }).click();
    await select(board, [700, 350]);
    await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
    await board.page.getByRole("menuitem", { name: "Paste style", exact: true }).click();
    await expect.poll(async () => (await get(board, "b")).color).toBe("#e03131");
    expect(await get(board, "b")).not.toHaveProperty("angle");
  });
});

test.describe("Writing at an angle", () => {
  test("Write in a text that runs upwards: upright at its middle, and back at 270°", async ({ board, page }) => {
    await open(board, text({ angle: 270 }));
    const { middle, o } = await textBox(board);
    const place = await onPage(board, middle);
    await page.mouse.dblclick(...place);
    await expect(board.textField()).toBeFocused();
    const field = (await board.textField().boundingBox())!;
    expect(field.width).toBeGreaterThan(2 * field.height);
    const at = await fieldMiddle(board, "Text");
    // The field has room for the caret after its last letter.
    expect(Math.abs(at[0] - place[0])).toBeLessThan(10);
    expect(Math.abs(at[1] - place[1])).toBeLessThan(3);
    await board.press("Escape");
    await expect(board.textField()).toHaveCount(0);
    expect(await get(board, "t")).toEqual(o);
  });

  test("A label grows along itself: its beginning stays beside the table", async ({ board, page }) => {
    await open(board, text({ angle: 270 }));
    const before = await textBox(board);
    const corner = await ownCorner(board, "t");
    await page.mouse.dblclick(...(await onPage(board, before.middle)));
    await expect(board.textField()).toBeFocused();
    await page.keyboard.press("Control+End");
    await page.keyboard.type(" payable");
    await board.press("Escape");
    await expect.poll(async () => (await get(board, "t")).text).toBe("Accounts payable");
    const now = await textBox(board);
    expect(now.o.angle).toBe(270);
    expect(now.w).toBeGreaterThan(before.w + 40);
    expectNear(await ownCorner(board, "t"), corner);
    // Upwards: its middle went up by half of what it gained, and not aside.
    expect(now.middle[0]).toBeCloseTo(before.middle[0], 1);
    expect(before.middle[1] - now.middle[1]).toBeCloseTo((now.w - before.w) / 2, 1);
    await board.press("Control+z");
    expect(await get(board, "t")).toEqual(before.o);
  });

  test("Write in a shape at an angle: the field is upright at its middle, and the words turn after it", async ({ board, page }) => {
    await open(board, rect({ angle: 90, fill: FILL }));
    const place = await onPage(board, [400, 350]);
    await page.mouse.dblclick(...place);
    const field = page.getByRole("textbox", { name: "Shape text", exact: true });
    await expect(field).toBeFocused();
    await page.keyboard.type("Turned words");
    expectNear(await fieldMiddle(board, "Shape text"), place, -0.7);
    const box = (await field.boundingBox())!;
    expect(box.width).toBeGreaterThan(box.height);
    await board.press("Escape");
    expect(await get(board)).toMatchObject({ x: 300, y: 300, w: 200, h: 100, angle: 90, text: "Turned words" });
    await board.press("Escape");
    await expect.poll(() => board.darkPixels(place[0], place[1] - 40, 8)).toBeGreaterThan(5);
    expect(await board.darkPixels(place[0] - 35, place[1], 6)).toBe(0);
  });

  test("A shape at an angle grows with its text: its own upper left corner stays", async ({ board, page }) => {
    await open(board, rect({ angle: 90, fit: "grow" }));
    const corner = await ownCorner(board, "r");
    await page.mouse.dblclick(...(await onPage(board, [400, 350])));
    await expect(page.getByRole("textbox", { name: "Shape text", exact: true })).toBeFocused();
    await page.keyboard.type("one\ntwo\nthree\nfour\nfive\nsix");
    await expect.poll(async () => (await get(board)).h).toBeGreaterThan(130);
    expectNear(await ownCorner(board, "r"), corner);
    await board.press("Escape");
    expect((await get(board)).w).toBe(200);
    expectNear(await ownCorner(board, "r"), corner);
  });

  test("Tick a box in a shape at an angle: where it is on the board", async ({ board, page }) => {
    await open(board, rect({ angle: 90, markdown: true, text: "- [ ] one", textSize: 24 }));
    const { runs, x } = await page.evaluate(() => {
      const hook = (window as unknown as { malzeit: { formattedText(id: string): { x: number; y: number; layout: { lines: { marker?: { x: number }; runs: unknown[] }[] } } } }).malzeit;
      const placed = hook.formattedText("r");
      return { runs: placed.layout.lines[0].runs.length, x: placed.x + (placed.layout.lines[0].marker?.x ?? 0) };
    });
    expect(runs).toBeGreaterThan(0);
    await page.keyboard.down("Control");
    await board.click(...(await onPage(board, turned([x + 10, 350], 90))));
    await page.keyboard.up("Control");
    await expect.poll(async () => (await get(board)).text).toBe("- [x] one");
  });
});

test.describe("Sizes and handles at an angle", () => {
  test("Drag the side of a text that runs upwards: its lines get longer and its lower side stays", async ({ board }) => {
    await open(board, text({ angle: 270, w: 120, text: "Accounts that wrap" }));
    const { middle } = await textBox(board);
    const corner = await ownCorner(board, "t");
    await select(board, middle);
    const side = await onPage(board, [middle[0], middle[1] - 60 - 4]);
    await board.page.keyboard.down("Control");
    await board.drag([side, [side[0], side[1] - 40]]);
    await board.page.keyboard.up("Control");
    expect((await get(board, "t")).w).toBeCloseTo(160, 0);
    expectNear(await ownCorner(board, "t"), corner);
  });

  test("Wrap a text on its side: H is the length of its lines", async ({ board }) => {
    await open(board, text({ angle: 270, text: "Accounts payable" }));
    const { middle, w } = await textBox(board);
    await select(board, middle);
    await expect.poll(async () => Number(await (await board.placeField("Height")).inputValue())).toBeCloseTo(w, -0.4);
    await type(board, "Height", Math.round(w * 0.6));
    expect(await get(board, "t")).toMatchObject({ w: Math.round(w * 0.6), size: 24, angle: 270 });
    expect((await board.textSize("t"))!.h).toBeGreaterThan(50);
  });

  test("Move a corner of a polygon at an angle: to the pointer, the others staying", async ({ board }) => {
    await open(board, rect({ shape: "polygon", y: 250, h: 200, corners: [[0.5, 0], [1, 1], [0, 1]], angle: 30, fill: FILL }));
    const corners = async () => {
      const o = (await get(board)) as Placed & { corners: Point[] };
      return o.corners.map(([fx, fy]) => turned([o.x + fx * o.w, o.y + fy * o.h], o.angle ?? 0, [o.x + o.w / 2, o.y + o.h / 2]));
    };
    const [top, right, left] = await corners();
    await select(board, [400, 380]);
    const from = await onPage(board, right);
    await board.page.keyboard.down("Control");
    await board.drag([from, [from[0] + 60, from[1] + 30]]);
    await board.page.keyboard.up("Control");
    expect((await get(board)).angle).toBe(30);
    const now = await corners();
    expectNear(now[0], top);
    expectNear(now[1], [right[0] + 60, right[1] + 30]);
    expectNear(now[2], left);
  });
});

test("Set the end of an arc at an angle: to straight below its middle", async ({ board }) => {
  await open(board, arc({ angle: 90, arcStart: 0, arcEnd: 180 }));
  await select(board, [500, 350]);
  await board.drag([await onPage(board, [300, 350]), await onPage(board, [330, 420]), await onPage(board, [400, 460])]);
  expect(await get(board)).toEqual(arc({ angle: 90, arcStart: 0, arcEnd: 90 }));
  await expect(await board.setting("spinbutton", "Arc end")).toHaveValue("90");
  await expect(await board.placeField("Angle")).toHaveValue("90");
});

test.describe("Connectors at an angle", () => {
  test("An arrow at a turned shape: drawn up to the turned outline", async ({ board }) => {
    await open(board, rect({ angle: 45 }), { id: "c", type: "connector", x1: 800, y1: 350, x2: 400, y2: 350, color: "#e03131", width: 2, end: { id: "r", fx: 0.5, fy: 0.5 } });
    // Upright the outline would be at x = 500; turned, the way to the middle meets it 50 √2 beside that.
    const [x, y] = await onPage(board, [400 + 50 * Math.SQRT2 + 12, 350]);
    await expect.poll(() => board.ink(x, y, 1)).toBeGreaterThan(100);
    expect(await board.ink(...(await onPage(board, [430, 350])), 2)).toBe(0);
  });

  test("An arrow at an arc at an angle: on the line of the arc, right of it", async ({ board }) => {
    await open(board, arc(), { id: "c", type: "connector", x1: 800, y1: 350, x2: 400, y2: 250, color: "#e03131", width: 2, end: { id: "r", fx: 0.5, fy: 0 } });
    await select(board, [500, 350]);
    await type(board, "Angle", 90);
    expect(await get(board, "c")).toMatchObject({ x2: expect.closeTo(500, 3), y2: expect.closeTo(350, 3) });
    // Its open side is at the left now.
    await board.press("Escape");
    await expect.poll(async () => board.ink(...(await onPage(board, [300, 350])), 4)).toBe(0);
  });

  test("@regression A wide flat line at a turned square leaves no gap at the corners of its end", async ({ board }) => {
    await open(board, rect({ x: 350, w: 100, angle: 45 }), { id: "c", type: "connector", x1: 200, y1: 350, x2: 400, y2: 350, color: "#e03131", width: 16, ends: "flat", end: { id: "r", fx: 0.5, fy: 0.5 } });
    // The left corner of the square is at 400 - 50 √2, and its sides run from there at 45°.
    for (const y of [-7, 7]) {
      for (const before of [6, 3]) {
        const [px, py] = await onPage(board, [400 - 50 * Math.SQRT2 + 7 - before, 350 + y]);
        await expect.poll(() => board.ink(px, py, 0), `${y}, ${before} before the side`).toBeGreaterThan(100);
      }
    }
  });

  test("A copy of a shape at an angle: further along, at the same angle", async ({ board }) => {
    await open(board, rect({ angle: 30, fill: FILL }));
    await select(board, [400, 350]);
    await board.click(...(await onPage(board, turned([518, 350], 30))));
    await expect.poll(async () => (await board.objects()).length).toBe(3);
    await board.press("Escape");
    const [copy, line] = (await board.objects()).filter((o) => o.id !== "r").sort((a) => (a.type === "shape" ? -1 : 1)) as [Placed, BoardObject];
    expect(copy).toMatchObject({ angle: 30, w: 200, h: 100 });
    expect((copy.y - 300) / (copy.x - 300)).toBeCloseTo(Math.tan(Math.PI / 6), 3);
    expect(line).toMatchObject({ start: { id: "r", fx: expect.closeTo(1, 6), fy: expect.closeTo(0.5, 6) }, end: { id: copy.id, fx: expect.closeTo(0, 6), fy: expect.closeTo(0.5, 6) } });
  });

  test("Another shape after one at an angle: the ellipse is upright", async ({ board }) => {
    await open(board, rect({ angle: 90 }));
    await select(board, [350, 330]);
    // The right side is the lower one on the board.
    await board.drag([await onPage(board, [400, 468]), await onPage(board, [400, 520]), await onPage(board, [420, 580])]);
    await board.page.getByRole("menuitem", { name: "Ellipse", exact: true }).click();
    await board.press("Escape");
    const ellipse = (await board.objects()).find((o) => o.shape === "ellipse")!;
    expect(ellipse).not.toHaveProperty("angle");
  });

  test("Convert a turned diamond: the source is that of an upright one", async ({ board }) => {
    const sources: unknown[] = [];
    for (const angle of [undefined, 90]) {
      await open(
        board,
        rect({ id: "d", shape: "diamond", meaning: "decision", text: "Paid?", ...(angle && { angle }) }),
        rect({ id: "b", x: 700, text: "Ship", ...(angle && { angle }) }),
        { id: "c", type: "connector", x1: 500, y1: 350, x2: 700, y2: 350, ...LOOK, endHead: "arrow", start: { id: "d", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } },
      );
      await board.press("Control+a");
      await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
      await board.page.getByRole("menuitem", { name: "Convert to Mermaid" }).click();
      const source = async () => (await board.objects()).find((o) => o.type === "mermaid")?.source;
      await expect.poll(source).toBeTruthy();
      sources.push(await source());
      // Saved, so that the next board opens without a question.
      await save(board);
    }
    expect(sources[1]).toBe(sources[0]);
  });
});

test.describe("Files and exports", () => {
  test("Rotated shapes and texts come back: from a file, at their angles", async ({ board }) => {
    await open(board, rect({ angle: 30 }), text({ angle: 270 }));
    const before = await board.objects();
    const { data } = await save(board);
    expect(data.malzeit).toBeGreaterThanOrEqual(20);
    await openFile(board, "again.malzeit", JSON.stringify(data));
    expect(await board.objects()).toEqual(before);
    expect(before.map((o) => o.angle)).toEqual([30, 270]);
  });

  test("Export a label that runs upwards: the SVG is higher than wide", async ({ board, page }) => {
    await open(board, text({ angle: 270, text: "Accounts payable" }));
    await page.keyboard.press("Control+Shift+E");
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click()]);
    const svg = await readFile((await file.path())!, "utf8");
    const [w, h] = ["width", "height"].map((side) => Number(new RegExp(`<svg[^>]* ${side}="([0-9.]+)"`).exec(svg)![1]));
    expect(h).toBeGreaterThan(w + 80);
    expect(svg).toContain('transform="rotate(270 ');
  });
});
