// The hierarchy panel (hierarchy, page-layout, undo-history and giving-up specs; issue #337). In a room: hierarchy-room.spec.ts.
import type { Locator, Page } from "@playwright/test";
import type { BoardObject } from "../src/engine/types";
import { panel as searchPanel } from "./find";
import { type Board, expect, test, toolbar } from "./fixtures";
import { dragRow, frame, list, marked, names, note, open, opener, panel, pins, rect, row, rows, says, show, unfold } from "./hierarchies";
import { leaveZen, zen } from "./zen";

const byId = async (board: Board, id: string) => (await board.objects()).find((o) => o.id === id) as unknown as { x: number; y: number; w: number; h: number; frame?: string; groups?: string[] } | undefined;

/** Two frames beside each other, two notes in the first and one beside them, and one far to the left, which the docked panel covers
 * instead of these. */
const PLAIN: BoardObject[] = [frame("Left", 0, 0, 400, 400), frame("Right", 500, 0, 400, 400), note("one", 40, 40, { frame: "Left" }), note("two", 200, 40, { frame: "Left" }), note("out", 1000, 40), note("edge", -600, 40)];
/** A frame with forty shapes and an inner frame, and frames after it. */
const LONG: BoardObject[] = [
  frame("Last", 3000, 0, 400, 400),
  frame("Outer", 0, 0, 1200, 1400),
  frame("Inner", 40, 1000, 1000, 300, { frame: "Outer" }),
  ...Array.from({ length: 24 }, (_, i) => rect(`in ${i}`, 60 + (i % 8) * 110, 1010 + Math.floor(i / 8) * 80, { frame: "Inner" })),
];

const overlap = async (a: Locator, b: Locator) => {
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  return p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
};

/** Where the canvas point (x, y) is on the page. */
const onPage = async (board: Board, x: number, y: number): Promise<[number, number]> => {
  const v = await board.view();
  return [(x - v.x) * v.zoom, (y - v.y) * v.zoom];
};
const middleOf = async (board: Board, id: string) => {
  const o = (await byId(board, id))!;
  return onPage(board, o.x + o.w / 2, o.y + o.h / 2);
};
const setFloating = (page: Page) => panel(page).getByRole("button", { name: "Floating" }).click();

test.beforeEach(({ page }) => page.setViewportSize({ width: 1400, height: 900 }));

test("Open and close: the button and the panel take turns", async ({ page }) => {
  await page.goto("/?test");
  await expect(panel(page)).toHaveCount(0);
  await opener(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(opener(page)).toHaveCount(0);
  await panel(page).getByRole("button", { name: "Close the hierarchy" }).click();
  await expect(panel(page)).toHaveCount(0);
  await opener(page).click();
  await expect(panel(page)).toBeVisible();
  await page.reload();
  await expect(opener(page)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
});

test("The floating panel after a reload: its version and place are kept", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await setFloating(page);
  const grip = (await panel(page).locator(".ui-grip").boundingBox())!;
  await page.mouse.move(grip.x + 5, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x + 305, grip.y + 108, { steps: 3 });
  await page.mouse.up();
  const at = await panel(page).boundingBox();
  await panel(page).getByRole("button", { name: "Close the hierarchy" }).click();
  await page.reload();
  await expect(panel(page)).toHaveCount(0);
  await show(page);
  expect(await panel(page).boundingBox()).toEqual(at);
});

test("Frames in frames: each one level below what it is in, with its short ID", async ({ board, page }) => {
  await open(board, [frame("Payment", 0, 0, 600, 600), frame("Refunds", 40, 40, 400, 400, { frame: "Payment" }), note("12345678-note", 60, 60, { frame: "Refunds", text: "Ask first\nthen pay" }), rect("abcdefgh-rect", 200, 200, { frame: "Refunds", text: undefined })].map((o) => JSON.parse(JSON.stringify(o)) as BoardObject));
  await show(page);
  await expect(rows(page)).toHaveCount(1);
  await unfold(page, "Payment");
  await unfold(page, "Refunds");
  expect(await names(page)).toEqual(["Payment", "Refunds", "Rectangle", "Ask first"]);
  await expect(row(page, "Refunds")).toHaveAttribute("aria-level", "2");
  await expect(row(page, "Ask first")).toHaveAttribute("aria-level", "3");
  await expect(row(page, "Ask first")).toContainText("12345678");
  await expect(row(page, "Rectangle")).toContainText("abcdefgh");
  expect(await board.tip(row(page, "Rectangle").locator(".id"))).toContain("abcdefgh-rect");
});

test("A group and a locked object: its number, and a lock", async ({ board, page }) => {
  await open(board, [...["a", "b", "c"].map((id, i) => rect(id, i * 150, 0, { groups: ["g"] })), note("fixed", 0, 200, { locked: true })]);
  await show(page);
  await expect(row(page, "Group")).toContainText("3 objects");
  // The icon of its type and the lock.
  await expect(row(page, "fixed").locator(":scope > svg")).toHaveCount(2);
  await unfold(page, "Group");
  await expect(row(page, "a").locator(":scope > svg")).toHaveCount(1);
});

const SEVENTY = Array.from({ length: 70 }, (_, i) => rect(`r${i}`, (i % 10) * 120, Math.floor(i / 10) * 80));

test("Many objects beside frames: one row that unfolds", async ({ board, page }) => {
  await open(board, [...SEVENTY, frame("A", 0, 700, 300, 300), frame("B", 400, 700, 300, 300)]);
  await show(page);
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).first()).toContainText("70 entries");
  await rows(page).first().getByRole("button", { name: "Unfold" }).click();
  await expect(row(page, "r69")).toHaveAttribute("aria-level", "2");
});

