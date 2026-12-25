// drawing-style, "The width control" and "A width is one change"; quick-bar and inspector on the
// width and the text size.
import type { Locator } from "@playwright/test";
import { type Board, expect, test } from "./fixtures";

const STOPS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24];

/** A rectangle from (200, 300) to (400, 400), selected with the Select tool; its id. */
async function rect(board: Board): Promise<string> {
  await board.press("r");
  await board.page.keyboard.down("Control");
  await board.drag([[200, 300], [400, 400]]);
  await board.page.keyboard.up("Control");
  await board.press("v");
  await board.click(200, 350);
  return (await board.ids()).at(-1)!;
}

/** The track in the popup of Stroke, unless `within` says where else. */
const track = async (board: Board, within?: Locator) => (within ?? (await board.open("Stroke"))).getByRole("slider", { name: "Width" });

/** Where stop `i` of the track is on the page, or a place between stops for a fraction. */
async function stop(board: Board, i: number, within?: Locator): Promise<[number, number]> {
  const box = (await (await track(board, within)).boundingBox())!;
  return [box.x + 8 + ((box.width - 16) * i) / (STOPS.length - 1), box.y + box.height / 2];
}

async function widthOf(board: Board, id: string): Promise<number> {
  return (await board.objects()).find((o) => o.id === id)!.width as number;
}

test("Click a stop: the last one makes the rectangle 24 wide", async ({ board }) => {
  const id = await rect(board);
  await board.click(...(await stop(board, 9)));
  expect(await widthOf(board, id)).toBe(24);
  await expect(await board.widthField()).toHaveValue("24");
});

test("Drag with Ctrl: the width lies between two stops, in tenths", async ({ board, page }) => {
  const id = await rect(board);
  await page.keyboard.down("Control");
  await board.drag([await stop(board, 3), await stop(board, 3.5)]);
  await page.keyboard.up("Control");
  const w = await widthOf(board, id);
  expect(w).toBeGreaterThan(3);
  expect(w).toBeLessThan(4);
  expect(Math.round(w * 10)).toBe(w * 10);
});

test("The wheel: two turns up go two stops, and the board does not zoom", async ({ board, page }) => {
  const id = await rect(board);
  const view = await board.view();
  await page.mouse.move(...(await stop(board, 3)));
  await page.mouse.wheel(0, -100);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => widthOf(board, id)).toBe(6);
  expect(await board.view()).toEqual(view);
  await board.press("Control+z");
  expect(await widthOf(board, id)).toBe(3);
});

/** The width control in the inspector, or in the quick bar's menu, which this opens. */
async function control(board: Board, place: "inspector" | "quick bar"): Promise<Locator> {
  if (place === "inspector") return board.open("Stroke");
  await board.quickBar().getByRole("button", { name: "Width" }).click();
  return board.page.getByRole("dialog", { name: "Line width" });
}

for (const place of ["inspector", "quick bar"] as const) {
  for (const by of ["wheel", "arrow key"] as const) {
    test(`A press right after the ${by} in the ${place}: the width goes to the shape it was shown on, whatever is pressed`, { tag: "@regression" }, async ({ board, page }) => {
      const id = await rect(board);
      await board.press("r");
      await page.keyboard.down("Control");
      await board.drag([[200, 500], [400, 600]]);
      await page.keyboard.up("Control");
      const other = (await board.ids()).at(-1)!;
      await board.press("v");
      const presses: [name: string, act: () => Promise<void>][] = [
        ["click on the empty board", () => page.mouse.click(700, 650)],
        ["click on another shape", () => page.mouse.click(200, 550)],
        ["drag over the empty board", () => page.mouse.move(700, 600).then(() => page.mouse.down())],
        ["drag of another shape", () => page.mouse.move(200, 550).then(() => page.mouse.down())],
        ["drag of the shape itself", () => page.mouse.move(200, 350).then(() => page.mouse.down())],
        ["Escape", () => page.keyboard.press("Escape")],
      ];
      for (const [name, act] of presses) {
        await board.deselect();
        await board.press("Escape");
        await board.click(200, 350);
        expect(await board.selection(), name).toEqual([id]);
        const within = await control(board, place);
        if (by === "wheel") {
          await page.mouse.move(...(await stop(board, 3, within)));
          await page.mouse.wheel(0, -100);
        } else {
          await (await track(board, within)).focus();
          await page.keyboard.press("ArrowRight");
        }
        await expect(within.getByRole("spinbutton", { name: "Exact width" }), name).toHaveValue("4");
        // At once: the control waits 0.4 seconds for more.
        await act();
        expect(await widthOf(board, id), name).toBe(4);
        await page.mouse.up();
        expect(await widthOf(board, other), name).toBe(3);
        // What was dragged and the width, each a change of its own.
        for (let i = 0; i < 3 && (await widthOf(board, id)) !== 3; i++) await board.press("Control+z");
        expect(await widthOf(board, id), name).toBe(3);
      }
    });
  }
}

