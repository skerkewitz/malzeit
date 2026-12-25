// A number that is being typed while others are in the room (inspector spec, "Others while a number is typed").
import { expect, test, type People, type Person } from "./room";

// Each object is drawn after its key and stays selected.
test.use({ keepTool: false });

/** Anna and Stefan in a room with one rectangle at (300, 300), selected on both pages. */
async function two(people: People, key = "r"): Promise<{ anna: Person; stefan: Person }> {
  const anna = await people.open("Anna");
  await anna.press(key);
  await anna.page.keyboard.down("Control");
  await anna.drag([[300, 300], [500, 400]]);
  await anna.page.keyboard.up("Control");
  const stefan = await people.join("Stefan", await anna.share());
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  for (const person of [anna, stefan]) {
    await person.press("v");
    await person.press("Control+a");
  }
  return { anna, stefan };
}

async function type(person: Person, name: string, text: string): Promise<void> {
  await person.inspector().getByRole("spinbutton", { name, exact: true }).first().selectText();
  await person.page.keyboard.type(text);
}

test("Only the one who types sees it: the other page has it after Enter", async ({ people }) => {
  const { anna, stefan } = await two(people);
  await type(anna, "X", "700");
  expect(await anna.drawn()).toMatchObject([{ x: 700 }]);
  // Her pointer goes with the work in progress: once Stefan sees it, a preview sent with it would be there too.
  const { colour } = (await anna.room())!.you!;
  const [hers, his] = [await anna.view(), await stefan.view()];
  await anna.page.mouse.move(640, 600, { steps: 3 });
  const [x, y] = [(640 / hers.zoom + hers.x - his.x) * his.zoom, (600 / hers.zoom + hers.y - his.y) * his.zoom];
  await expect.poll(() => stefan.seenAt(x, y)).toBe(colour);
  expect(await stefan.drawn()).toMatchObject([{ x: 300 }]);
  await anna.page.keyboard.press("Enter");
  await expect.poll(() => stefan.objects()).toMatchObject([{ x: 700 }]);
});

test("Somebody else changes it meanwhile: both show, and undo takes back the typed number alone", async ({ people }) => {
  const { anna, stefan } = await two(people);
  await type(anna, "X", "700");
  await type(stefan, "Y", "450");
  await stefan.page.keyboard.press("Enter");
  await stefan.lineColour("Blue");
  await expect.poll(() => anna.drawn()).toMatchObject([{ x: 700, y: 450, color: "#1971c2" }]);
  await expect(anna.placeField("X")).toHaveValue("700");
  await anna.page.keyboard.press("Enter");
  expect(await anna.objects()).toMatchObject([{ x: 700, y: 450, color: "#1971c2" }]);
  await anna.press("Control+z");
  expect(await anna.objects()).toMatchObject([{ x: 300, y: 450, color: "#1971c2" }]);
  await expect.poll(() => stefan.objects()).toMatchObject([{ x: 300, y: 450, color: "#1971c2" }]);
});

for (const name of ["X", "Exact width", "Opacity in percent", "Exact text size"]) {
  test(`Somebody else deletes it meanwhile: it stays gone, and nothing is left of the number typed into ${name}`, async ({ people }) => {
    const { anna, stefan } = await two(people);
    await type(anna, name, "33");
    expect(await anna.drawn()).not.toEqual(await anna.objects());
    await stefan.press("Delete");
    await expect.poll(() => anna.objects()).toEqual([]);
    expect(await anna.drawn()).toEqual([]);
    await anna.synced();
    expect(await stefan.objects()).toEqual([]);
    // Her own last change is the rectangle, which is gone: undo brings nothing back.
    await anna.press("Control+z");
    expect(await anna.objects()).toEqual([]);
    await anna.press("r");
    await anna.drag([[300, 500], [400, 600]]);
    expect(await anna.objects()).toMatchObject([{ width: 3 }]);
    expect((await anna.objects())[0]).not.toHaveProperty("opacity");
  });
}

test("a grid that somebody else removes does not come back with a number typed for another", { tag: "@regression" }, async ({ people }) => {
  const { anna, stefan } = await two(people, "f");
  for (let i = 0; i < 2; i++) await stefan.inspector().getByRole("button", { name: "Add grid" }).click();
  await expect(anna.inspector().getByRole("spinbutton", { name: "Count" })).toHaveCount(2);
  await type(anna, "Count", "5");
  await stefan.inspector().getByRole("group", { name: "Grid 2" }).getByRole("button", { name: "Remove grid" }).click();
  await expect.poll(async () => ((await anna.objects())[0] as unknown as { grids: unknown[] }).grids.length).toBe(1);
  expect(await anna.drawn()).toMatchObject([{ grids: [{ count: 5 }] }]);
  await anna.page.keyboard.press("Enter");
  expect(await anna.objects()).toMatchObject([{ grids: [{ count: 5 }] }]);
});