test("A board without frames: each object has its row", async ({ board, page }) => {
  await open(board, SEVENTY);
  await show(page);
  await expect(row(page, "r69")).toBeVisible();
  expect(await list(page).evaluate((e) => e.scrollHeight)).toBe(70 * 38);
  await list(page).evaluate((e) => (e.scrollTop = e.scrollHeight));
  await expect(row(page, "r0")).toBeVisible();
});

test("Scrolled inside a frame in a frame; Click a row that stays: both frames stay, and a click goes to one", async ({ board, page }) => {
  await open(board, LONG);
  await show(page);
  await unfold(page, "Outer");
  await unfold(page, "Inner");
  await expect(pins(page)).toHaveCount(0);
  await page.setViewportSize({ width: 1400, height: 600 });
  await list(page).evaluate((e) => (e.scrollTop = 38 * 6 + 10));
  await expect(pins(page).locator(".label")).toHaveText(["Outer", "Inner"]);
  const at = await Promise.all([0, 1].map(async (i) => (await pins(page).nth(i).boundingBox())!.y));
  expect(at[1] - at[0]).toBe(38);
  await pins(page).nth(1).locator(".label").click();
  expect(await board.selection()).toEqual(["Inner"]);
  await expect(marked(page)).toContainText("Inner");
  await expect(marked(page)).toBeInViewport({ ratio: 1 });
  await expect(pins(page).locator(".label")).not.toContainText(["Inner"]);
});

test("Drop on a row that stays: it goes into that frame", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, LONG);
  await show(page);
  await unfold(page, "Outer");
  await unfold(page, "Inner");
  await page.setViewportSize({ width: 1400, height: 600 });
  await list(page).evaluate((e) => (e.scrollTop = 38 * 6 + 10));
  await expect(pins(page)).toHaveCount(2);
  const [from, pin] = [(await row(page, "in 14").boundingBox())!, (await pins(page).first().boundingBox())!];
  await page.mouse.move(from.x + 90, from.y + 14);
  await page.mouse.down();
  await page.mouse.move(pin.x + 90, pin.y + 12);
  await page.mouse.move(pin.x + 90, pin.y + 18);
  await expect(says(page)).toHaveText("Into Outer");
  await page.mouse.up();
  await expect.poll(async () => (await byId(board, "in 14"))!.frame).toBe("Outer");
});

