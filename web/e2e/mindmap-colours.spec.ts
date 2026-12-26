// The colours of a mind map in the inspector (inspector spec), and undoing them.
import { test as base, expect } from "./fixtures";
import { BY_DEPTH, front, MindmapPage, TRIP } from "./mindmaps";

const test = base.extend<{ map: MindmapPage }>({
  map: async ({ board }, use) => use(new MindmapPage(board)),
});

const DEEP = `${TRIP}\n        Seat`;
const names = (map: MindmapPage) => map.board.inspector().getByRole("button", { name: /^Colour of / }).evaluateAll((els) => els.map((el) => /^Colour of (.*): /.exec(el.getAttribute("aria-label")!)![1]));

test("Colours of a mind map by depth: the inspector lists the root and each level", async ({ map }) => {
  await map.insert(front(BY_DEPTH, DEEP));
  await expect(map.colourBy("By depth")).toHaveAttribute("aria-pressed", "true");
  expect(await names(map)).toEqual(["Root", "Level 1", "Level 2", "Level 3"]);
  await expect(map.colour("Root")).toContainText("#ffc078");
});

test("Change the colour of a level; A colour in the source: the level is dark with white text, and only that colour is written", async ({ map }) => {
  const settings = `title: Trip\n${BY_DEPTH}`;
  await map.open(front(settings, TRIP.replace("Lunch", "[Lunch]").replace("Train", "[Train]")));
  await map.tryColours("Level 2", ["#7048e8"]);
  await map.expectSource(front(`${settings}\n  themeVariables:\n    cScale2: '#7048e8'\n    cScaleLabel2: '#ffffff'`, TRIP.replace("Lunch", "[Lunch]").replace("Train", "[Train]")));
  for (const label of ["Lunch", "Train"]) {
    await expect.poll(() => map.fill(label)).toBe("#7048e8");
    const { cx, cy } = await map.box(label);
    expect(await map.brightest(cx, cy, 12)).toBeGreaterThan(240);
  }
  // The mind map editor stayed open.
  await expect(map.editor()).toBeVisible();
});

test("Colours by branch: each main branch has one colour with all below it, listed by its name", async ({ map }) => {
  const boxed = "mindmap\n  root((Trip))\n    [Food]\n      [Lunch]\n    [Travel]\n      [Train]";
  await map.open(boxed);
  await map.plain();
  await expect(map.colourBy("Off")).toHaveAttribute("aria-pressed", "true");
  expect(await names(map)).toEqual([]);
  await map.colourBy("By branch").click();
  await map.expectSource(front(BY_DEPTH.replace("depth", "branch"), boxed));
  expect(await names(map)).toEqual(["Root", "Food", "Travel"]);
  await expect.poll(() => map.fill("Food")).toBe("#a5d8ff");
  expect(await map.fill("Lunch")).toBe("#a5d8ff");
  expect(await map.fill("Travel")).toBe("#b2f2bb");
  expect(await map.fill("Train")).toBe("#b2f2bb");
});

test("Colours off and on again: Off takes them out of the source, By depth brings the user's own back", async ({ map }) => {
  await map.insert(front(BY_DEPTH, TRIP));
  await map.plain();
  await map.tryColours("Level 1", ["#ff8787"]);
  const own = front(`${BY_DEPTH}\n  themeVariables:\n    cScale1: '#ff8787'`, TRIP);
  await map.expectSource(own);
  await map.colourBy("Off").click();
  await map.expectSource(TRIP);
  await map.colourBy("By depth").click();
  await map.expectSource(own);
});

test("Reset the colours: the source's own colours go, its other settings stay", async ({ map }) => {
  const settings = "title: Trip\nconfig:\n  mindmap:\n    colorBy: depth\n    padding: 20";
  await map.insert(front(`${settings}\n  themeVariables:\n    git0: teal`, TRIP));
  await expect(map.colour("Root")).toContainText("#008080");
  await map.board.inspector().getByRole("button", { name: "Reset colours" }).click();
  await map.expectSource(front(settings, TRIP));
  await expect(map.colour("Root")).toContainText("#ffc078");
  await expect(map.board.inspector().getByRole("button", { name: "Reset colours" })).toHaveCount(0);
});

test("Undo a colour: several colours tried in the picker are one step", async ({ board, map }) => {
  const before = front(BY_DEPTH, TRIP);
  await map.insert(before);
  await map.tryColours("Level 1", ["#111111", "#5f3dc4", "#ff8787"]);
  await expect.poll(() => map.source()).toContain("cScale1: '#ff8787'");
  await board.history("Undo").click();
  await map.expectSource(before);
  await expect(map.colour("Level 1")).toContainText("#a5d8ff");
});

test("colours chosen while a name is written confirm the name first, and settings in braces are left alone", { tag: "@regression" }, async ({ board, map, page }) => {
  await map.open();
  await map.pick("Food");
  await page.keyboard.type("Meals");
  await map.colourBy("By depth").click();
  await map.expectSource(front(BY_DEPTH, TRIP.replace("Food", "Meals")));
  // The keys are the map's again.
  await board.press("Delete");
  await map.expectSource(front(BY_DEPTH, "mindmap\n  root((Trip))\n    Travel\n      Train"));
  await board.press("Escape");
  await board.press("Delete");
  await map.insert(front("config: {mindmap: {colorBy: depth}}", TRIP));
  await expect(map.colourBy("By depth")).toBeDisabled();
  await expect(map.board.inspector()).toContainText("in braces");
});

test("@regression A long name of a branch is cut off and does not make the inspector scroll sideways", async ({ map }) => {
  const long = "A branch with a name that is far too long";
  await map.insert(front(BY_DEPTH.replace("depth", "branch"), `mindmap\n  root((Trip))\n    ${long}\n    Travel`));
  const row = map.colour(long);
  await row.click();
  await expect(map.board.popup(`Colour of ${long}`)).toBeVisible();
  const panel = (await map.board.inspector().boundingBox())!;
  const box = (await row.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(panel.x);
  expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width);
  await map.board.closePopup();
  await map.page.mouse.move(5, 300);
  await row.hover();
  await expect(map.page.locator(".ui-tooltip")).toContainText(long);
});
