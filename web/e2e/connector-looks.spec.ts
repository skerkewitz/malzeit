// How a connector looks and runs: its heads, line style and route, the bend, and the ends drawn up
// to an outline (connectors spec), with the parts of move-and-resize, drawing-style, inspector,
// quick-bar, selection and undo-history that are about connectors.
import type { Locator } from "@playwright/test";
import { Board, expect, test, type BoardObject, kindOf } from "./fixtures";

async function rect(board: Board, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await board.press("r");
  await board.drag([[x1, y1], [x2, y2]]);
}

/** Draws a connector with the connector tool as `key` ("a" or "l") picks it, and returns it. */
async function connector(board: Board, x1: number, y1: number, x2: number, y2: number, key = "a"): Promise<BoardObject> {
  await board.press(key);
  await board.drag([[x1, y1], [x2, y2]]);
  const objects = await board.objects();
  return objects[objects.length - 1];
}

async function select(board: Board, x: number, y: number): Promise<void> {
  await board.press("v");
  await board.click(x, y);
}

async function at(board: Board, id: string): Promise<BoardObject & Record<string, unknown>> {
  return (await board.objects()).find((o) => o.id === id)! as BoardObject & Record<string, unknown>;
}

/** How many of the points along y = `y` from `x1` to `x2`, every 2 pixels, have ink and how many not. */
async function inkAlong(board: Board, y: number, x1: number, x2: number): Promise<{ ink: number; gaps: number }> {
  let ink = 0;
  let gaps = 0;
  for (let x = x1; x <= x2; x += 2) {
    if ((await board.ink(x, y, 0)) > 100) ink++;
    else gaps++;
  }
  return { ink, gaps };
}

/** The names of a bar's buttons, in order. */
async function buttons(bar: Locator): Promise<string[]> {
  return bar.getByRole("button").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? el.textContent!.trim()));
}

/** Picks `item` from the quick bar's menu `menu` ("Start", "Route" or "End"). */
async function fromQuickBar(board: Board, menu: string, item: string): Promise<void> {
  await board.quickBar().getByRole("button", { name: menu, exact: true }).click();
  await board.page.getByRole("menuitemradio", { name: item, exact: true }).click();
  await board.frame();
}

test("An arrow is a connector: without its end head it is a line, and with it an arrow again", async ({ board }) => {
  const arrow = await connector(board, 200, 300, 500, 300);
  expect(arrow).toMatchObject({ type: "connector", endHead: "arrow" });
  await select(board, 350, 300);
  await board.style("End: No head").click();
  expect(kindOf(await at(board, arrow.id))).toBe("line");
  await board.frame();
  expect(await board.ink(486, 292)).toBe(0);
  await board.style("End: Arrow").click();
  expect(kindOf(await at(board, arrow.id))).toBe("arrow");
  await board.frame();
  expect(await board.ink(486, 292)).toBeGreaterThan(100);
});

test("Heads at both ends: a filled diamond at the start and an outlined triangle at the end", async ({ board }) => {
  const c = await connector(board, 200, 300, 500, 300);
  await select(board, 350, 300);
  await board.style("Start: Diamond").click();
  await board.style("End: Hollow triangle").click();
  expect(await at(board, c.id)).toMatchObject({ startHead: "diamond", endHead: "hollow-triangle" });
  await board.press("Escape");
  await board.frame();
  // Medium width: heads 17 long. The diamond is filled off the line, the triangle open inside,
  // and the line ends at the triangle's back.
  expect(await board.ink(208, 304)).toBeGreaterThan(100);
  expect(await board.ink(493, 300, 0)).toBeLessThan(100);
  expect(await board.ink(500, 300)).toBeGreaterThan(100);
});

test("A dashed arrow: a thick dashed line with a solid head", async ({ board }) => {
  await board.style("Thick").click();
  const c = await connector(board, 200, 300, 500, 300);
  await select(board, 350, 300);
  await board.style("Dashed").click();
  expect(await at(board, c.id)).toMatchObject({ dash: "dashed", width: 6 });
  await board.press("Escape");
  await board.frame();
  const along = await inkAlong(board, 300, 210, 450);
  expect(along.ink).toBeGreaterThan(10);
  expect(along.gaps).toBeGreaterThan(10);
  // The head is solid: 10 pixels down each of its lines from the tip.
  expect(await board.ink(491.3, 295, 2)).toBeGreaterThan(100);
  expect(await board.ink(491.3, 305, 2)).toBeGreaterThan(100);
});

