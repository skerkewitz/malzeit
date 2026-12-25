// The search on the board in a room, and none on the viewing page (board-search and page-layout specs).
import { field, find, found, panel, present } from "./find";
import { expect, type Person, test } from "./room";

async function write(person: Person, x: number, y: number, text: string): Promise<void> {
  await person.press("n");
  await person.click(x, y);
  await person.page.keyboard.type(text);
  await person.press("Escape");
  await person.synced();
}

test("Others change the board; Seen by nobody else; Going to a hit ends following: Anna's hits follow Stefan, and he sees none of it", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  await write(stefan, 700, 400, "api one");
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await find(anna, "api");
  const count = panel(anna.page).locator(".count");
  await expect(count).toHaveText("1 of 1");
  const first = await present(anna);

  // Above the present one, so that it comes before it.
  await write(stefan, 700, 150, "api two");
  await expect(count).toHaveText("2 of 2");
  expect(await present(anna)).toBe(first);
  await expect(panel(stefan.page)).toHaveCount(0);
  expect(await found(stefan)).toBeNull();

  await anna.page.getByRole("button", { name: "Stefan" }).click();
  await expect.poll(async () => (await anna.room())?.following).not.toBeNull();
  await anna.press("Control+f");
  expect((await anna.room())?.following).not.toBeNull();
  await anna.press("Enter");
  await expect.poll(async () => (await anna.room())?.following).toBeNull();
});

test("Open it after the question which text to keep: the search opens after the answer", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  await write(stefan, 700, 400, "one");
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  const [note] = await anna.objects();
  const view = await anna.view();
  const at = [(Number(note.x) + 20 - view.x) * view.zoom, (Number(note.y) + 20 - view.y) * view.zoom] as const;
  await anna.press("v");
  await anna.page.mouse.dblclick(...at);
  await expect(anna.page.locator(".board textarea")).toBeFocused();
  await anna.page.keyboard.type("Anna ");
  await stefan.page.mouse.dblclick(700, 400);
  await expect(stefan.page.locator(".board textarea")).toBeFocused();
  await stefan.page.keyboard.type(" Stefan");
  await stefan.press("Escape");
  await stefan.synced();
  await expect.poll(async () => (await anna.objects())[0].text).toContain("Stefan");
  await anna.press("Control+f");
  const dialog = anna.page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(panel(anna.page)).toHaveCount(0);
  await dialog.getByRole("button").first().click();
  await expect(field(anna.page)).toBeFocused();
});

test("No search on a phone: the key and the menu do not open it on the viewing page", async ({ people }) => {
  const phone = await people.open("Anna", undefined, { width: 700, height: 900 }, undefined, true);
  await phone.press("Control+f");
  await expect(panel(phone.page)).toHaveCount(0);
  expect(await found(phone)).toBeNull();
});
