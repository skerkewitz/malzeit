// Scaling in a room (move-and-resize spec, "Scale in a room").
import { expect, test } from "./room";

test("Scale in a room: Anna sees it after Enter, and nothing of the percentage before", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[400, 300], [500, 400]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  const [before] = (await anna.objects()) as unknown as { x: number; w: number; width: number }[];
  const changes = await anna.boardChanges();
  await stefan.press("v");
  await stefan.press("Control+a");
  await stefan.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await stefan.page.getByRole("menuitem", { name: "Scale…", exact: true }).click();
  await stefan.page.keyboard.type("200");
  await stefan.page.keyboard.press("Enter");
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ x: before.x - before.w / 2, w: before.w * 2, width: before.width * 2 });
  // The one change is the scaling; the typing before it sent none.
  expect(await anna.boardChanges()).toBe(changes + 1);
});