test("Another tool right after an arrow key on the width: the pen has it, the highlighter does not", { tag: "@regression" }, async ({ board, page }) => {
  await (await track(board)).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("h");
  expect(await board.tip(board.button("Pen"))).toBe("Pen [P] Black, width 4");
  expect(await board.tip(board.button("Highlighter"))).toBe("Highlighter [H] Yellow, width 30");
});

test("Drag with Shift: only every second stop and the last, also when Shift is pressed during the drag", async ({ board, page }) => {
  const id = await rect(board);
  await page.mouse.move(...(await stop(board, 3)));
  await page.mouse.down();
  await page.mouse.move(...(await stop(board, 5.2)), { steps: 3 });
  await expect(await board.widthField()).toHaveValue("6");
  await page.keyboard.down("Shift");
  await expect(await board.widthField()).toHaveValue("8");
  await page.keyboard.down("Control");
  await expect(await board.widthField()).toHaveValue("6.4");
  await page.keyboard.up("Control");
  await page.mouse.move(...(await stop(board, 9)), { steps: 3 });
  await expect(await board.widthField()).toHaveValue("24");
  await page.mouse.move(...(await stop(board, 2.2)), { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  expect(await widthOf(board, id)).toBe(2);
});

test("The wheel with Ctrl: one turn down takes 0.1 off, and neither the page nor the board zooms", async ({ board, page }) => {
  const id = await rect(board);
  const view = await board.view();
  // Whether the page took each turn of the wheel from the browser, which zooms with it otherwise.
  await page.evaluate(() => {
    const seen: boolean[] = [];
    Object.assign(window, { wheels: seen });
    // A task later, as a handler can keep the event from reaching the window's own listener.
    window.addEventListener("wheel", (e) => setTimeout(() => seen.push(e.defaultPrevented)), { capture: true, passive: true });
  });
  const wheels = () => page.evaluate(() => (window as unknown as { wheels: boolean[] }).wheels);
  await page.mouse.move(...(await stop(board, 3)));
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, 100);
  await expect.poll(() => widthOf(board, id)).toBe(2.9);
  // Beside the track, over the field, it changes nothing.
  await (await board.widthField()).hover();
  await page.mouse.wheel(0, 100);
  await expect.poll(wheels).toEqual([true, true]);
  await page.keyboard.up("Control");
  expect(await widthOf(board, id)).toBe(2.9);
  expect(await board.view()).toEqual(view);
});

test("The wheel with Shift: one turn up goes two stops", async ({ board, page }) => {
  const id = await rect(board);
  await page.mouse.move(...(await stop(board, 3)));
  await page.keyboard.down("Shift");
  await page.mouse.wheel(0, -100);
  await page.keyboard.up("Shift");
  await expect.poll(() => widthOf(board, id)).toBe(6);
});

test("The hint names the keys: the track's tooltip has Shift and Ctrl", async ({ board }) => {
  await rect(board);
  expect(await board.tip(await track(board))).toBe("Width Shift for two stops at a time, Ctrl for steps of 0.1");
});

test("Keys with Ctrl on macOS: Command does the same, and the selection stays where it is @regression", async ({ board, page }) => {
  const id = await rect(board);
  const { x, y } = (await board.objects()).find((o) => o.id === id)!;
  await (await track(board)).focus();
  await page.keyboard.press("Meta+ArrowRight");
  await page.keyboard.press("Control+ArrowUp");
  await expect.poll(() => widthOf(board, id)).toBe(3.2);
  expect((await board.objects()).find((o) => o.id === id)).toMatchObject({ x, y });
});

test("Keys: the right arrow goes a stop, with Shift two, and Ctrl with the left arrow 0.1 back", async ({ board, page }) => {
  await (await track(board)).focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(await board.widthField()).toHaveValue("6");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(await board.widthField()).toHaveValue("3");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Control+ArrowLeft");
  await expect(await board.widthField()).toHaveValue("3.9");
  // The keys are one change once they rest; the pen takes the width then.
  await expect.poll(() => board.tip(board.button("Pen"))).toBe("Pen [P] Black, width 3.9");
  await board.drag([[200, 500], [500, 500]]);
  expect((await board.objects())[0]).toMatchObject({ type: "stroke", width: 3.9 });
});

test("Type a width: 5 lies between the stops 4 and 6, and 80 is kept at 50", async ({ board }) => {
  const id = await rect(board);
  await board.width(5);
  expect(await widthOf(board, id)).toBe(5);
  const knob = (await (await track(board)).locator(".knob").boundingBox())!;
  const middle = knob.x + knob.width / 2;
  expect(middle).toBeGreaterThan((await stop(board, 4))[0] + 2);
  expect(middle).toBeLessThan((await stop(board, 5))[0] - 2);
  await board.width(80);
  expect(await widthOf(board, id)).toBe(50);
  await expect(await board.widthField()).toHaveValue("50");
});

test("A step beyond the stops: a width of 40 stays with a step up, and goes to 24 with one down", async ({ board, page }) => {
  const id = await rect(board);
  await board.width(40);
  await (await track(board)).focus();
  await page.keyboard.press("ArrowRight");
  await expect(await board.widthField()).toHaveValue("40");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => widthOf(board, id)).toBe(24);
});

