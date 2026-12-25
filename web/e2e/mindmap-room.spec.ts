// mindmap-editor, "Others change the map": two people in one room.
import { expect, test, type People, type Person } from "./room";
import { MindmapPage, TRIP } from "./mindmaps";

async function together(people: People): Promise<{ stefan: Person; anna: Person; map: MindmapPage; annas: MindmapPage }> {
  const stefan = await people.open("Stefan");
  const map = new MindmapPage(stefan);
  await map.insert(TRIP, 420, 350);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await selectMap(stefan);
  await stefan.quickBar().getByRole("button", { name: "Edit mind map" }).click();
  await map.selected("Trip");
  return { stefan, anna, map, annas: new MindmapPage(anna) };
}

async function selectMap(person: Person): Promise<void> {
  await person.press("Control+a");
  await expect(person.quickBar()).toBeVisible();
}

test("A colleague adds a node: it shows in the open editor and can be selected", async ({ people }) => {
  const { stefan, anna, map, annas } = await together(people);
  await map.pick("Travel");
  await selectMap(anna);
  await anna.quickBar().getByRole("button", { name: "Edit mind map" }).click();
  await annas.pick("Food");
  await anna.press("Enter");
  await anna.page.keyboard.type("Hotel");
  await anna.press("Enter");
  await expect(map.node("Hotel")).toBeVisible();
  // The new node comes before the one Stefan has selected, which stays selected.
  await map.selected("Travel");
  await map.pick("Hotel");
  await stefan.press("Tab");
  await stefan.page.keyboard.type("Breakfast");
  await stefan.press("Enter");
  const both = "mindmap\n  root((Trip))\n    Food\n      Lunch\n    Hotel\n      Breakfast\n    Travel\n      Train";
  await map.expectSource(both);
  await annas.expectSource(both);
  await expect(map.editor()).toBeVisible();
});

test("a box whose source a colleague left with a blank behind its quotes becomes underlined with its name alone", { tag: "@regression" }, async ({ people }) => {
  const { stefan, anna, map } = await together(people);
  await map.pick("Travel");
  await selectMap(anna);
  const broken = TRIP.replace("Travel", 'b["Travel" ]');
  const source = anna.inspector().getByRole("textbox", { name: "Mermaid source" });
  await source.fill(broken);
  await source.blur();
  await map.expectSource(broken);
  await expect(map.editor()).toBeVisible();
  await stefan.quickBar().getByRole("button", { name: "Underlined" }).click();
  await map.expectSource(TRIP);
  await map.selected("Travel");
});

test("A colleague deletes the map: the open editor closes", async ({ people }) => {
  const { stefan, anna, map } = await together(people);
  await selectMap(anna);
  await anna.press("Delete");
  await expect(map.editor()).toHaveCount(0);
  await expect.poll(() => stefan.objects()).toEqual([]);
});

test("a map deleted while its node is named closes the editor and stays deleted", { tag: "@regression" }, async ({ people }) => {
  const { stefan, anna, map } = await together(people);
  await stefan.press("Tab");
  await stefan.page.keyboard.type("Hotel");
  await selectMap(anna);
  await anna.press("Delete");
  await expect(map.editor()).toHaveCount(0);
  await stefan.synced();
  expect(await stefan.objects()).toEqual([]);
  expect(await anna.objects()).toEqual([]);
});

test("a colleague's change shows on a map whose editor was closed after a name was given up", { tag: "@regression" }, async ({ people }) => {
  const { stefan, anna, map } = await together(people);
  await stefan.press("Tab");
  await stefan.page.keyboard.type("Hotel");
  await expect(map.node("Hotel")).toBeVisible();
  await stefan.press("Control+a");
  await stefan.press("Backspace");
  await stefan.press("Escape");
  await map.expectSource(TRIP);
  await stefan.press("Escape");
  await expect(map.editor()).toHaveCount(0);
  await map.expectSource(TRIP);
  await anna.press("v");
  const view = await anna.view();
  const [cx, cy] = [map.placed.x + map.placed.w / 2 - view.x, map.placed.y + map.placed.h / 2 - view.y];
  await anna.drag([[cx, cy], [cx + 60, cy + 60], [cx + 150, cy + 100]]);
  await anna.synced();
  const x = (await anna.objects())[0].x as number;
  expect(x).toBeGreaterThan(map.placed.x);
  await expect.poll(async () => (await stefan.objects())[0].x).toBe(x);
});
