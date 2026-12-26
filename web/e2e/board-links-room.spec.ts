// Links on the board in a room: only one's own view moves (formatted-text spec, "Going to an object by a link").
import { ctrlClick, firstRun, inSight, note, open, shape, SHAPE } from "./boardLinks";
import { expect, test } from "./room";

test("Going to an object ends following: Anna's view moves, and Stefan's does not", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await open(stefan, shape(), note("[there](#c07a3b5d)"));
  const anna = await people.join("Anna", await stefan.share());
  await anna.page.getByRole("button", { name: "Stefan" }).click();
  await expect.poll(async () => (await anna.room())!.following).not.toBeNull();
  const view = await stefan.view();
  await anna.press("v");
  await ctrlClick(anna, await firstRun(anna));
  expect(await inSight(anna, SHAPE)).toBe(true);
  await expect.poll(async () => (await anna.room())!.following).toBeNull();
  expect(await stefan.view()).toEqual(view);
});