test("Click an object far away; Click an object in view: only what is not in sight moves the view", async ({ board, page }) => {
  await open(board, [note("here", 0, 0), note("there", 300, 0)]);
  await show(page);
  const before = await board.view();
  await row(page, "there").click();
  expect(await board.selection()).toEqual(["there"]);
  expect(await board.view()).toEqual(before);
  await page.keyboard.down("Space");
  await board.drag([[900, 800], [900, 80]]);
  await page.keyboard.up("Space");
  expect((await middleOf(board, "here"))[1]).toBeLessThan(0);
  await row(page, "here").click();
  expect(await board.selection()).toEqual(["here"]);
  const [x, y] = await middleOf(board, "here");
  const dock = (await panel(page).boundingBox())!;
  expect(x).toBeGreaterThan(dock.x + dock.width);
  expect(y).toBeGreaterThan(60);
  expect(y).toBeLessThan(840);
});

test("Select several rows: a click, Shift+click and Ctrl+click", async ({ board, page }) => {
  await open(board, ["d", "c", "b", "a"].map((id, i) => note(id, i * 150, 0)));
  await show(page);
  const before = await board.view();
  await row(page, "a").click();
  await row(page, "d").click({ modifiers: ["Shift"] });
  await expect(marked(page)).toHaveCount(4);
  await row(page, "b").click({ modifiers: ["ControlOrMeta"] });
  expect((await board.selection()).sort()).toEqual(["a", "c", "d"]);
  expect(await board.view()).toEqual(before);
});

test("Drag a selected object into another frame: the hierarchy goes along", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await board.click(...(await middleOf(board, "one")));
  await expect(marked(page)).toContainText("one");
  await board.drag([await middleOf(board, "one"), await onPage(board, 700, 300)]);
  expect((await byId(board, "one"))!.frame).toBe("Right");
  await expect(row(page, "Right")).toHaveAttribute("aria-expanded", "true");
  await expect(marked(page)).toContainText("one");
  await expect(marked(page)).toBeInViewport();
  const at = (await names(page)).indexOf("one");
  expect((await names(page))[at - 1]).toBe("Right");
});

test("Select the same object again: its row is in sight again", async ({ board, page }) => {
  await open(board, SEVENTY);
  await show(page);
  await board.click(...(await middleOf(board, "r5")));
  await expect(marked(page)).toContainText("r5");
  await list(page).evaluate((e) => (e.scrollTop = 0));
  await expect(marked(page)).toHaveCount(0);
  await board.press("Escape");
  expect(await board.selection()).toEqual([]);
  await board.click(...(await middleOf(board, "r5")));
  await expect(marked(page)).toContainText("r5");
  await expect(marked(page)).toBeInViewport();
});

test("Into another frame; Into a frame: the words say it, the note lies free in the frame and moves along", async ({ board, page }) => {
  await open(board, [...PLAIN, note("there", 520, 20, { frame: "Right" })]);
  await show(page);
  await unfold(page, "Left");
  await dragRow(page, "one", "Right", 0.5, false);
  await expect(says(page)).toHaveText("Into Right");
  await expect(row(page, "Right")).toHaveClass(/into/);
  await page.mouse.up();
  await expect.poll(async () => (await byId(board, "one"))!.frame).toBe("Right");
  expect(await board.selection()).toEqual(["one"]);
  const [one, there] = [(await byId(board, "one"))!, (await byId(board, "there"))!];
  expect(one.x).toBeGreaterThanOrEqual(500);
  expect(one.x + one.w).toBeLessThanOrEqual(900);
  expect(one.x + one.w <= there.x || there.x + there.w <= one.x || one.y + one.h <= there.y || there.y + there.h <= one.y).toBe(true);
  // By its title.
  const [x, y] = await onPage(board, 500, 0);
  await board.drag([[x + 12, y - 8], [x + 52, y + 52]]);
  const [right, after] = [(await byId(board, "Right"))!, (await byId(board, "one"))!];
  expect(right.x).not.toBe(500);
  expect([after.x - one.x, after.y - one.y]).toEqual([right.x - 500, right.y]);
});

