// The palette of the board in a room (drawing-style and undo-history specs).
import { expect, test, type Person } from "./room";

const VIOLET = "#7048e8";
const TEAL = "#0ca678";

async function add(person: Person, color: string, name: string): Promise<void> {
  const panel = await person.picker(person.moreColours());
  await panel.getByRole("textbox", { name: "Hex" }).fill(color);
  await panel.getByRole("textbox", { name: "Name in the palette" }).fill(name);
  await panel.getByRole("textbox", { name: "Name in the palette" }).press("Enter");
  await person.press("Escape");
}

/** The names of the colours added to the board, as `person` sees them. */
async function added(person: Person): Promise<(string | null)[]> {
  await person.moreColours().click();
  const all = await person.colours("More colours").getByRole("group", { name: "Colours of this board" }).getByRole("button").evaluateAll((b) => b.map((x) => x.getAttribute("aria-label")));
  await person.press("Escape");
  return all;
}

test("Everybody's palette; Undo beside a colleague's colour: Brand comes and goes, Teal stays", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  for (const person of [anna, stefan]) await person.press("p");
  await add(anna, VIOLET, "Brand");
  await expect.poll(() => added(stefan)).toEqual(["Brand"]);
  await stefan.press("r");
  await stefan.drag([[300, 300], [500, 400]]);
  await stefan.press("v");
  await stefan.click(300, 350);
  await stefan.quickBar().getByRole("button", { name: "Line colour", exact: true }).click();
  await stefan.colours("Line colour").getByRole("button", { name: "Brand" }).click();
  expect((await stefan.objects())[0]).toMatchObject({ color: VIOLET });
  await stefan.press("p");
  await add(stefan, TEAL, "Teal");
  await expect.poll(() => added(anna)).toEqual(["Brand", "Teal"]);
  await anna.press("Control+z");
  await expect.poll(() => added(anna)).toEqual(["Teal"]);
  await expect.poll(() => added(stefan)).toEqual(["Teal"]);
});

test("Two people add a colour: both palettes have both, in the same order", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  for (const person of [anna, stefan]) await person.press("p");
  await Promise.all([add(anna, VIOLET, "Brand"), add(stefan, TEAL, "Teal")]);
  await expect.poll(async () => (await added(anna)).length).toBe(2);
  await expect.poll(async () => (await added(stefan)).length).toBe(2);
  expect(await added(stefan)).toEqual(await added(anna));
});