test("A dotted line: a row of dots", async ({ board }) => {
  await board.press("l");
  await board.style("Dotted").click();
  const c = await connector(board, 200, 300, 500, 300, "l");
  expect(c).toMatchObject({ dash: "dotted" });
  expect(kindOf(c)).toBe("line");
  const along = await inkAlong(board, 300, 210, 490);
  expect(along.ink).toBeGreaterThan(10);
  expect(along.gaps).toBeGreaterThan(10);
});

test("Elbow between two boxes: out to the right, down, and into the second box from the left", async ({ board }) => {
  await rect(board, 200, 200, 400, 300);
  await rect(board, 600, 400, 800, 500);
  await board.press("a");
  await board.style("Elbow").click();
  const c = await connector(board, 395, 250, 605, 450);
  expect(c).toMatchObject({ route: "elbow", start: { fx: expect.any(Number) }, end: { fx: expect.any(Number) } });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(450, 250)).toBeGreaterThan(100);
  expect(await board.ink(500, 350)).toBeGreaterThan(100);
  expect(await board.ink(550, 450)).toBeGreaterThan(100);
  // Nothing on the straight way between the ends.
  expect(await board.ink(450, 300, 2)).toBe(0);
  expect(await board.ink(550, 400, 2)).toBe(0);
});

test("A new curve: a connector 300 pixels long drawn curved is an arc", async ({ board }) => {
  await board.press("a");
  await board.style("Curved").click();
  const c = await connector(board, 200, 300, 500, 300);
  expect(c).toMatchObject({ route: "curve" });
  const bend = c.bend as number;
  expect(Math.abs(bend)).toBe(60);
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(350, 300 + bend, 2)).toBeGreaterThan(100);
  expect(await board.ink(350, 300, 2)).toBe(0);
});

test("Move a box with a curve to it: the curve still joins both boxes, bent as far as before", async ({ board }) => {
  await rect(board, 100, 200, 300, 300);
  await rect(board, 600, 200, 800, 300);
  await board.press("a");
  await board.style("Curved").click();
  const c = await connector(board, 290, 250, 610, 250);
  expect(c).toMatchObject({ start: expect.anything(), end: expect.anything() });
  await select(board, 700, 200);
  await board.drag([[700, 200], [700, 400]]);
  await expect.poll(async () => (await at(board, c.id)).y2).toBe(450);
  expect(await at(board, c.id)).toMatchObject({ route: "curve", bend: c.bend, x1: c.x1, y1: c.y1 });
});

test("Arrow into a box: it ends at the outline with its head there, and nothing of it is inside", async ({ board }) => {
  await rect(board, 400, 200, 600, 400);
  const c = await connector(board, 100, 300, 500, 300);
  expect(c).toMatchObject({ x2: 500, end: { fx: 0.5, fy: 0.5 } });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(300, 300)).toBeGreaterThan(100);
  expect(await board.ink(391.3, 295, 2)).toBeGreaterThan(100);
  expect(await board.ink(450, 300, 2)).toBe(0);
});

test("The place it sticks to stays: a taller box keeps where the arrow aims, and it still ends at the outline", async ({ board }) => {
  await rect(board, 400, 200, 600, 400);
  const c = await connector(board, 100, 220, 500, 220);
  expect(c).toMatchObject({ end: { fx: 0.5, fy: 0.1 } });
  const [r] = await board.ids();
  await select(board, 600, 300);
  // The bottom right corner handle, 200 pixels down: twice as tall.
  await board.drag([[600, 400], [600, 600]]);
  await expect.poll(async () => (await at(board, r)).h).toBe(400);
  expect(await at(board, c.id)).toMatchObject({ x2: 500, y2: 240, end: { fx: 0.5, fy: 0.1 } });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(300, 230, 2)).toBeGreaterThan(100);
  expect(await board.ink(450, 237.5, 2)).toBe(0);
});

test("Heads for the selection: a start head picked for an arrow and a rectangle goes to the arrow and to new connectors", async ({ board }) => {
  await rect(board, 600, 200, 800, 300);
  const c = await connector(board, 200, 400, 500, 400);
  await board.press("v");
  await board.press("Control+a");
  await board.style("Start: Circle").click();
  const [r] = await board.ids();
  expect(await at(board, c.id)).toMatchObject({ startHead: "circle", endHead: "arrow" });
  expect(await at(board, r)).not.toHaveProperty("startHead");
  await board.press("Escape");
  expect(await connector(board, 200, 600, 500, 600)).toMatchObject({ startHead: "circle" });
});

test("Style for new connectors: elbow and dashed picked with the connector tool give a dashed elbow", async ({ board }) => {
  await board.press("a");
  await board.style("Elbow").click();
  await board.style("Dashed").click();
  expect(await connector(board, 200, 200, 600, 400)).toMatchObject({ route: "elbow", dash: "dashed" });
});