test("Out of all frames: the note lies beside them", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await unfold(page, "Left");
  await dragRow(page, "one", "out", 0.1);
  await expect.poll(async () => (await byId(board, "one"))!.frame).toBeUndefined();
  const one = (await byId(board, "one"))!;
  for (const f of ["Left", "Right"]) {
    const { x, y, w, h } = (await byId(board, f))!;
    expect(one.x + one.w <= x || one.x >= x + w || one.y + one.h <= y || one.y >= y + h).toBe(true);
  }
  // Moving its old frame leaves it. Without its quick bar, which can lie over the frame's title.
  await board.press("Escape");
  const [x, y] = await onPage(board, 0, 0);
  await board.drag([[x + 12, y - 8], [x + 40, y + 40]]);
  expect((await byId(board, "Left"))!.y).not.toBe(0);
  expect(await byId(board, "one")).toMatchObject({ x: one.x, y: one.y });
});

test("Into a group: it stays where it is and is picked with the group", async ({ board, page }) => {
  await open(board, [rect("a", 0, 0, { groups: ["g"] }), rect("b", 150, 0, { groups: ["g"] }), rect("lone", 300, 200)]);
  await show(page);
  await dragRow(page, "lone", "Group", 0.5);
  await expect.poll(async () => (await byId(board, "lone"))!.groups).toEqual(["g"]);
  expect(await byId(board, "lone")).toMatchObject({ x: 300, y: 200 });
  await board.press("Escape");
  await board.press("Escape");
  await board.click(...(await middleOf(board, "a")));
  expect((await board.selection()).sort()).toEqual(["a", "b", "lone"]);
});

test("In front of another object: the row above covers the other", async ({ board, page }) => {
  await open(board, [rect("low", 0, 0, { fill: "#ff0000", text: "low" }), rect("high", 50, 30, { fill: "#00ff00", text: "high" })]);
  await show(page);
  expect(await names(page)).toEqual(["high", "low"]);
  await dragRow(page, "low", "high", 0.1);
  await expect.poll(() => names(page)).toEqual(["low", "high"]);
  await board.press("Escape");
  await board.frame();
  expect(await board.colorAt(...(await onPage(board, 90, 38)), 1)).toBe("#ff0000");
});

test("Between two frames: behind the upper and in front of the lower", async ({ board, page }) => {
  await open(board, [frame("Lower", 0, 0, 300, 300), frame("Upper", 200, 0, 300, 300), rect("thing", 600, 100)]);
  await show(page);
  expect(await names(page)).toEqual(["thing", "Upper", "Lower"]);
  await dragRow(page, "thing", "Lower", 0.1);
  await expect.poll(() => names(page)).toEqual(["Upper", "thing", "Lower"]);
  expect(await board.ids()).toEqual(["Lower", "thing", "Upper"]);
});

test("A frame into itself; A connected arrow: the words say why, and nothing changes", async ({ board, page }) => {
  await open(board, [
    frame("Outer", 0, 0, 600, 400),
    frame("Inner", 40, 40, 300, 300, { frame: "Outer" }),
    frame("Other", 700, 0, 400, 400),
    rect("box", 420, 100, { frame: "Outer" }),
    { id: "arrow", type: "connector", x1: 470, y1: 160, x2: 470, y2: 300, start: { id: "box", fx: 0.5, fy: 1 }, endHead: "arrow", color: "#1e1e1e", width: 2, text: "goes", frame: "Outer" } as BoardObject,
  ]);
  await show(page);
  await unfold(page, "Outer");
  const before = await board.objects();
  await dragRow(page, "Outer", "Inner", 0.5, false);
  await expect(says(page)).toHaveText("It cannot go into itself");
  await page.mouse.up();
  await dragRow(page, "goes", "Other", 0.5, false);
  await expect(says(page)).toHaveText("A connected line stays with what it connects");
  await page.mouse.up();
  await expect(says(page)).toHaveCount(0);
  expect(await board.objects()).toEqual(before);
});

