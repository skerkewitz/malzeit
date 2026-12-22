// Ticking the boxes of a checklist in a Markdown note (sticky-notes spec, "Ticking a box";
// ADR-6HX080GS), alone and with two people in a room.
import { Board, expect as expectAlone, test as alone } from "./fixtures";
import { MindmapPage, TRIP } from "./mindmaps";
import { expect, test, type People, type Person } from "./room";

interface Placed {
  x: number;
  top: number;
  layout: { lines: { top: number; height: number; size: number; marker?: { kind: string; x: number; line?: number } }[] };
}

const LIST = "- [ ] slides\n- [ ] room";

/** Places a note centred on (400, 400), writes `text` in it, picks Select and clears the
 * selection; returns the note's id. */
async function note(board: Board, text: string): Promise<string> {
  await board.press("n");
  await board.click(400, 400);
  for (const [i, line] of text.split("\n").entries()) {
    if (i) await board.page.keyboard.press("Shift+Enter");
    await board.page.keyboard.type(line);
  }
  await board.press("Escape");
  await board.press("v");
  return (await board.objects())[0]!.id;
}

/** Where the box on line `line` of the note's text is on the page. */
async function boxPoint(board: Board, id: string, line: number): Promise<[number, number]> {
  const { x, top, layout } = (await board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed | null } }).malzeit.formattedText(id), id))!;
  const at = layout.lines.find((l) => l.marker?.kind === "check" && l.marker.line === line)!;
  const view = await board.view();
  return [(x + at.marker!.x + 0.45 * at.size - view.x) * view.zoom, (top + at.top + at.height / 2 - view.y) * view.zoom];
}

async function tick(board: Board, id: string, line: number): Promise<void> {
  const at = await boxPoint(board, id, line);
  await board.page.keyboard.down("Control");
  await board.click(...at);
  await board.page.keyboard.up("Control");
}

const textOf = async (board: Board) => (await board.objects())[0]?.text;

alone("Tick a box; Untick a box; Undo a tick: Ctrl+click turns it round and the selection stays", async ({ board }) => {
  const id = await note(board, LIST);
  expectAlone(await board.selection()).toEqual([]);
  await tick(board, id, 0);
  expectAlone(await textOf(board)).toBe("- [x] slides\n- [ ] room");
  // A second click at once is a double-click for the browser: it unticks and does not open the note.
  await tick(board, id, 0);
  expectAlone(await textOf(board)).toBe(LIST);
  await expectAlone(board.noteField()).toHaveCount(0);
  expectAlone(await board.selection()).toEqual([]);
  await tick(board, id, 1);
  await board.press("Control+z");
  expectAlone(await textOf(board)).toBe(LIST);
  await board.press("Control+y");
  expectAlone(await textOf(board)).toBe("- [ ] slides\n- [x] room");
});

alone("A click on a box selects the note: the box stays empty", async ({ board }) => {
  const id = await note(board, LIST);
  await board.click(...(await boxPoint(board, id, 0)));
  expectAlone(await board.selection()).toEqual([id]);
  expectAlone(await textOf(board)).toBe(LIST);
});

alone("A box in a locked note: Ctrl+click leaves it empty", async ({ board }) => {
  const id = await note(board, LIST);
  await board.click(480, 480);
  await board.press("Control+Shift+l");
  await tick(board, id, 0);
  expectAlone(await textOf(board)).toBe(LIST);
  // Unlocked, the same click ticks it.
  await board.click(480, 480);
  await board.press("Control+Shift+l");
  await tick(board, id, 0);
  expectAlone(await textOf(board)).toBe("- [x] slides\n- [ ] room");
});

alone("The tooltip of a box: a hand, and what the click does", async ({ board, page }) => {
  const id = await note(board, "- [ ] slides\n- [x] room");
  const cursor = () => page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]!).cursor);
  const tip = page.getByRole("tooltip");
  await page.mouse.move(...(await boxPoint(board, id, 0)));
  await expectAlone.poll(cursor).toBe("pointer");
  await expectAlone(tip.locator(".ui-tooltip-name")).toHaveText("Tick");
  await expectAlone(tip.locator(".ui-tooltip-key")).toHaveText(/Ctrl\+click|⌘click/);
  await page.mouse.move(...(await boxPoint(board, id, 1)));
  await expectAlone(tip.locator(".ui-tooltip-name")).toHaveText("Untick");
  await page.mouse.move(480, 480);
  await expectAlone(tip).toBeHidden();
  await expectAlone.poll(cursor).toBe("move");
});