test("An arrow selected: the inspector shows colours, widths, heads, line styles and routes", async ({ board }) => {
  await connector(board, 200, 300, 500, 300);
  await select(board, 350, 300);
  for (const name of ["Black", "Medium", "Start: No head", "End: Arrow", "Solid", "Straight"]) {
    await expect(board.style(name)).toHaveAttribute("aria-pressed", "true");
  }
  for (const name of ["Start: Bar", "End: Hollow diamond", "Dotted", "Curved", "Thick"]) {
    await expect(board.style(name)).toHaveAttribute("aria-pressed", "false");
  }
});

test("The connector tool active: with Line, the inspector shows the style for new connectors, both heads none", async ({ board }) => {
  await board.press("l");
  for (const name of ["Black", "Medium", "Start: No head", "End: No head", "Solid", "Straight"]) {
    await expect(board.style(name)).toHaveAttribute("aria-pressed", "true");
  }
});

test("Two arrows: the quick bar shows both heads, a route menu with none selected, colours, widths and Delete", async ({ board }) => {
  await connector(board, 200, 300, 500, 300);
  await board.style("Curved").click();
  await connector(board, 200, 500, 500, 500);
  await board.press("v");
  await board.press("Control+a");
  const names = await buttons(board.quickBar());
  expect(names.slice(0, 3)).toEqual(["Start", "Route", "End"]);
  expect(names).toEqual(expect.arrayContaining(["Black", "Medium", "Delete"]));
  await board.quickBar().getByRole("button", { name: "Route", exact: true }).click();
  await expect(board.page.getByRole("menuitemradio", { checked: true })).toHaveCount(0);
  await board.press("Escape");
  await board.quickBar().getByRole("button", { name: "End", exact: true }).click();
  await expect(board.page.getByRole("menuitemradio", { checked: true })).toHaveAccessibleName("Arrow");
});

test("End head from the quick bar: a line gets a filled triangle", async ({ board }) => {
  const c = await connector(board, 200, 300, 500, 300, "l");
  await select(board, 350, 300);
  await fromQuickBar(board, "End", "Triangle");
  expect(await at(board, c.id)).toMatchObject({ endHead: "triangle" });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(492, 300, 0)).toBeGreaterThan(100);
});

test("A connector and a rectangle: the quick bar has no heads or route", async ({ board }) => {
  await rect(board, 600, 200, 800, 300);
  await connector(board, 200, 400, 500, 400);
  await board.press("v");
  await board.press("Control+a");
  const names = await buttons(board.quickBar());
  expect(names).toEqual(expect.arrayContaining(["Black", "Medium", "Delete"]));
  for (const name of ["Start", "Route", "End"]) expect(names).not.toContain(name);
});

test("Bend a straight arrow: dragged 80 pixels aside, its handle makes a curve through that point", async ({ board }) => {
  const c = await connector(board, 300, 500, 700, 500);
  await select(board, 400, 500);
  expect(await board.selectionPixels(500, 500, 4)).toBeGreaterThan(5);
  await board.drag([[500, 500], [500, 580]]);
  expect(await at(board, c.id)).toMatchObject({ route: "curve", bend: 80, x1: 300, x2: 700 });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(500, 580, 2)).toBeGreaterThan(100);
  expect(await board.ink(500, 500, 2)).toBe(0);
});

test("Move the middle of an elbow: dragged 50 pixels right, the middle segment moves and the ends stay", async ({ board }) => {
  await board.press("a");
  await board.style("Elbow").click();
  const c = await connector(board, 200, 200, 600, 400);
  await select(board, 300, 200);
  await board.drag([[400, 300], [450, 300]]);
  expect(await at(board, c.id)).toMatchObject({ route: "elbow", bend: 50, x1: 200, y1: 200, x2: 600, y2: 400 });
  await board.press("Escape");
  await board.frame();
  expect(await board.ink(450, 300)).toBeGreaterThan(100);
  expect(await board.ink(400, 300, 2)).toBe(0);
});

test("Undo a bend: Ctrl+Z makes the arrow straight again", async ({ board }) => {
  const c = await connector(board, 300, 500, 700, 500);
  await select(board, 400, 500);
  await board.drag([[500, 500], [500, 580]]);
  expect(await at(board, c.id)).toMatchObject({ route: "curve" });
  await board.press("Control+z");
  const back = await at(board, c.id);
  expect(back).not.toHaveProperty("route");
  expect(back).not.toHaveProperty("bend");
});
