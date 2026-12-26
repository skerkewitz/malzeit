// The fill and the outline of frames (issue #532): on the board, in the inspector and the quick bar, in a copied style, a file, an
// export and on the overview map. The rules without a browser are in tests/frame-look.test.ts, and people in a room and the
// coding agent in frame-style-room.spec.ts.
import { readFile } from "node:fs/promises";
import * as links from "./boardLinks";
import { openFile, save } from "./files";
import { type Board, type BoardObject, expect, test } from "./fixtures";
import { open, rows } from "./inspectorRows";
import { zen } from "./zen";

const [RED, BLACK, GREY, WHITE, LIGHT_BLUE] = ["#e03131", "#1e1e1e", "#adb5bd", "#ffffff", "#d0ebff"];
/** A frame from (300, 300) to (700, 550). */
const frame = (more: object = {}) => ({ id: "f", type: "frame", x: 300, y: 300, w: 400, h: 250, name: "Plan", ...more });
const rect = (id: string, x: number, y: number, more: object = {}) => ({ id, type: "shape", shape: "rect", x, y, w: 100, h: 60, color: RED, width: 6, font: "sans", ...more });
const note = (id: string, x: number, y: number) => ({ id, type: "note", x, y, w: 80, h: 80, text: "", color: "#ffec99", font: "sans", frame: "f" });
const gradient = { kind: "linear", from: [0, 0.5], to: [1, 0.5], stops: [[1, RED]] };