test("The exact width shows in full, in the side panel and in the quick bar's menu @regression", async ({ board, page }) => {
  await rect(board);
  await board.quickBar().getByRole("button", { name: "Width" }).click();
  const popup = page.getByRole("dialog", { name: "Line width" });
  for (const open of [async () => popup, () => board.open("Stroke")]) {
    const place = await open();
    const field = place.getByRole("spinbutton", { name: "Exact width" });
    // 49.9 is the largest width with a decimal.
    for (const width of ["1.5", "12.5", "49.9", "50"]) {
      await field.fill(width);
      await field.press("Enter");
      await expect(field).toHaveValue(width);
      // The scroll width counts the text and the room the browser keeps for the number arrows.
      const { text, room } = await field.evaluate((e) => ({ text: e.scrollWidth, room: e.clientWidth }));
      expect(text, `${width} in ${room} pixels`).toBeLessThanOrEqual(room);
    }
    expect((await (await track(board, place)).boundingBox())!.width).toBeGreaterThan(100);
  }
});

test("One drag, one step: the rectangle shows the stops on the way, and Ctrl+Z takes back the drag", async ({ board, page }) => {
  const id = await rect(board);
  // The left side's line, 12 wide, reaches 5 pixels inside the rectangle; 3 wide it does not.
  expect(await board.ink(206, 350, 0)).toBe(0);
  await page.mouse.move(...(await stop(board, 3)));
  await page.mouse.down();
  await page.mouse.move(...(await stop(board, 5)), { steps: 4 });
  await board.frame();
  expect(await widthOf(board, id)).toBe(3);
  await page.mouse.move(...(await stop(board, 7)), { steps: 4 });
  await board.frame();
  expect(await board.ink(206, 350, 0)).toBeGreaterThan(100);
  await page.mouse.up();
  await board.frame();
  expect(await widthOf(board, id)).toBe(12);
  await board.press("Control+z");
  expect(await widthOf(board, id)).toBe(3);
  expect(await board.ink(206, 350, 0)).toBe(0);
});

test("Different widths: no knob and an empty field, and 4 goes to both", async ({ board }) => {
  await board.press("l");
  await board.drag([[200, 200], [500, 200]]);
  await rect(board);
  await board.width(6);
  await board.click(350, 200);
  await board.width(1.5);
  await board.press("Control+a");
  expect((await board.objects()).map((o) => o.width)).toEqual([1.5, 6]);
  await expect((await track(board)).locator(".knob")).toHaveCount(0);
  await expect(await board.widthField()).toHaveValue("");
  await board.width(4);
  expect((await board.objects()).map((o) => o.width)).toEqual([4, 4]);
});

test("The width from the bar: a stop picked in the quick bar, and the control open until Escape", async ({ board, page }) => {
  const id = await rect(board);
  await board.quickBar().getByRole("button", { name: "Width" }).click();
  const popup = page.getByRole("dialog", { name: "Line width" });
  await board.click(...(await stop(board, 5, popup)));
  expect(await widthOf(board, id)).toBe(6);
  await expect(popup).toBeVisible();
  await board.press("Escape");
  await expect(popup).toHaveCount(0);
  expect(await board.selection()).toEqual([id]);
});

/** A red text "API" at (400, 300), selected; its id. */
async function text(board: Board): Promise<string> {
  await (await board.style("Red")).click();
  await board.press("t");
  await board.click(400, 300);
  await board.page.keyboard.type("API");
  await board.press("Escape");
  await board.press("v");
  await board.press("Control+a");
  return (await board.ids())[0];
}

test("A text alone: the line colour red and Text size in the quick bar, no width", async ({ board }) => {
  await text(board);
  const bar = board.quickBar();
  expect(await board.tip(bar.getByRole("button", { name: "Line colour" }))).toBe("Line colour Red");
  await expect(bar.getByRole("button", { name: "Text size" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Width" })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Delete" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "More", exact: true })).toBeVisible();
});

test("The text tool active: colours and text sizes, 24 selected, and no width", async ({ board }) => {
  await board.press("t");
  await expect(await board.style("Black")).toHaveAttribute("aria-pressed", "true");
  await expect(await board.style("Text size 24")).toHaveAttribute("aria-pressed", "true");
  await expect(board.inspectorRow("Stroke")).toHaveCount(0);
});
