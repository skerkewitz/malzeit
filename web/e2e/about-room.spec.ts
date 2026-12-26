// The description and the tags of a board in a room (board-description and undo-history specs).
import { expect, test, type Person } from "./room";
import { descriptionDialog as dialog } from "./files";

const field = (person: Person) => dialog(person).getByRole("textbox", { name: "Description" });

/** Adds `tag` in the open dialog and confirms. */
async function add(person: Person, tag: string): Promise<void> {
  await dialog(person).getByRole("textbox", { name: "Tags" }).fill(tag);
  await dialog(person).getByRole("button", { name: "Done" }).click();
}

test("Everybody's description: Anna sees what Stefan wrote, and he gets her tag", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.menu("Description and tags");
  await field(stefan).fill("How login works");
  await add(stefan, "API");
  const anna = await people.join("Anna", await stefan.share());
  await anna.menu("Description and tags");
  await expect(field(anna)).toHaveValue("How login works");
  await add(anna, "retro");
  await expect.poll(() => stefan.about()).toMatchObject({ description: "How login works", "tag:api": "API", "tag:retro": "retro" });
});

test("Two people add a tag; Undo beside a colleague's tag: both have both, and Anna's undo takes only hers", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  await stefan.menu("Description and tags");
  await field(stefan).fill("Stefan writes");
  await anna.menu("Description and tags");
  await add(anna, "api");
  // The open dialog shows her tag and keeps what he typed.
  await expect(dialog(stefan).getByRole("listitem")).toHaveText(["api"]);
  await expect(field(stefan)).toHaveValue("Stefan writes");
  await add(stefan, "retro");
  for (const person of [anna, stefan]) await expect.poll(() => person.about()).toMatchObject({ description: "Stefan writes", "tag:api": "api", "tag:retro": "retro" });
  await anna.press("Control+z");
  for (const person of [anna, stefan]) await expect.poll(() => person.about()).toEqual({ id: "about", type: "about", description: "Stefan writes", "tag:retro": "retro" });
});