/** Where the board's (x, y) is on the page. */
async function at(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

const get = async (board: Board, id = "f") => (await board.objects()).find((o) => o.id === id) as BoardObject & Record<string, number>;
const click = async (board: Board, x: number, y: number) => board.click(...(await at(board, x, y)));
const colour = async (board: Board, x: number, y: number) => board.colorAt(...(await at(board, x, y)), 0);

/** Puts the selection and the pointer away. */
async function away(board: Board): Promise<void> {
  await board.deselect();
  await board.page.mouse.move(950, 720);
  await board.frame();
}

/** How many pixels of the page the line at the left side of the frame is wide, halfway down, looking `reach` to each side. */
async function lineWidth(board: Board, line: string, reach: number): Promise<number> {
  const [x, y] = await at(board, 300, 425);
  let wide = 0;
  for (let dx = -reach; dx <= reach; dx += 0.5) if ((await board.colorAt(x + dx, y, 0)) === line) wide += 0.5;
  return wide;
}

async function zoomTo400(board: Board): Promise<void> {
  await board.page.mouse.move(...(await at(board, 300, 425)));
  while ((await board.view()).zoom < 3.9) {
    await board.page.mouse.wheel(0, -200);
    await board.frame();
  }
}

test("A dark frame: a new frame is white, takes black, and what it holds stays and goes along", async ({ board }) => {
  await open(board, frame(), rect("r", 400, 380, { frame: "f" }));
  await away(board);
  expect(await colour(board, 600, 500)).toBe(WHITE);
  await click(board, 300, 520);
  await board.quickBar().getByRole("button", { name: "Fill", exact: true }).click();
  await board.page.getByRole("button", { name: "Black", exact: true }).first().click();
  await expect.poll(() => get(board)).toEqual(frame({ fill: BLACK }));
  await away(board);
  expect(await colour(board, 600, 500)).toBe(BLACK);
  expect(await get(board, "r")).toEqual(rect("r", 400, 380, { frame: "f" }));
  await click(board, 300, 520);
  await board.page.keyboard.down("Control");
  await board.drag([await at(board, 300, 520), await at(board, 340, 560)]);
  await board.page.keyboard.up("Control");
  expect(await get(board, "r")).toMatchObject({ x: 440, y: 420, frame: "f" });
});

test("A frame without a fill in a frame: the light blue around it shows in it, and its edge is there", async ({ board }) => {
  await open(board, { ...frame(), id: "out", x: 200, y: 200, w: 600, h: 450, fill: LIGHT_BLUE }, frame({ frame: "out" }));
  await click(board, 300, 520);
  expect(await board.selection()).toEqual(["f"]);
  await (await board.style("No fill")).click();
  expect(await get(board)).toEqual(frame({ frame: "out", fill: "none" }));
  await away(board);
  expect(await colour(board, 500, 450)).toBe(LIGHT_BLUE);
  expect(await lineWidth(board, LIGHT_BLUE, 3)).toBeLessThan(6);
});

test("The thin edge when zoomed in; A chosen outline grows with the zoom: one pixel, and 24 of 6 units", async ({ board }) => {
  await open(board, frame());
  await away(board);
  await zoomTo400(board);
  const zoom = (await board.view()).zoom;
  await board.page.mouse.move(950, 720);
  await board.frame();
  expect(await lineWidth(board, GREY, 6)).toBeLessThanOrEqual(1);
  await click(board, 300, 440);
  await board.width(6);
  expect(await get(board)).toEqual(frame({ width: 6 }));
  await away(board);
  expect(Math.abs((await lineWidth(board, GREY, 20)) - 6 * zoom)).toBeLessThanOrEqual(1);
});

test("Drag in a dark frame: a box around two notes takes them and not the frame", async ({ board }) => {
  await open(board, frame({ fill: BLACK }), note("a", 380, 380), note("b", 500, 380));
  await board.deselect();
  await board.drag([await at(board, 360, 350), await at(board, 600, 480)]);
  expect((await board.selection()).sort()).toEqual(["a", "b"]);
});

test("Press on a thick outline: 10 outside the side of the frame picks it", async ({ board }) => {
  await open(board, frame({ width: 24 }));
  await board.deselect();
  await click(board, 290, 425);
  expect(await board.selection()).toEqual(["f"]);
});

test("the name stands above a thick outline, and is edited there", { tag: "@regression" }, async ({ board }) => {
  await open(board, frame({ width: 24, color: RED }));
  await board.deselect();
  const [x, y] = await at(board, 310, 288);
  await board.click(x, y - 12);
  expect(await board.selection()).toEqual(["f"]);
  await board.press("Enter");
  const field = (await board.page.getByRole("textbox", { name: "Frame name" }).boundingBox())!;
  expect(field.y + field.height).toBeLessThanOrEqual(y + 2);
});

test("An arrow to a thick outline: its tip is at the outer side", async ({ board }) => {
  const arrow = { id: "a", type: "connector", x1: 200, y1: 425, x2: 300, y2: 425, color: BLACK, width: 2, endHead: "arrow", font: "sans", start: { id: "r", fx: 0.5, fy: 0.5 }, end: { id: "f", fx: 0, fy: 0.5 } };
  await open(board, frame(), rect("r", 60, 395), arrow);
  await click(board, 300, 520);
  await board.width(24);
  await away(board);
  // The lines of the head overlap there, which makes them a little darker.
  expect(parseInt((await colour(board, 285, 425)).slice(1, 3), 16)).toBeLessThan(0x30);
  expect(await colour(board, 290, 425)).toBe(GREY);
  expect(await colour(board, 310, 425)).toBe(GREY);
});

test("The next shape after a dark frame: the rectangle and the new frame look as before", async ({ board }) => {
  await open(board, frame());
  await (await board.style("Red")).click();
  const fill = board.quickBar().getByRole("button", { name: "Fill", exact: true });
  await fill.click();
  await board.page.getByRole("button", { name: "Black", exact: true }).first().click();
  await expect.poll(() => get(board)).toMatchObject({ fill: BLACK, color: RED });
  await board.deselect();
  await board.press("r");
  await board.drag([[100, 600], [180, 680]]);
  await board.press("f");
  await board.drag([[800, 150], [900, 250]]);
  const added = (await board.objects()).filter((o) => o.id !== "f");
  expect(added).toHaveLength(2);
  const shape = added.find((o) => o.type === "shape");
  const second = added.find((o) => o.type === "frame");
  expect(shape).toMatchObject({ type: "shape", color: BLACK });
  expect(shape).not.toHaveProperty("fill");
  for (const key of ["fill", "color", "width", "outline"]) expect(second).not.toHaveProperty(key);
});

test("From a rectangle to a frame; The thin edge goes along: with a copied style", async ({ board }) => {
  await open(board, frame(), rect("r", 60, 100, { fill: BLACK, outline: "dashed" }), { ...frame(), id: "blue", x: 750, y: 300, w: 150, fill: LIGHT_BLUE });
  const copy = async (x: number, y: number) => {
    await board.deselect();
    await click(board, x, y);
    await board.press("Control+Shift+c");
  };
  const paste = async (x: number, y: number) => {
    await board.deselect();
    await click(board, x, y);
    await board.press("Control+Shift+v");
  };
  await copy(110, 130);
  await paste(300, 520);
  await expect.poll(() => get(board)).toEqual(frame({ fill: BLACK, color: RED, width: 6, outline: "dashed" }));
  await copy(750, 520);
  await paste(300, 520);
  await paste(110, 130);
  await expect.poll(() => get(board)).toEqual(frame({ fill: LIGHT_BLUE }));
  await expect.poll(() => get(board, "r")).toMatchObject({ fill: LIGHT_BLUE, color: RED, width: 6 });
});

test("A new frame in the inspector; Away from the thin edge and back: the rows say Thin, 6, and Thin again", async ({ board }) => {
  await open(board, frame());
  expect(await rows(board)).toEqual([`Fill: ${WHITE}`, "Outline: Thin", "Stroke: Thin"]);
  await expect(board.inspector().getByRole("textbox", { name: "Name" })).toHaveValue("Plan");
  await expect(await board.widthField()).toHaveAttribute("placeholder", "Thin");
  await board.width(6);
  expect(await rows(board)).toEqual([`Fill: ${WHITE}`, `Outline: ${GREY}`, "Stroke: 6, solid"]);
  await (await board.style("Dashed")).click();
  expect(await get(board)).toEqual(frame({ width: 6, outline: "dashed" }));
  await (await board.style("Thin edge")).click();
  expect(await get(board)).toEqual(frame());
  await expect(await board.style("Thin edge")).toHaveAttribute("aria-pressed", "true");
  await (await board.style("Plain outline")).click();
  expect(await get(board)).toEqual(frame({ width: 1 }));
  for (let i = 0; i < 4; i++) await board.press("Control+z");
  expect(await get(board)).toEqual(frame());
});

test("None for one and then for the other: the one that would leave nothing is greyed out and says why", async ({ board }) => {
  await open(board, frame());
  await (await board.style("No outline")).click();
  expect(await get(board)).toEqual(frame({ outline: "none" }));
  expect(await rows(board)).toEqual([`Fill: ${WHITE}`, "Outline: None"]);
  const noFill = await board.style("No fill");
  await expect(noFill).toHaveAttribute("aria-disabled", "true");
  expect(await board.tip(noFill)).toContain("it has no outline");
  await (await board.style("Thin edge")).click();
  await (await board.style("No fill")).click();
  expect(await get(board)).toEqual(frame({ fill: "none" }));
  const noOutline = await board.style("No outline");
  await expect(noOutline).toHaveAttribute("aria-disabled", "true");
  expect(await board.tip(noOutline)).toContain("it has no fill");
});

test("Fill a frame from the bar: it has Fill and nothing for a line, and No fill only with an outline", async ({ board }) => {
  await open(board, frame({ outline: "none" }));
  const bar = board.quickBar();
  const fill = bar.getByRole("button", { name: "Fill", exact: true });
  await fill.click();
  await expect(board.page.getByRole("button", { name: "Black", exact: true }).first()).toBeVisible();
  await expect(bar.getByRole("button", { name: "No fill" })).toHaveCount(0);
  await board.page.getByRole("button", { name: "Black", exact: true }).first().click();
  await expect.poll(() => get(board)).toEqual(frame({ outline: "none", fill: BLACK }));
  await expect(bar.getByRole("button", { name: "Line colour" })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Width" })).toHaveCount(0);
});

test("a colour from the quick bar for a frame and a shape is for the shape alone", { tag: "@regression" }, async ({ board }) => {
  await open(board, frame(), rect("r", 60, 100));
  await board.lineColour("Blue");
  await expect.poll(() => get(board, "r")).toMatchObject({ color: "#1971c2" });
  expect(await get(board)).toEqual(frame());
});

test("Save and open a styled frame: a gradient with a dashed outline, and none", async ({ board }) => {
  const styled = [frame({ fill: WHITE + "80", gradient, outline: "dashed", color: RED, width: 6 }), { ...frame({ fill: "none" }), id: "g", x: 750, w: 150 }];
  await open(board, ...styled);
  const { data } = await save(board);
  expect(data.malzeit).toBeGreaterThanOrEqual(21);
  await openFile(board, "again.malzeit", JSON.stringify({ ...data, objects: data.objects.map((o) => ({ ...o, name: "Again" })) }));
  await expect.poll(async () => (await board.objects()).map((o) => o.name)).toEqual(["Again", "Again"]);
  expect(await board.objects()).toEqual(styled.map((o) => ({ ...o, name: "Again" })));
});

test("Export a styled frame: the SVG has the gradient and the dashed line, and room for all of it", async ({ board }) => {
  const width = async () => {
    await board.press("Control+a");
    await board.press("Control+Shift+E");
    const dialog = board.page.getByRole("dialog", { name: "Export" });
    const [file] = await Promise.all([board.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
    const svg = await readFile((await file.path())!, "utf8");
    await board.press("Escape");
    return { svg, width: Number(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/.exec(svg)![1]) };
  };
  await open(board, frame({ outline: "none" }));
  const bare = await width();
  await open(board, frame({ fill: LIGHT_BLUE, gradient, outline: "dashed", color: RED, width: 24 }));
  const styled = await width();
  expect(styled.svg).toContain("<linearGradient");
  expect(styled.svg).toContain("stroke-dasharray");
  expect(styled.width).toBe(bare.width + 24);
});

test("A dark frame on the map: it is black there too", async ({ board }) => {
  await open(board, frame({ fill: BLACK }));
  await board.press("w");
  await expect(board.overviewMap()).toBeVisible();
  const { scale } = (await board.overview())!;
  const map = (await board.overviewMap().locator(".map").boundingBox())!;
  const middle = { x: map.x + (500 - scale.x) * scale.zoom, y: map.y + (500 - scale.y) * scale.zoom };
  const seen = () =>
    board.page.evaluate(({ x, y }) => {
      const c = document.querySelector<HTMLCanvasElement>(".overview canvas")!;
      const box = c.getBoundingClientRect();
      return [...c.getContext("2d")!.getImageData(Math.round(((x - box.left) * c.width) / box.width), Math.round(((y - box.top) * c.height) / box.height), 1, 1).data];
    }, middle);
  await expect.poll(seen).toEqual([30, 30, 30, 255]);
});

test("a styled frame in Zen Mode keeps its fill and outline, without its grid", { tag: "@regression" }, async ({ board }) => {
  const columns = { kind: "columns", count: 2, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: RED, opacity: 1 };
  await open(board, frame({ fill: BLACK, color: LIGHT_BLUE, width: 24, grids: [columns] }));
  await away(board);
  // In the first column, between the two, and on the outer half of the outline.
  const seen = async () => [await colour(board, 400, 450), await colour(board, 500, 450), await colour(board, 294, 450)];
  expect(await seen()).toEqual([RED, BLACK, LIGHT_BLUE]);
  await zen(board);
  await board.frame();
  expect(await seen()).toEqual([BLACK, BLACK, LIGHT_BLUE]);
  await board.press("Escape");
  await board.frame();
  expect(await seen()).toEqual([RED, BLACK, LIGHT_BLUE]);
});

test("a frame's style that is taken back gives the same file, also with Thin", { tag: "@regression" }, async ({ board }) => {
  await open(board, frame({ fill: LIGHT_BLUE, gradient, outline: "dashed", color: BLACK, width: 6 }));
  const styled = await save(board);
  await board.press("Control+a");
  await (await board.style("No fill")).click();
  await expect.poll(async () => (await get(board)).fill).toBe("none");
  await board.press("Control+z");
  expect((await save(board)).text).toBe(styled.text);
  await openFile(board, "again.malzeit", styled.text);
  expect((await save(board)).text).toBe(styled.text);

  await open(board, frame());
  const plain = await save(board);
  await board.press("Control+a");
  await board.width(6);
  await (await board.style("Thin edge")).click();
  await expect.poll(() => get(board)).toEqual(frame());
  expect((await save(board)).text).toBe(plain.text);
});

test("a link to a styled frame: More and the inspector copy it, and in an SVG it leads to the frame's fill, outline and name", { tag: "@regression" }, async ({ board, page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await links.open(board, { ...links.frame("Retro", 700, 300), fill: LIGHT_BLUE, gradient, outline: "dashed", color: RED, width: 12 }, links.note("[topics](#3f2a91bc)"));
  await board.click(700, 450);
  expect(await board.selection()).toEqual([links.FRAME]);
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Copy link", exact: true }).click();
  await expect.poll(copied).toBe("[Retro](#3f2a91bc)");
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await board.inspector().getByRole("button", { name: "About this object" }).click();
  await page.getByRole("menuitem", { name: "Copy link", exact: true }).click();
  await expect.poll(copied).toBe("[Retro](#3f2a91bc)");
  await board.press("Escape");

  await board.press("Control+a");
  await board.press("Control+Shift+E");
  const dialog = page.getByRole("dialog", { name: "Export" });
  const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
  const svg = await readFile((await file.path())!, "utf8");
  const other = await context.newPage();
  const target = await other.evaluate((svg) => {
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    const target = doc.getElementById(doc.querySelector("a")!.getAttribute("href")!.slice(1))!;
    return { name: target.textContent!.trim(), filled: target.querySelector('[fill^="url(#fill-gradient"]') !== null, dashed: target.querySelector("[stroke-dasharray]") !== null };
  }, svg);
  await other.close();
  expect(target).toEqual({ name: "Retro", filled: true, dashed: true });
});