alone("ticks and mind map edits are undone and redone in turn, also with the mind map editor open", { tag: "@regression" }, async ({ board }) => {
  const id = await note(board, LIST);
  const map = new MindmapPage(board);
  await tick(board, id, 0);
  await map.open(TRIP, 740, 560);
  await map.pick("Food");
  await board.press("Enter");
  await board.page.keyboard.type("Hotel");
  await board.press("Enter");
  const more = TRIP.replace("      Lunch\n", "      Lunch\n    Hotel\n");
  await map.expectSource(more);
  await board.press("Escape");
  await expectAlone(map.editor()).toHaveCount(0);
  await tick(board, id, 1);
  const seen = async () => [await textOf(board), await map.source()];
  const one = "- [x] slides\n- [ ] room";
  const both = "- [x] slides\n- [x] room";
  expectAlone(await seen()).toEqual([both, more]);
  await board.quickBar().getByRole("button", { name: "Edit mind map" }).click();
  await expectAlone(map.editor()).toBeFocused();
  for (const [key, want] of [["z", [one, more]], ["z", [one, TRIP]], ["y", [one, more]], ["y", [both, more]]] as const) {
    await board.press(`Control+${key}`);
    await expectAlone.poll(seen).toEqual(want);
    await expectAlone(map.editor()).toBeVisible();
  }
});

/** Stefan shares a board with the checklist and Anna joins; both have Select. */
async function pair(people: People): Promise<{ stefan: Person; anna: Person; id: string }> {
  const stefan = await people.open("Stefan");
  const id = await note(stefan, LIST);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await anna.press("v");
  return { stefan, anna, id };
}

/** Holds back what `person` sends until the returned function is called; what the room sends them
 * still arrives. */
async function held(person: Person): Promise<() => void> {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await person.page.route("**/api/rooms/**", async (route) => {
    if (route.request().method() === "POST") await gate;
    await route.continue();
  });
  return release;
}

test("Two people tick different boxes: both ticks stay when they cross", async ({ people }) => {
  const { stefan, anna, id } = await pair(people);
  const release = await held(anna);
  await tick(anna, id, 0);
  await tick(stefan, id, 1);
  await expect.poll(() => textOf(anna)).toBe("- [x] slides\n- [x] room");
  release();
  await expect.poll(() => textOf(stefan)).toBe("- [x] slides\n- [x] room");
  await anna.synced();
  expect(await textOf(anna)).toBe("- [x] slides\n- [x] room");
});

test("The line is gone: the tick does nothing and the other text stays", async ({ people }) => {
  const { stefan, anna, id } = await pair(people);
  const release = await held(anna);
  await tick(anna, id, 0);
  await stefan.page.mouse.dblclick(480, 480);
  await stefan.noteField().fill("- [ ] room");
  await stefan.press("Escape");
  await expect.poll(() => textOf(anna)).toBe("- [ ] room");
  release();
  await anna.synced();
  expect(await textOf(anna)).toBe("- [ ] room");
  await stefan.synced();
  await expect.poll(() => textOf(stefan)).toBe("- [ ] room");
});

test("Undo a tick after a colleague's tick: only the own box changes", async ({ people }) => {
  const { stefan, anna, id } = await pair(people);
  await tick(anna, id, 0);
  await expect.poll(() => textOf(stefan)).toBe("- [x] slides\n- [ ] room");
  await tick(stefan, id, 1);
  await expect.poll(() => textOf(anna)).toBe("- [x] slides\n- [x] room");
  await anna.press("Control+z");
  await expect.poll(() => textOf(stefan)).toBe("- [ ] slides\n- [x] room");
  expect(await textOf(anna)).toBe("- [ ] slides\n- [x] room");
});
