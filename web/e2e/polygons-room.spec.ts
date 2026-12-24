// A polygon drawn with someone else in the room (shared-board spec, "Polygons in a room").
import { expect, test } from "./room";

test("Watch a polygon being drawn: Ben sees it before Anna closes it, and has the same afterwards", async ({ people }) => {
  const anna = await people.open("Anna");
  const ben = await people.join("Ben", await anna.share());
  await anna.chooseShape("Polygon");
  for (const [x, y] of [[300, 500], [400, 300], [500, 500]]) await anna.click(x, y);
  await expect.poll(() => ben.ink(450, 400, 2)).toBeGreaterThan(50);
  expect(await ben.objects()).toHaveLength(0);
  await anna.press("Enter");
  await expect.poll(async () => (await ben.objects()).length).toBe(1);
  expect(await ben.objects()).toEqual(await anna.objects());
  expect((await ben.objects())[0]).toMatchObject({ shape: "polygon", corners: [[0, 1], [0.5, 0], [1, 1]] });
});