test("An arrow follows a shape that a drop moved", { tag: "@regression" }, async ({ board, page }) => {
  await open(board, [...PLAIN, { id: "arrow", type: "connector", x1: 300, y1: 90, x2: 1000, y2: 90, start: { id: "two", fx: 1, fy: 0.5 }, end: { id: "out", fx: 0, fy: 0.5 }, endHead: "arrow", color: "#1e1e1e", width: 2 } as BoardObject]);
  await show(page);
  await unfold(page, "Left");
  await dragRow(page, "two", "Right", 0.5);
  await expect.poll(async () => (await byId(board, "two"))!.frame).toBe("Right");
  const arrow = (await board.objects()).find((o) => o.id === "arrow")!;
  const two = (await byId(board, "two"))!;
  expect(Number(arrow.x1)).toBeGreaterThanOrEqual(two.x + two.w - 1);
  expect(Number(arrow.x1)).toBeLessThanOrEqual(two.x + two.w + 20);
});

test("Undo a drop in the hierarchy: both notes are back with one step", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await unfold(page, "Left");
  const before = await board.objects();
  await row(page, "one").click();
  await row(page, "two").click({ modifiers: ["ControlOrMeta"] });
  await dragRow(page, "two", "Right", 0.5);
  await expect.poll(async () => [(await byId(board, "one"))!.frame, (await byId(board, "two"))!.frame]).toEqual(["Right", "Right"]);
  await board.press("Control+z");
  expect(await board.objects()).toEqual(before);
});

test("Escape while a row is dragged: nothing changes and the panel stays", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await unfold(page, "Left");
  await row(page, "two").click();
  const before = await board.objects();
  await dragRow(page, "one", "Right", 0.5, false);
  await expect(says(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(says(page)).toHaveCount(0);
  await page.mouse.up();
  expect(await board.objects()).toEqual(before);
  expect(await board.selection()).toEqual(["two"]);
  await expect(panel(page)).toBeVisible();
});

test("The docked panel and the controls: it overlaps none of them, also with the search open", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  const others = [page.getByRole("button", { name: "Main menu" }), toolbar(page), page.getByRole("group", { name: "History" }), page.getByRole("button", { name: "Zen Mode" })];
  for (const other of others) expect(await overlap(panel(page), other)).toBe(false);
  await board.press("Control+f");
  await expect(searchPanel(page)).toBeVisible();
  for (const other of [...others, searchPanel(page)]) await expect.poll(() => overlap(panel(page), other)).toBe(false);
});

test("The floating panel in a smaller window: it stays on the board", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await setFloating(page);
  const grip = (await panel(page).locator(".ui-grip").boundingBox())!;
  await page.mouse.move(grip.x + 5, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(1390, 300, { steps: 3 });
  await page.mouse.up();
  await page.setViewportSize({ width: 900, height: 500 });
  const stage = (await page.locator(".board").boundingBox())!;
  await expect.poll(async () => {
    const at = (await panel(page).boundingBox())!;
    return at.x >= 0 && at.y >= 0 && at.x + at.width <= stage.width && at.y + at.height <= stage.height;
  }).toBe(true);
});

test("The hierarchy and Zen Mode: gone in it, back after it", async ({ board, page }) => {
  await open(board, PLAIN);
  await show(page);
  await unfold(page, "Left");
  await zen(board);
  await expect(panel(page)).toHaveCount(0);
  await expect(opener(page)).toHaveCount(0);
  await leaveZen(page).click();
  await expect(row(page, "one")).toBeVisible();
});

test("The quick bar beside the docked panel: it does not overlap it", async ({ board, page }) => {
  await open(board, [rect("near", 0, 0), rect("far", 900, 500)]);
  await show(page);
  // Pans until the shape is right beside the panel.
  const dock = (await panel(page).boundingBox())!;
  const [x] = await onPage(board, 0, 0);
  await page.keyboard.down("Space");
  await board.drag([[700, 450], [700 + dock.x + dock.width + 10 - x, 450]]);
  await page.keyboard.up("Space");
  await board.click(...(await middleOf(board, "near")));
  await expect(board.quickBar()).toBeVisible();
  await expect.poll(() => overlap(panel(page), board.quickBar())).toBe(false);
});
